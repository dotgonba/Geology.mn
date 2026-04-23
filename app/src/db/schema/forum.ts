import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * Modern-lite forum (per Q1 decision): threads + replies only. Legacy PMs,
 * ranks, smileys, and attachments are skipped. Legacy posts migrate read-only
 * into threads/posts; new posts allowed from Phase 3 onward.
 */
export const forumSections = pgTable(
  "forum_sections",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    position: integer("position").notNull().default(0),
    legacyId: text("legacy_id"),
  },
  (t) => [
    uniqueIndex("forum_sections_slug_idx").on(t.slug),
    uniqueIndex("forum_sections_legacy_id_idx").on(t.legacyId),
  ],
);

export const forumThreads = pgTable(
  "forum_threads",
  {
    id: serial("id").primaryKey(),
    sectionId: integer("section_id")
      .notNull()
      .references(() => forumSections.id, { onDelete: "cascade" }),
    authorId: integer("author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    isLocked: boolean("is_locked").notNull().default(false),
    isPinned: boolean("is_pinned").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastPostAt: timestamp("last_post_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    viewsCount: integer("views_count").notNull().default(0),
    legacyId: text("legacy_id"),
  },
  (t) => [
    uniqueIndex("forum_threads_legacy_id_idx").on(t.legacyId),
    index("forum_threads_section_last_post_idx").on(
      t.sectionId,
      t.lastPostAt,
    ),
  ],
);

export const forumPosts = pgTable(
  "forum_posts",
  {
    id: serial("id").primaryKey(),
    threadId: integer("thread_id")
      .notNull()
      .references(() => forumThreads.id, { onDelete: "cascade" }),
    authorId: integer("author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    editedAt: timestamp("edited_at", { withTimezone: true }),
    legacyId: text("legacy_id"),
  },
  (t) => [
    uniqueIndex("forum_posts_legacy_id_idx").on(t.legacyId),
    index("forum_posts_thread_created_idx").on(t.threadId, t.createdAt),
  ],
);

export type ForumSection = typeof forumSections.$inferSelect;
export type ForumThread = typeof forumThreads.$inferSelect;
export type ForumPost = typeof forumPosts.$inferSelect;
