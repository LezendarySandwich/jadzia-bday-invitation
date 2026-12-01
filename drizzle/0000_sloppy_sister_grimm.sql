CREATE TABLE `guests` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`rsvp` text NOT NULL,
	`vote` text,
	CONSTRAINT "token_hash_format" CHECK(length("guests"."token_hash") = 64 AND "guests"."token_hash" NOT GLOB '*[^0-9a-f]*'),
	CONSTRAINT "name_length" CHECK(length("guests"."name") <= 40),
	CONSTRAINT "rsvp_choices" CHECK("guests"."rsvp" IN ('yes', 'no')),
	CONSTRAINT "vote_choices" CHECK("guests"."vote" IN ('cinnamon', 'cote')),
	CONSTRAINT "attending_to_vote" CHECK("guests"."vote" IS NULL OR "guests"."rsvp" = 'yes')
);
