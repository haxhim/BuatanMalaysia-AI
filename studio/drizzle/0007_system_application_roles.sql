DROP TRIGGER app_member_credentials;--> statement-breakpoint
CREATE TABLE `__new_app_project_presets` (
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`slot` text DEFAULT 'user' NOT NULL,
	`member` text,
	`initial` text,
	PRIMARY KEY(`project`, `stage`, `slot`),
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_app_project_presets`("project", "stage", "slot", "member", "initial") SELECT "project", "stage", 'user', "member", "initial" FROM `app_project_presets`;--> statement-breakpoint
DROP TABLE `app_project_presets`;--> statement-breakpoint
ALTER TABLE `__new_app_project_presets` RENAME TO `app_project_presets`;--> statement-breakpoint
ALTER TABLE `app_members` ADD `role` text DEFAULT 'user' NOT NULL;
--> statement-breakpoint
CREATE TRIGGER app_member_credentials AFTER UPDATE OF email,password,deleted,role ON app_members
WHEN NEW.email <> OLD.email OR NEW.password <> OLD.password OR NEW.deleted <> OLD.deleted OR NEW.role <> OLD.role
BEGIN
  DELETE FROM app_visitors WHERE project=NEW.project AND stage=NEW.stage AND member=NEW.id;
  DELETE FROM app_records WHERE project=NEW.project AND stage=NEW.stage AND member=NEW.id AND NEW.deleted=1;
  UPDATE app_project_presets
     SET member=CASE WHEN NEW.deleted=1 THEN NULL ELSE member END,
         initial=CASE WHEN NEW.password<>OLD.password OR NEW.deleted=1 THEN NULL ELSE initial END
   WHERE project=NEW.project AND stage=NEW.stage AND member=NEW.id;
END;
