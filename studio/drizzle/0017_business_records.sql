CREATE TABLE `business_records` (
	`id` text PRIMARY KEY NOT NULL,
	`integration` text NOT NULL,
	`kind` text NOT NULL,
	`data` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`updated` integer NOT NULL,
	`scope_key` text,
	`source_key` text,
	`form_token` text,
	FOREIGN KEY (`integration`) REFERENCES `user_integrations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `business_records_page` ON `business_records` (`integration`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `business_record_scope` ON `business_records` (`integration`,`kind`,`scope_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `business_record_source` ON `business_records` (`integration`,`kind`,`source_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `business_public_form` ON `business_records` (`form_token`);--> statement-breakpoint
CREATE TABLE `business_sandbox_invoices` (
	`integration` text NOT NULL,
	`number` text NOT NULL,
	`document_hash` text NOT NULL,
	`uuid` text,
	`submission` text,
	`created` integer NOT NULL,
	PRIMARY KEY(`integration`, `number`),
	FOREIGN KEY (`integration`) REFERENCES `user_integrations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `business_sandbox_invoice_uuid` ON `business_sandbox_invoices` (`integration`,`uuid`);