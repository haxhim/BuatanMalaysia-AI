CREATE TABLE `automation_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`workflow` text NOT NULL,
	`revision` integer NOT NULL,
	`trigger` text NOT NULL,
	`automatic` integer NOT NULL,
	`status` text NOT NULL,
	`created` integer NOT NULL,
	`output` text DEFAULT '' NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`inbox` integer DEFAULT 0 NOT NULL,
	`error` text DEFAULT '' NOT NULL,
	`steps` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`workflow`) REFERENCES `automation_workflows`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `automation_history` ON `automation_runs` (`workflow`,`created`);--> statement-breakpoint
CREATE UNIQUE INDEX `automation_active` ON `automation_runs` (`workflow`) WHERE status = 'running';--> statement-breakpoint
CREATE TABLE `automation_workflows` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`nodes` text NOT NULL,
	`edges` text NOT NULL,
	`enabled` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`updated` integer NOT NULL,
	`due` integer,
	`cursor_time` integer,
	`cursor_row` integer,
	`connection` text,
	`connection_revision` integer,
	`model` text,
	`language` text DEFAULT 'en' NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `automation_owner` ON `automation_workflows` (`owner`,`updated`);--> statement-breakpoint
CREATE INDEX `automation_due` ON `automation_workflows` (`enabled`,`due`);--> statement-breakpoint
CREATE INDEX `app_order_events` ON `app_orders` (`project`,`stage`,`created`);--> statement-breakpoint
CREATE INDEX `app_enquiry_events` ON `app_enquiries` (`project`,`stage`,`created`);