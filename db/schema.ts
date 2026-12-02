import { sql } from "drizzle-orm";
import { check, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const guests = sqliteTable("guests", {
  tokenHash: text("token_hash").primaryKey().notNull(),
  name: text("name").notNull().default(""),
  rsvp: text("rsvp", { enum: ["yes", "no"] }).notNull(),
  vote: text("vote", { enum: ["cinnamon", "cote"] }),
  seat: integer("seat"),
  signature: text("signature", { mode: "json" }).$type<number[][][]>().notNull().default([]),
}, (guest) => [
  uniqueIndex("guests_seat_unique").on(guest.seat),
  check("attending_to_take_seat", sql`${guest.seat} IS NULL OR (typeof(${guest.seat}) = 'integer' AND ${guest.seat} BETWEEN 1 AND 11 AND ${guest.rsvp} = 'yes')`),
  check("token_hash_format", sql`length(${guest.tokenHash}) = 64 AND ${guest.tokenHash} NOT GLOB '*[^0-9a-f]*'`),
  check("name_length", sql`length(${guest.name}) <= 40`),
  check("rsvp_choices", sql`${guest.rsvp} IN ('yes', 'no')`),
  check("vote_choices", sql`${guest.vote} IN ('cinnamon', 'cote')`),
  check("attending_to_vote", sql`${guest.vote} IS NULL OR ${guest.rsvp} = 'yes'`),
]);

export const restaurantVotes = sqliteTable("restaurant_votes", {
  tokenHash: text("token_hash").notNull().references(() => guests.tokenHash, { onDelete: "cascade" }),
  venue: text("venue", { enum: ["cinnamon", "cote"] }).notNull(),
}, (vote) => [
  primaryKey({columns: [vote.tokenHash, vote.venue]}),
  check("restaurant_vote_venue", sql`${vote.venue} IN ('cinnamon', 'cote')`),
]);
