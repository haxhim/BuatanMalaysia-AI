CREATE TABLE `business_handoffs` (
	`integration` text NOT NULL,
	`contact` text NOT NULL,
	PRIMARY KEY(`integration`, `contact`),
	FOREIGN KEY (`integration`) REFERENCES `user_integrations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `business_library` (
	`integration` text NOT NULL,
	`kind` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`price_sen` integer,
	`revision` integer DEFAULT 1 NOT NULL,
	PRIMARY KEY(`integration`, `kind`, `id`),
	FOREIGN KEY (`integration`) REFERENCES `user_integrations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `business_messages` ADD `auto` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
-- Copy only valid products. Keep the entire original panel for recovery if
-- even one row is malformed or two items share the same ID.
INSERT OR IGNORE INTO business_library(integration,kind,id,name,description,price_sen)
SELECT i.id,'products',p.value->>'$.id',trim(p.value->>'$.name'),
       coalesce(p.value->>'$.description',''),p.value->>'$.priceSen'
FROM user_integrations i, json_each(CASE WHEN json_valid(i.state) THEN i.state ELSE '{}' END,'$.panel.catalog') p
WHERE i.module_id='buma-business' AND p.type='object'
  AND json_type(p.value,'$.id')='text' AND length(p.value->>'$.id') BETWEEN 1 AND 64
  AND (p.value->>'$.id') NOT GLOB '*[^a-zA-Z0-9_-]*'
  AND json_type(p.value,'$.name')='text' AND length(trim(p.value->>'$.name')) BETWEEN 1 AND 100
  AND coalesce(json_type(p.value,'$.description'),'text')='text'
  AND length(coalesce(p.value->>'$.description',''))<=450
  AND json_type(p.value,'$.priceSen')='integer' AND (p.value->>'$.priceSen') BETWEEN 1 AND 99999999;
--> statement-breakpoint
UPDATE user_integrations SET state=json_remove(state,'$.panel.catalog'),revision=revision+1
WHERE module_id='buma-business' AND json_valid(state) AND json_type(state,'$.panel.catalog')='array'
  AND json_array_length(state,'$.panel.catalog')=(SELECT count(*) FROM business_library WHERE integration=user_integrations.id AND kind='products');
