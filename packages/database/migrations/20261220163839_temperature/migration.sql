CREATE TABLE `temperature` (
	`place` text PRIMARY KEY,
	`celsius` real NOT NULL,
	`measured_at` integer NOT NULL,
	CONSTRAINT "temperature_place" CHECK("place" in ('office', 'downstairs'))
) STRICT;
