CREATE TABLE `app_billing` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`kind` text NOT NULL,
	`item` text NOT NULL,
	`payer` text NOT NULL,
	`request` text NOT NULL,
	`reference` text,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`items` text NOT NULL,
	`total` integer NOT NULL,
	`days` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`purchase` text,
	`checkout` text,
	`paid_at` integer,
	`created` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_billing_request` ON `app_billing` (`project`,`stage`,`kind`,`payer`,`request`);--> statement-breakpoint
CREATE UNIQUE INDEX `app_billing_open_plan` ON `app_billing` (`project`,`stage`,`payer`,`item`) WHERE kind = 'plan' AND status IN ('new','creating','pending','payment_review');--> statement-breakpoint
CREATE INDEX `app_billing_access` ON `app_billing` (`project`,`stage`,`kind`,`payer`,`status`);
--> statement-breakpoint
CREATE TRIGGER app_document_remove_revisions AFTER DELETE ON app_records WHEN OLD.collection='laras-documents'
BEGIN
  DELETE FROM app_records WHERE project=OLD.project AND stage=OLD.stage AND member=OLD.member AND collection='laras-revisions' AND json_extract(data,'$.documentId')=OLD.id;
END;
