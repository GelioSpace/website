CREATE TABLE `waiting` (
	`user_id` integer PRIMARY KEY,
	`language` text,
	`until` integer NOT NULL
) STRICT;
