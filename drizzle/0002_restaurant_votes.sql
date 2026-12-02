CREATE TABLE `restaurant_votes` (
	`token_hash` text NOT NULL,
	`venue` text NOT NULL,
	PRIMARY KEY(`token_hash`, `venue`),
	FOREIGN KEY (`token_hash`) REFERENCES `guests`(`token_hash`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "restaurant_vote_venue" CHECK("restaurant_votes"."venue" IN ('cinnamon', 'cote'))
);
