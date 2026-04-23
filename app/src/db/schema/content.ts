import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import {
  articleTypeEnum,
  categoryEnum,
  localeEnum,
  publishStatusEnum,
} from "./enums";
import { users } from "./users";

/**
 * Articles — language-neutral row. All locale-specific content (title, slug,
 * body) lives in `article_translations`. An article may exist in one or both
 * locales: legacy data is ~212 single-language rows, so many articles ship
 * without a counterpart translation and 404 in the other locale.
 */
export const articles = pgTable(
  "articles",
  {
    id: serial("id").primaryKey(),
    type: articleTypeEnum("type").notNull().default("news"),
    category: categoryEnum("category"),
    authorId: integer("author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    authorNameLegacy: text("author_name_legacy"),

    status: publishStatusEnum("status").notNull().default("published"),
    heroImageUrl: text("hero_image_url"),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),

    isFeatured: boolean("is_featured").notNull().default(false),
    viewsCount: integer("views_count").notNull().default(0),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),

    // Migration bookkeeping. Shape: "srcms_news:14" / "srcms_erdessudlal:51".
    legacyId: text("legacy_id"),
  },
  (t) => [
    uniqueIndex("articles_legacy_id_idx").on(t.legacyId),
    index("articles_status_published_at_idx").on(t.status, t.publishedAt),
    index("articles_category_idx").on(t.category),
    index("articles_is_featured_idx").on(t.isFeatured),
  ],
);

export const articleTranslations = pgTable(
  "article_translations",
  {
    id: serial("id").primaryKey(),
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    dek: text("dek"),
    body: text("body").notNull(),
  },
  (t) => [
    uniqueIndex("article_translations_article_locale_idx").on(
      t.articleId,
      t.locale,
    ),
    uniqueIndex("article_translations_locale_slug_idx").on(t.locale, t.slug),
  ],
);

export const tags = pgTable(
  "tags",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    // Free-text bilingual labels (optional; can be filled in the admin later).
    labelEn: text("label_en"),
    labelMn: text("label_mn"),
  },
  (t) => [uniqueIndex("tags_slug_idx").on(t.slug)],
);

export const articleTags = pgTable(
  "article_tags",
  {
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.articleId, t.tagId] })],
);

export type Article = typeof articles.$inferSelect;
export type ArticleTranslation = typeof articleTranslations.$inferSelect;
export type Tag = typeof tags.$inferSelect;
