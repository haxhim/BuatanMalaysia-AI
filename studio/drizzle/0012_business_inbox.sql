CREATE TABLE `business_channels` (
	`integration` text PRIMARY KEY NOT NULL,
	`hook` text NOT NULL,
	`verify` text NOT NULL,
	`secret` text NOT NULL,
	`confirmed` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`integration`) REFERENCES `user_integrations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `business_channels_hook_unique` ON `business_channels` (`hook`);--> statement-breakpoint
CREATE TABLE `business_messages` (
	`integration` text NOT NULL,
	`id` text NOT NULL,
	`received` integer NOT NULL,
	`secret` text NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`reply` text,
	PRIMARY KEY(`integration`, `id`),
	FOREIGN KEY (`integration`) REFERENCES `business_channels`(`integration`) ON UPDATE no action ON DELETE cascade
);
