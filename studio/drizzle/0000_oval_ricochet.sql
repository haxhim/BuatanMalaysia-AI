CREATE TABLE `assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`classroom` text NOT NULL,
	`title` text NOT NULL,
	`instructions` text NOT NULL,
	`deadline` integer NOT NULL,
	`policy` text NOT NULL,
	`template` text NOT NULL,
	`starter` text NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`classroom`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `classrooms` (
	`id` text PRIMARY KEY NOT NULL,
	`institution` text NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`institution`) REFERENCES `institutions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`owner`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `institutions` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`allowance` integer DEFAULT 30 NOT NULL,
	`provider` text DEFAULT 'https://api.openai.com/v1' NOT NULL,
	`secret` text,
	`models` text DEFAULT '[]' NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `invites` (
	`hash` text PRIMARY KEY NOT NULL,
	`institution` text NOT NULL,
	`classroom` text,
	`email` text NOT NULL,
	`role` text NOT NULL,
	`expires` integer NOT NULL,
	`accepted` text,
	FOREIGN KEY (`institution`) REFERENCES `institutions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`classroom`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `members` (
	`classroom` text NOT NULL,
	`user` text NOT NULL,
	`kind` text NOT NULL,
	FOREIGN KEY (`classroom`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `member_identity` ON `members` (`classroom`,`user`);--> statement-breakpoint
CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`assignment` text,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`template` text NOT NULL,
	`files` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`sample` integer DEFAULT 0 NOT NULL,
	`updated` integer NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignment`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `project_owner` ON `projects` (`owner`);--> statement-breakpoint
CREATE UNIQUE INDEX `assignment_work` ON `projects` (`owner`,`assignment`);--> statement-breakpoint
CREATE TABLE `runs` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text,
	`user` text NOT NULL,
	`institution` text NOT NULL,
	`mode` text NOT NULL,
	`model` text NOT NULL,
	`prompt` text NOT NULL,
	`attachments` text NOT NULL,
	`state` text NOT NULL,
	`events` text NOT NULL,
	`message` text DEFAULT '' NOT NULL,
	`changes` text DEFAULT '{}' NOT NULL,
	`revision` integer NOT NULL,
	`charged` integer DEFAULT 1 NOT NULL,
	`tokens` integer,
	`created` integer NOT NULL,
	`updated` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`user`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`institution`) REFERENCES `institutions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `run_project` ON `runs` (`project`,`created`);--> statement-breakpoint
CREATE INDEX `run_usage` ON `runs` (`user`,`institution`,`charged`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`hash` text PRIMARY KEY NOT NULL,
	`user` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`user`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`assignment` text NOT NULL,
	`user` text NOT NULL,
	`name` text NOT NULL,
	`files` text NOT NULL,
	`activity` text NOT NULL,
	`created` integer NOT NULL,
	`feedback` text DEFAULT '' NOT NULL,
	`grade` integer,
	FOREIGN KEY (`assignment`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `submission_student` ON `submissions` (`assignment`,`user`);--> statement-breakpoint
CREATE TABLE `throttles` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`until` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text,
	`name` text NOT NULL,
	`institution` text NOT NULL,
	`role` text DEFAULT 'student' NOT NULL,
	`password` text,
	`recovery` text,
	`external` text,
	`disabled` integer DEFAULT 0 NOT NULL,
	`quota` integer,
	`onboarded` integer DEFAULT 0 NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`institution`) REFERENCES `institutions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_external_unique` ON `users` (`external`);