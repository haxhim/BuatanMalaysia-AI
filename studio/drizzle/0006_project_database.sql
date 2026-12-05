CREATE TABLE `app_project_presets` (
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`member` text,
	`initial` text,
	PRIMARY KEY(`project`, `stage`),
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `app_seed_overrides` (
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`collection` text NOT NULL,
	`row_id` text NOT NULL,
	`data` text,
	`version` text NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`project`, `stage`, `collection`, `row_id`),
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `app_members` ADD `version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `app_members` ADD `deleted` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `app_records` ADD `version` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `app_enquiries` ADD `version` integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
CREATE TRIGGER app_member_version AFTER UPDATE ON app_members WHEN NEW.version = OLD.version
BEGIN
  UPDATE app_members SET version = OLD.version + 1 WHERE id = NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER app_record_version AFTER UPDATE ON app_records WHEN NEW.version = OLD.version
BEGIN
  UPDATE app_records SET version = OLD.version + 1 WHERE id = NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER app_enquiry_version AFTER UPDATE ON app_enquiries WHEN NEW.version = OLD.version
BEGIN
  UPDATE app_enquiries SET version = OLD.version + 1 WHERE id = NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER app_member_credentials AFTER UPDATE OF email,password,deleted ON app_members
WHEN NEW.email <> OLD.email OR NEW.password <> OLD.password OR NEW.deleted <> OLD.deleted
BEGIN
  DELETE FROM app_visitors WHERE project=NEW.project AND stage=NEW.stage AND member=NEW.id;
  DELETE FROM app_records WHERE project=NEW.project AND stage=NEW.stage AND member=NEW.id AND NEW.deleted=1;
  UPDATE app_project_presets
     SET member=CASE WHEN NEW.deleted=1 THEN NULL ELSE member END,
         initial=CASE WHEN NEW.password<>OLD.password OR NEW.deleted=1 THEN NULL ELSE initial END
   WHERE project=NEW.project AND stage=NEW.stage AND member=NEW.id;
END;
