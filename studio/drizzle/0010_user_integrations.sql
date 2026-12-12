CREATE TABLE `user_integrations` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`module_id` text NOT NULL,
	`source` text NOT NULL,
	`digest` text NOT NULL,
	`manifest` text NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`state` text DEFAULT '{}' NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated` integer NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `integration_owner_module` ON `user_integrations` (`owner`,`module_id`);