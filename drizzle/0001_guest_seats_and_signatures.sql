ALTER TABLE `guests` ADD `seat` integer
  CONSTRAINT "attending_to_take_seat"
  CHECK (seat IS NULL OR (typeof(seat) = 'integer' AND seat BETWEEN 1 AND 10 AND rsvp = 'yes'));
--> statement-breakpoint
ALTER TABLE `guests` ADD `signature` text DEFAULT '[]' NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX `guests_seat_unique` ON `guests` (`seat`);
