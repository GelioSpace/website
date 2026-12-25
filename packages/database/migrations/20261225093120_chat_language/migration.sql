CREATE TABLE `chat_language` (
	`chat_id` integer PRIMARY KEY,
	`language` text NOT NULL,
	CONSTRAINT "chat_language_known" CHECK("language" in ('en', 'ru', 'hy'))
) STRICT;
