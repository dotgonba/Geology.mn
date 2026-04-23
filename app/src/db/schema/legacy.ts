import { pgTable, serial, text, uniqueIndex } from "drizzle-orm/pg-core";

/**
 * Legacy URL redirects. Maps old PHP URLs to new canonical paths so old
 * bookmarks / external links / email-sent PDFs still resolve. Populated by
 * the migration scripts; read by a catch-all /index.php route handler.
 *
 * Example rows:
 *   ('/index.php?pid=21',             '/mn/minerals')
 *   ('/glossary_details.php?id=51',   '/mn/glossary/plagioclase')
 *   ('/index.php?id=14',              '/mn/articles/some-slug')
 */
export const legacyRedirects = pgTable(
  "legacy_redirects",
  {
    id: serial("id").primaryKey(),
    legacyPath: text("legacy_path").notNull(),
    targetPath: text("target_path").notNull(),
  },
  (t) => [uniqueIndex("legacy_redirects_legacy_path_idx").on(t.legacyPath)],
);

export type LegacyRedirect = typeof legacyRedirects.$inferSelect;
