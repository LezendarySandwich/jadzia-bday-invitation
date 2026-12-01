import { sql } from "drizzle-orm";
import { check, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const guests = sqliteTable("guests", {
  tokenHash: text("token_hash").primaryKey().notNull(),
  name: text("name").notNull().default(""),
  rsvp: text("rsvp", { enum: ["yes", "no"] }).notNull(),
  vote: text("vote", { enum: ["cinnamon", "cote"] }),
}, (guest) => [
  check("token_hash_format", sql`length(${guest.tokenHash}) = 64 AND ${guest.tokenHash} NOT GLOB '*[^0-9a-f]*'`),
  check("name_length", sql`length(${guest.name}) <= 40`),
  check("rsvp_choices", sql`${guest.rsvp} IN ('yes', 'no')`),
  check("vote_choices", sql`${guest.vote} IN ('cinnamon', 'cote')`),
  check("attending_to_vote", sql`${guest.vote} IS NULL OR ${guest.rsvp} = 'yes'`),
]);
