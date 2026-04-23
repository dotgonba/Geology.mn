import type { MetadataRoute } from "next";
import { and, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  articles,
  articleTranslations,
  glossaryTerms,
  glossaryTranslations,
  mineralTranslations,
  minerals,
  forumSections,
  forumThreads,
} from "@/db/schema";
import { CATEGORIES } from "@/lib/articles";
import { threadSlug } from "@/lib/forum";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const LOCALES = ["en", "mn"] as const;

/**
 * Dynamic sitemap. Includes home, section indexes, every article,
 * mineral, glossary term, and forum thread, for both locales where
 * the translation exists.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  // Locale homes & top-level sections
  for (const locale of LOCALES) {
    const base = `${SITE_URL}/${locale}`;
    entries.push(
      { url: base, lastModified: now, changeFrequency: "daily", priority: 1 },
      { url: `${base}/minerals`, lastModified: now, changeFrequency: "monthly" },
      { url: `${base}/glossary`, lastModified: now, changeFrequency: "monthly" },
      { url: `${base}/forum`, lastModified: now, changeFrequency: "daily" },
      { url: `${base}/directory`, lastModified: now, changeFrequency: "monthly" },
    );
    for (const cat of CATEGORIES) {
      entries.push({
        url: `${base}/category/${cat}`,
        lastModified: now,
        changeFrequency: "weekly",
      });
    }
  }

  // Articles (per locale)
  const articleRows = await db
    .select({
      slug: articleTranslations.slug,
      locale: articleTranslations.locale,
      publishedAt: articles.publishedAt,
    })
    .from(articles)
    .innerJoin(
      articleTranslations,
      eq(articleTranslations.articleId, articles.id),
    )
    .where(
      and(eq(articles.status, "published"), lte(articles.publishedAt, sql`now()`)),
    );
  for (const r of articleRows) {
    entries.push({
      url: `${SITE_URL}/${r.locale}/articles/${r.slug}`,
      lastModified: r.publishedAt,
      changeFrequency: "yearly",
    });
  }

  // Minerals
  const mineralRows = await db
    .select({
      slug: mineralTranslations.slug,
      locale: mineralTranslations.locale,
    })
    .from(minerals)
    .innerJoin(
      mineralTranslations,
      eq(mineralTranslations.mineralId, minerals.id),
    );
  for (const r of mineralRows) {
    entries.push({
      url: `${SITE_URL}/${r.locale}/minerals/${r.slug}`,
      lastModified: now,
      changeFrequency: "yearly",
    });
  }

  // Glossary terms
  const glossaryRows = await db
    .select({
      slug: glossaryTranslations.slug,
      locale: glossaryTranslations.locale,
    })
    .from(glossaryTerms)
    .innerJoin(
      glossaryTranslations,
      eq(glossaryTranslations.termId, glossaryTerms.id),
    );
  for (const r of glossaryRows) {
    entries.push({
      url: `${SITE_URL}/${r.locale}/glossary/${r.slug}`,
      lastModified: now,
      changeFrequency: "yearly",
    });
  }

  // Forum threads (mn locale only for now — we only have MN posts)
  const threadRows = await db
    .select({
      id: forumThreads.id,
      title: forumThreads.title,
      lastPostAt: forumThreads.lastPostAt,
      sectionSlug: forumSections.slug,
    })
    .from(forumThreads)
    .innerJoin(forumSections, eq(forumSections.id, forumThreads.sectionId));
  for (const t of threadRows) {
    entries.push({
      url: `${SITE_URL}/mn/forum/${t.sectionSlug}/${threadSlug({ id: t.id, title: t.title })}`,
      lastModified: t.lastPostAt,
      changeFrequency: "yearly",
    });
  }

  return entries;
}
