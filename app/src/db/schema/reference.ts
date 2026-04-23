import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { localeEnum, mineralSubtypeEnum } from "./enums";

/**
 * Minerals — structured reference data. Covers the three legacy tables:
 *   srcms_erdes (minerals), srcms_chuluulaguud (rocks), srcms_erdesuud (studies).
 * Attributes (formula, hardness, etc.) sit here alongside the bilingual title
 * and body in `mineral_translations`.
 */
export const minerals = pgTable(
  "minerals",
  {
    id: serial("id").primaryKey(),
    subtype: mineralSubtypeEnum("subtype").notNull().default("mineral"),
    heroImageUrl: text("hero_image_url"),

    formula: text("formula"),
    hardness: text("hardness"),
    mineralClass: text("mineral_class"),
    color: text("color"),
    origin: text("origin"),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),

    // Shape: "srcms_erdes:42" / "srcms_chuluulaguud:7".
    legacyId: text("legacy_id"),
  },
  (t) => [
    uniqueIndex("minerals_legacy_id_idx").on(t.legacyId),
    index("minerals_subtype_idx").on(t.subtype),
  ],
);

export const mineralTranslations = pgTable(
  "mineral_translations",
  {
    id: serial("id").primaryKey(),
    mineralId: integer("mineral_id")
      .notNull()
      .references(() => minerals.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
  },
  (t) => [
    uniqueIndex("mineral_translations_mineral_locale_idx").on(
      t.mineralId,
      t.locale,
    ),
    uniqueIndex("mineral_translations_locale_slug_idx").on(t.locale, t.slug),
  ],
);

export const glossaryTerms = pgTable(
  "glossary_terms",
  {
    id: serial("id").primaryKey(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    legacyId: text("legacy_id"),
  },
  (t) => [uniqueIndex("glossary_terms_legacy_id_idx").on(t.legacyId)],
);

export const glossaryTranslations = pgTable(
  "glossary_translations",
  {
    id: serial("id").primaryKey(),
    termId: integer("term_id")
      .notNull()
      .references(() => glossaryTerms.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
  },
  (t) => [
    uniqueIndex("glossary_translations_term_locale_idx").on(
      t.termId,
      t.locale,
    ),
    uniqueIndex("glossary_translations_locale_slug_idx").on(t.locale, t.slug),
  ],
);

export type Mineral = typeof minerals.$inferSelect;
export type MineralTranslation = typeof mineralTranslations.$inferSelect;
export type GlossaryTerm = typeof glossaryTerms.$inferSelect;
