import "server-only";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  articles,
  articleTranslations,
  glossaryTerms,
  glossaryTranslations,
  mineralTranslations,
  minerals,
} from "@/db/schema";
import type { Locale } from "@/app/[locale]/dictionaries";

export type SearchResult = {
  kind: "article" | "mineral" | "glossary";
  slug: string;
  title: string;
  snippet: string | null;
};

/**
 * Plain-ILIKE search across titles of articles, minerals, and glossary
 * terms in the requested locale. Cheap and language-agnostic — fine for
 * ~650 rows. Upgrade to tsvector + websearch_to_tsquery once the content
 * grows past a few thousand entries.
 */
export async function search(
  locale: Locale,
  query: string,
  limit = 30,
): Promise<SearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const pattern = `%${q.replace(/[%_]/g, "\\$&")}%`;

  const articleRows = await db
    .select({
      slug: articleTranslations.slug,
      title: articleTranslations.title,
      dek: articleTranslations.dek,
    })
    .from(articles)
    .innerJoin(
      articleTranslations,
      eq(articleTranslations.articleId, articles.id),
    )
    .where(
      and(
        eq(articleTranslations.locale, locale),
        eq(articles.status, "published"),
        or(
          ilike(articleTranslations.title, pattern),
          ilike(articleTranslations.dek, pattern),
        ),
      ),
    )
    .orderBy(desc(articles.publishedAt))
    .limit(limit);

  const mineralRows = await db
    .select({
      slug: mineralTranslations.slug,
      title: mineralTranslations.title,
    })
    .from(minerals)
    .innerJoin(
      mineralTranslations,
      eq(mineralTranslations.mineralId, minerals.id),
    )
    .where(
      and(
        eq(mineralTranslations.locale, locale),
        ilike(mineralTranslations.title, pattern),
      ),
    )
    .limit(limit);

  const glossaryRows = await db
    .select({
      slug: glossaryTranslations.slug,
      title: glossaryTranslations.title,
    })
    .from(glossaryTerms)
    .innerJoin(
      glossaryTranslations,
      eq(glossaryTranslations.termId, glossaryTerms.id),
    )
    .where(
      and(
        eq(glossaryTranslations.locale, locale),
        ilike(glossaryTranslations.title, pattern),
      ),
    )
    .limit(limit);

  const results: SearchResult[] = [
    ...articleRows.map((r) => ({
      kind: "article" as const,
      slug: r.slug,
      title: r.title,
      snippet: r.dek,
    })),
    ...mineralRows.map((r) => ({
      kind: "mineral" as const,
      slug: r.slug,
      title: r.title,
      snippet: null,
    })),
    ...glossaryRows.map((r) => ({
      kind: "glossary" as const,
      slug: r.slug,
      title: r.title,
      snippet: null,
    })),
  ];

  return results.slice(0, limit);
}

// Keep drizzle's `sql` as a re-export in case callers want to extend queries.
export { sql };
