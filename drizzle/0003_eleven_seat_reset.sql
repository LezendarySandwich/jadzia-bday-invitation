DROP TABLE `restaurant_votes`;
--> statement-breakpoint
DROP TABLE `guests`;
--> statement-breakpoint
CREATE TABLE `guests` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`rsvp` text NOT NULL,
	`vote` text,
	`seat` integer,
	`signature` text DEFAULT '[]' NOT NULL,
	CONSTRAINT "attending_to_take_seat" CHECK("guests"."seat" IS NULL OR (typeof("guests"."seat") = 'integer' AND "guests"."seat" BETWEEN 1 AND 11 AND "guests"."rsvp" = 'yes')),
	CONSTRAINT "token_hash_format" CHECK(length("guests"."token_hash") = 64 AND "guests"."token_hash" NOT GLOB '*[^0-9a-f]*'),
	CONSTRAINT "name_length" CHECK(length("guests"."name") <= 40),
	CONSTRAINT "rsvp_choices" CHECK("guests"."rsvp" IN ('yes', 'no')),
	CONSTRAINT "vote_choices" CHECK("guests"."vote" IN ('cinnamon', 'cote')),
	CONSTRAINT "attending_to_vote" CHECK("guests"."vote" IS NULL OR "guests"."rsvp" = 'yes')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guests_seat_unique` ON `guests` (`seat`);
--> statement-breakpoint
CREATE TABLE `restaurant_votes` (
	`token_hash` text NOT NULL,
	`venue` text NOT NULL,
	PRIMARY KEY(`token_hash`, `venue`),
	FOREIGN KEY (`token_hash`) REFERENCES `guests`(`token_hash`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "restaurant_vote_venue" CHECK("restaurant_votes"."venue" IN ('cinnamon', 'cote'))
);
