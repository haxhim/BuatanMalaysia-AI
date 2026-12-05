CREATE TABLE `app_table_rows` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`table_name` text NOT NULL,
	`member` text,
	`data` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created` integer NOT NULL,
	`updated` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member`) REFERENCES `app_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `app_table_scope` ON `app_table_rows` (`project`,`stage`,`table_name`,`updated`,`id`);--> statement-breakpoint
CREATE INDEX `app_table_owner` ON `app_table_rows` (`project`,`stage`,`table_name`,`member`,`updated`,`id`);