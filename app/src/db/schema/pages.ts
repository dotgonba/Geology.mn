import {
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { localeEnum } from "./enums";

/**
 * Static pages — about, contact, editorial policy, etc. Simpler model than
 * articles: one row per (locale, slug), no category/tags/feature flag.
 */
export const pages = pgTable(
  "pages",
  {
    id: serial("id").primaryKey(),
    locale: localeEnum("locale").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    legacyId: text("legacy_id"),
  },
  (t) => [
    uniqueIndex("pages_locale_slug_idx").on(t.locale, t.slug),
    uniqueIndex("pages_legacy_id_idx").on(t.legacyId),
  ],
);

export type Page = typeof pages.$inferSelect;
