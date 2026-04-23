import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { articles } from "./content";
import { users } from "./users";

/**
 * Article comments (Q8: native, moderated). Empty until the Phase 3 admin
 * moderation view lands; defined here so the schema is complete.
 */
export const comments = pgTable(
  "comments",
  {
    id: serial("id").primaryKey(),
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    authorId: integer("author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    authorNameLegacy: text("author_name_legacy"),
    body: text("body").notNull(),
    isApproved: boolean("is_approved").notNull().default(false),
    isFlagged: boolean("is_flagged").notNull().default(false),
    parentId: integer("parent_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("comments_article_idx").on(t.articleId),
    index("comments_approval_idx").on(t.isApproved, t.isFlagged),
  ],
);

export type Comment = typeof comments.$inferSelect;
