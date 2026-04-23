import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { categoryEnum, top10StatusEnum } from "./enums";
import { users } from "./users";

/**
 * Weekly Top 10 — curated external links (Q13). Populated by the URL-paste
 * admin flow in Phase 3 and later by the auto-crawler in Phase 4.
 * Empty until then; defined here so the schema is complete.
 */
export const top10Items = pgTable(
  "top10_items",
  {
    id: serial("id").primaryKey(),
    rank: integer("rank").notNull(),
    category: categoryEnum("category"),
    source: text("source").notNull(),
    sourceLocation: text("source_location"),
    externalUrl: text("external_url").notNull(),

    titleEn: text("title_en").notNull(),
    titleMn: text("title_mn"),
    summaryEn: text("summary_en"),
    summaryMn: text("summary_mn"),

    // ISO week key — e.g. "2026-W17". A whole week is one query.
    weekOf: text("week_of").notNull(),
    status: top10StatusEnum("status").notNull().default("pending"),

    reviewedBy: integer("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("top10_week_status_idx").on(t.weekOf, t.status),
    uniqueIndex("top10_week_rank_idx").on(t.weekOf, t.rank),
  ],
);

export type Top10Item = typeof top10Items.$inferSelect;
