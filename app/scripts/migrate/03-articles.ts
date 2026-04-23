/* eslint-disable no-console */
/**
 * Migration 03 — articles.
 *
 * Reads:
 *   • srcms_news         (212 rows; type=news, bilingual via row.lang)
 *   • srcms_erdessudlal  (80 rows; type=longform, assumed Mongolian)
 *
 * Writes:
 *   • articles (+ article_translations)
 *   • article_tags
 *
 * Pipeline per row:
 *   1. Repair mojibake on title, comment/dek, body.
 *   2. Drop if repaired body is under 200 chars of real content
 *      (our "worth the work" quality bar).
 *   3. Slugify the title (Cyrillic → Latin transliteration).
 *   4. Parse the legacy date, fall back to 2008-01-01 if unparseable.
 *   5. Rewrite inline <img src> paths to /legacy/…
 *   6. Map legacy category → our 7-enum + tags.
 *   7. Insert article (ON CONFLICT legacy_id DO NOTHING).
 *   8. Insert translation (ON CONFLICT (article_id, locale) DO NOTHING).
 *      If the slug collides on (locale, slug) we retry with -2, -3, …
 *   9. Insert article_tags links.
 *
 * Idempotent — safe to re-run. Slug uniqueness enforced by a retry loop.
 */

import { and, eq } from "drizzle-orm";
import { streamDumpRows, type Row } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { rewriteHeroImage, rewriteImagePaths } from "./lib/rewrite-html";
import { slugify, withSuffix } from "./lib/slug";
import { LEGACY_NEWS_CAT_MAP } from "./lib/categories";
import { DUMP_PATH } from "./lib/paths";
import { closeDb, db, schema } from "./lib/db";

const MIN_BODY_CHARS = 200;

type Locale = "en" | "mn";

/** Visible character count — strip HTML tags and entities, trim whitespace. */
function visibleLength(html: string): number {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim().length;
}

/** Parse legacy onsar. Format is typically "12 Jan 2008". */
function parseOnsar(value: unknown): Date {
  const s = String(value ?? "").trim();
  if (!s) return new Date("2008-01-01T00:00:00Z");
  const d = new Date(s);
  return isNaN(d.getTime()) ? new Date("2008-01-01T00:00:00Z") : d;
}

/** Track slugs we've claimed in this run (per-locale) so we can append a
 *  numeric suffix on collisions without relying on DB-level error handling. */
const slugsInUse: Record<Locale, Set<string>> = { en: new Set(), mn: new Set() };

async function primeSlugCache() {
  const existing = await db
    .select({
      locale: schema.articleTranslations.locale,
      slug: schema.articleTranslations.slug,
    })
    .from(schema.articleTranslations);
  for (const row of existing) {
    slugsInUse[row.locale as Locale].add(row.slug);
  }
}

function claimSlug(locale: Locale, base: string): string {
  let slug = base;
  let suffix = 1;
  while (slugsInUse[locale].has(slug)) {
    suffix++;
    slug = withSuffix(base, suffix);
    if (suffix > 500) throw new Error(`slug counter exhausted for ${base}`);
  }
  slugsInUse[locale].add(slug);
  return slug;
}

async function insertTranslation(
  articleId: number,
  locale: Locale,
  baseSlug: string,
  title: string,
  dek: string | null,
  body: string,
) {
  // If a translation already exists for this (article, locale), skip.
  const existing = await db
    .select({
      id: schema.articleTranslations.id,
      slug: schema.articleTranslations.slug,
    })
    .from(schema.articleTranslations)
    .where(
      and(
        eq(schema.articleTranslations.articleId, articleId),
        eq(schema.articleTranslations.locale, locale),
      ),
    )
    .limit(1);
  if (existing.length > 0) return existing[0]!.id;

  const slug = claimSlug(locale, baseSlug);
  const [row] = await db
    .insert(schema.articleTranslations)
    .values({ articleId, locale, slug, title, dek: dek ?? null, body })
    .returning({ id: schema.articleTranslations.id });
  return row!.id;
}

/** Cache tag lookups so we hit the DB once per tag slug. */
const tagIdCache = new Map<string, number>();
async function getTagId(slug: string): Promise<number> {
  if (tagIdCache.has(slug)) return tagIdCache.get(slug)!;
  const rows = await db
    .select({ id: schema.tags.id })
    .from(schema.tags)
    .where(eq(schema.tags.slug, slug))
    .limit(1);
  if (!rows.length) throw new Error(`tag slug ${slug} not seeded`);
  tagIdCache.set(slug, rows[0]!.id);
  return rows[0]!.id;
}

type ArticleInput = {
  legacyId: string;
  locale: Locale;
  title: string;
  dek: string | null;
  body: string;
  publishedAt: Date;
  category: string | null;
  tagSlugs: string[];
  heroImageUrl: string | null;
  type: "news" | "longform";
  authorNameLegacy: string | null;
};

