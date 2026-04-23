import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * People — registered geologists directory. Migrated from the legacy `geo`
 * table (497 rows). Read-only, presented as a directory page.
 */
export const people = pgTable(
  "people",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    surname: text("surname"),
    university: text("university"),
    degree: text("degree"),
    gender: text("gender"),
    birthYear: integer("birth_year"),
    work: text("work"),
    bio: text("bio"),
    opinion: text("opinion"),
    email: text("email"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    legacyId: text("legacy_id"),
  },
  (t) => [uniqueIndex("people_legacy_id_idx").on(t.legacyId)],
);

export type Person = typeof people.$inferSelect;
