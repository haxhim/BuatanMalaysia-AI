CREATE TABLE `app_reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`stage` text NOT NULL,
	`visitor` text NOT NULL,
	`request` text NOT NULL,
	`edition` text NOT NULL,
	`quantity` integer NOT NULL,
	`initials` text NOT NULL,
	`price` integer NOT NULL,
	`initials_price` integer NOT NULL,
	`total` integer NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`project`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_reservation_request` ON `app_reservations` (`project`,`stage`,`visitor`,`request`);--> statement-breakpoint
CREATE VIEW `app_seed_rows` AS 
  SELECT s.project, s.stage, substr(f.key, 6, length(f.key) - 10) AS collection,
         CAST(r.key AS integer) AS position, json_extract(r.value, '$.id') AS id, r.value AS data
  FROM (SELECT id AS project, 'preview' AS stage, files FROM projects
        UNION ALL SELECT project, 'live', files FROM deployments WHERE published = 1) AS s
  JOIN json_each(s.files) AS f
  JOIN json_each(CASE WHEN f.key GLOB 'data/*.json' AND json_valid(f.value)
    THEN CASE WHEN json_type(f.value) = 'array' THEN f.value ELSE '[]' END ELSE '[]' END) AS r
  WHERE r.type = 'object'
;