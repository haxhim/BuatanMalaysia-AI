CREATE TABLE `ai_connections` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`kind` text NOT NULL,
	`endpoint` text NOT NULL,
	`model` text NOT NULL,
	`secret` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `connection_owner` ON `ai_connections` (`owner`);--> statement-breakpoint
ALTER TABLE `runs` ADD `connection` text;--> statement-breakpoint
ALTER TABLE `runs` ADD `connection_revision` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `preferred_connection` text;