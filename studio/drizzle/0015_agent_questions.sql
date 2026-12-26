ALTER TABLE `institutions` ADD `provider_revision` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `runs` ADD `question` text;--> statement-breakpoint
ALTER TABLE `runs` ADD `clarifications` text DEFAULT '[]' NOT NULL;