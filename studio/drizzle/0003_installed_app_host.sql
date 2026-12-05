CREATE TABLE `app_members` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`password` text NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_member_email` ON `app_members` (`project`,`stage`,`email`);--> statement-breakpoint
CREATE TABLE `app_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`member` text NOT NULL,
	`request` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`address` text NOT NULL,
	`items` text NOT NULL,
	`total` integer NOT NULL,
	`method` text NOT NULL,
	`status` text NOT NULL,
	`purchase` text,
	`checkout` text,
	`created` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member`) REFERENCES `app_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_order_request` ON `app_orders` (`project`,`stage`,`member`,`request`);--> statement-breakpoint
CREATE TABLE `app_records` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`member` text NOT NULL,
	`collection` text NOT NULL,
	`data` text NOT NULL,
	`updated` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member`) REFERENCES `app_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `app_member_records` ON `app_records` (`project`,`stage`,`member`,`collection`);--> statement-breakpoint
CREATE TABLE `app_visitors` (
	`hash` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`member` text,
	`cart` text DEFAULT '{}' NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member`) REFERENCES `app_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `deployments` (
	`project` text PRIMARY KEY NOT NULL,
	`id` text NOT NULL,
	`files` text NOT NULL,
	`revision` integer NOT NULL,
	`published` integer DEFAULT 1 NOT NULL,
	`updated` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `deployments_id_unique` ON `deployments` (`id`);--> statement-breakpoint
CREATE TABLE `app_enquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`topic` text NOT NULL,
	`message` text NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `app_payments` (
	`project` text PRIMARY KEY NOT NULL,
	`brand` text NOT NULL,
	`secret` text NOT NULL,
	`cod` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
