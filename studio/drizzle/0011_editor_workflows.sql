ALTER TABLE `runs` ADD `workflow` text DEFAULT 'build' NOT NULL;--> statement-breakpoint
ALTER TABLE `runs` ADD `target` text;--> statement-breakpoint
ALTER TABLE `runs` ADD `checkpoint` text;