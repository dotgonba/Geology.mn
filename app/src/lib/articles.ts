import "server-only";
import { and, desc, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { articleTranslations, articles } from "@/db/schema";
import type { Locale } from "@/app/[locale]/dictionaries";

export type Category =
  | "volcanism"
  | "seismology"
  | "paleontology"
  | "mineralogy"
  | "climate"
  | "tectonics"
  | "hydrology";

export const CATEGORIES: Category[] = [
  "volcanism",
  "seismology",
  "paleontology",
  "mineralogy",
  "climate",
  "tectonics",
  "hydrology",
];

export function isCategory(value: string): value is Category {
  return (CATEGORIES as string[]).includes(value);
}

export type ArticleCard = {
  id: number;
  slug: string;
  title: string;
  dek: string | null;
  category: string | null;
  heroImageUrl: string | null;
  publishedAt: Date;
};

/** Articles filtered to a category, newest first. */
export async function fetchArticlesByCategory(
  locale: Locale,
  category: Category,
  limit = 100,
): Promise<ArticleCard[]> {
  const rows = await db
    .select({
      id: articles.id,
      slug: articleTranslations.slug,
      title: articleTranslations.title,
      dek: articleTranslations.dek,
      category: articles.category,
      heroImageUrl: articles.heroImageUrl,
      publishedAt: articles.publishedAt,
    })
    .from(articles)
    .innerJoin(
      articleTranslations,
      eq(articleTranslations.articleId, articles.id),
    )
    .where(
      and(
        eq(articles.status, "published"),
        lte(articles.publishedAt, sql`now()`),
        eq(articleTranslations.locale, locale),
        eq(articles.category, category),
      ),
    )
    .orderBy(desc(articles.publishedAt))
    .limit(limit);
  return rows;
}

/** Latest published articles visible in a given locale. */
export async function fetchLatestArticles(
  locale: Locale,
  limit = 12,
): Promise<ArticleCard[]> {
  const rows = await db
    .select({
      id: articles.id,
      slug: articleTranslations.slug,
      title: articleTranslations.title,
      dek: articleTranslations.dek,
      category: articles.category,
      heroImageUrl: articles.heroImageUrl,
      publishedAt: articles.publishedAt,
    })
    .from(articles)
    .innerJoin(
      articleTranslations,
      eq(articleTranslations.articleId, articles.id),
    )
    .where(
      and(
        eq(articles.status, "published"),
        lte(articles.publishedAt, sql`now()`),
        eq(articleTranslations.locale, locale),
      ),
    )
    .orderBy(desc(articles.publishedAt))
    .limit(limit);

  return rows;
}

export type ArticleDetail = ArticleCard & {
  body: string;
};

/** Fetch a single article by (locale, slug). Returns null if not present. */
export async function fetchArticleBySlug(
  locale: Locale,
  slug: string,
): Promise<ArticleDetail | null> {
  const rows = await db
    .select({
      id: articles.id,
      slug: articleTranslations.slug,
      title: articleTranslations.title,
      dek: articleTranslations.dek,
      body: articleTranslations.body,
      category: articles.category,
      heroImageUrl: articles.heroImageUrl,
      publishedAt: articles.publishedAt,
      status: articles.status,
    })
    .from(articles)
    .innerJoin(
      articleTranslations,
      eq(articleTranslations.articleId, articles.id),
    )
    .where(
      and(
        eq(articleTranslations.locale, locale),
        eq(articleTranslations.slug, slug),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  if (row.status !== "published" || row.publishedAt > new Date()) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    dek: row.dek,
    body: row.body,
    category: row.category,
    heroImageUrl: row.heroImageUrl,
    publishedAt: row.publishedAt,
  };
}