async function upsertArticle(input: ArticleInput) {
  // 1. Find or insert the article row (language-neutral).
  const existing = await db
    .select({ id: schema.articles.id })
    .from(schema.articles)
    .where(eq(schema.articles.legacyId, input.legacyId))
    .limit(1);

  let articleId: number;
  if (existing.length) {
    articleId = existing[0]!.id;
  } else {
    const [inserted] = await db
      .insert(schema.articles)
      .values({
        type: input.type,
        category: input.category as never,
        status: "published",
        heroImageUrl: input.heroImageUrl,
        publishedAt: input.publishedAt,
        authorNameLegacy: input.authorNameLegacy,
        legacyId: input.legacyId,
      })
      .returning({ id: schema.articles.id });
    articleId = inserted!.id;
  }

  // 2. Insert the translation.
  const baseSlug = slugify(input.title, `article-${input.legacyId.replace(":", "-")}`);
  await insertTranslation(
    articleId,
    input.locale,
    baseSlug,
    input.title,
    input.dek,
    input.body,
  );

  // 3. Link tags. Idempotent via PK (article_id, tag_id).
  for (const slug of input.tagSlugs) {
    const tagId = await getTagId(slug);
    await db
      .insert(schema.articleTags)
      .values({ articleId, tagId })
      .onConflictDoNothing();
  }

  return articleId;
}

type Stats = {
  seen: number;
  inserted: number;
  droppedShort: number;
  droppedEmpty: number;
};

function makeStats(): Stats {
  return { seen: 0, inserted: 0, droppedShort: 0, droppedEmpty: 0 };
}

async function migrateSrcmsNews(stats: Stats) {
  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_news"])) {
    stats.seen++;
    const langRaw = String(row.lang ?? "").trim().toLowerCase();
    const locale: Locale = langRaw === "en" ? "en" : "mn";

    const title = repairMongolianText(String(row.title ?? "")).trim();
    const dekRaw = repairMongolianText(String(row.comment ?? "")).trim();
    const bodyRaw = repairMongolianText(String(row.body ?? ""));

    if (!title || !bodyRaw) {
      stats.droppedEmpty++;
      continue;
    }
    if (visibleLength(bodyRaw) < MIN_BODY_CHARS) {
      stats.droppedShort++;
      continue;
    }

    const body = rewriteImagePaths(bodyRaw);
    const heroImageUrl = rewriteHeroImage(String(row.image ?? ""));
    const publishedAt = parseOnsar(row.onsar);

    const catId = Number(row.cat);
    const catMap = LEGACY_NEWS_CAT_MAP[catId] ?? { category: null, tags: [] };

    await upsertArticle({
      legacyId: `srcms_news:${row.id}`,
      locale,
      title,
      dek: dekRaw || null,
      body,
      publishedAt,
      category: catMap.category,
      tagSlugs: catMap.tags,
      heroImageUrl,
      type: "news",
      authorNameLegacy: null,
    });
    stats.inserted++;
  }
}

async function migrateSrcmsErdessudlal(stats: Stats) {
  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_erdessudlal"])) {
    stats.seen++;
    const title = repairMongolianText(String(row.title ?? "")).trim();
    const bodyRaw = repairMongolianText(String(row.comment ?? ""));

    if (!title || !bodyRaw) {
      stats.droppedEmpty++;
      continue;
    }
    if (visibleLength(bodyRaw) < MIN_BODY_CHARS) {
      stats.droppedShort++;
      continue;
    }

    const body = rewriteImagePaths(bodyRaw);
    // srcms_erdessudlal has no date column — fall back to the site launch.
    const publishedAt = new Date("2008-06-01T00:00:00Z");

    await upsertArticle({
      legacyId: `srcms_erdessudlal:${row.id}`,
      locale: "mn",
      title,
      dek: null,
      body,
      publishedAt,
      category: "mineralogy",
      tagSlugs: ["mineralogy-study"],
      heroImageUrl: null,
      type: "longform",
      authorNameLegacy: null,
    });
    stats.inserted++;
  }
}

async function main() {
  const news = makeStats();
  const studies = makeStats();

  // Ensure the "mineralogy-study" tag exists (not in the news-cats map).
  await db
    .insert(schema.tags)
    .values({ slug: "mineralogy-study" })
    .onConflictDoNothing({ target: schema.tags.slug });

  // Pre-load existing (locale, slug) claims so re-runs respect prior state.
  await primeSlugCache();

  console.log("Migrating srcms_news...");
  await migrateSrcmsNews(news);
  console.log(
    `  seen=${news.seen}  inserted=${news.inserted}  ` +
      `dropped_short=${news.droppedShort}  dropped_empty=${news.droppedEmpty}`,
  );

  console.log("\nMigrating srcms_erdessudlal...");
  await migrateSrcmsErdessudlal(studies);
  console.log(
    `  seen=${studies.seen}  inserted=${studies.inserted}  ` +
      `dropped_short=${studies.droppedShort}  dropped_empty=${studies.droppedEmpty}`,
  );

  console.log("\n✓ Article migration complete.");
}

main()
  .then(() => closeDb())
  .catch(async (e) => {
    console.error(e);
    await closeDb();
    process.exit(1);
  });
