CREATE TABLE `board` (
	`id` integer PRIMARY KEY,
	`chat_id` integer NOT NULL,
	`thread_id` integer,
	`message_id` integer NOT NULL,
	`text` text NOT NULL,
	`announcement_id` integer,
	CONSTRAINT "board_one_row" CHECK("id" = 1)
) STRICT;
--> statement-breakpoint
CREATE TABLE `opening` (
	`id` integer PRIMARY KEY,
	CONSTRAINT "opening_one_row" CHECK("id" = 1)
) STRICT;
--> statement-breakpoint
CREATE TABLE `presence` (
	`user_id` integer PRIMARY KEY,
	`name` text NOT NULL,
	`state` text NOT NULL,
	`arrives_at` integer,
	`until` integer NOT NULL,
	CONSTRAINT "presence_state" CHECK("state" in ('here', 'coming'))
) STRICT;
--> statement-breakpoint
CREATE TABLE `resident` (
	`user_id` integer PRIMARY KEY,
	`name` text NOT NULL,
	`invite_link` text
) STRICT;
--> statement-breakpoint
CREATE TABLE `resident_request` (
	`user_id` integer PRIMARY KEY,
	`name` text NOT NULL
) STRICT;
--> statement-breakpoint
CREATE TABLE `residents_chat` (
	`id` integer PRIMARY KEY,
	`chat_id` integer NOT NULL,
	CONSTRAINT "residents_chat_one_row" CHECK("id" = 1)
) STRICT;
