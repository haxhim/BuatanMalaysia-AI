CREATE TABLE `business_counters` (
	`project` text PRIMARY KEY NOT NULL,
	`integration` text NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`integration`) REFERENCES `user_integrations`(`id`) ON UPDATE no action ON DELETE cascade
);
