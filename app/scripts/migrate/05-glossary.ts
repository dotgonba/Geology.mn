/* eslint-disable no-console */
/**
 * Migration 05 — glossary.
 *
 * srcms_glossary (228 rows) → glossary_terms + glossary_translations (mn).
 * Lower quality bar than articles — glossary entries are naturally short
 * (median 414 chars, minimum 87). We drop anything under 50 visible chars.
 */

import { and, eq } from "drizzle-orm";
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { rewriteImagePaths } from "./lib/rewrite-html";
import { slugify, withSuffix } from "./lib/slug";
import { DUMP_PATH } from "./lib/paths";
import { closeDb, db, schema } from "./lib/db";

const MIN_BODY_CHARS = 50;

function visibleLength(html: string): number {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim().length;
}

const slugsInUse = new Set<string>();

async function primeSlugs() {
  const rows = await db
    .select({ slug: schema.glossaryTranslations.slug })
    .from(schema.glossaryTranslations)
    .where(eq(schema.glossaryTranslations.locale, "mn"));
  for (const r of rows) slugsInUse.add(r.slug);
}

function claimSlug(base: string): string {
  let slug = base;
  let i = 1;
  while (slugsInUse.has(slug)) {
    i++;
    slug = withSuffix(base, i);
    if (i > 500) throw new Error(`slug counter exhausted for ${base}`);
  }
  slugsInUse.add(slug);
  return slug;
}

async function main() {
  await primeSlugs();
  console.log(`Slug cache primed with ${slugsInUse.size} existing slugs.`);

  let seen = 0;
  let inserted = 0;
  let droppedShort = 0;
  let droppedEmpty = 0;

  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_glossary"])) {
    seen++;
    const title = repairMongolianText(String(row.title ?? "")).trim();
    const bodyRaw = repairMongolianText(String(row.comment ?? ""));
    if (!title || !bodyRaw) {
      droppedEmpty++;
      continue;
    }
    if (visibleLength(bodyRaw) < MIN_BODY_CHARS) {
      droppedShort++;
      continue;
    }
    const body = rewriteImagePaths(bodyRaw);
    const legacyId = `srcms_glossary:${row.id}`;

    const existing = await db
      .select({ id: schema.glossaryTerms.id })
      .from(schema.glossaryTerms)
      .where(eq(schema.glossaryTerms.legacyId, legacyId))
      .limit(1);

    let termId: number;
    if (existing.length) {
      termId = existing[0]!.id;
    } else {
      const [insertedRow] = await db
        .insert(schema.glossaryTerms)
        .values({ legacyId })
        .returning({ id: schema.glossaryTerms.id });
      termId = insertedRow!.id;
    }

    const existingTr = await db
      .select({ id: schema.glossaryTranslations.id })
      .from(schema.glossaryTranslations)
      .where(
        and(
          eq(schema.glossaryTranslations.termId, termId),
          eq(schema.glossaryTranslations.locale, "mn"),
        ),
      )
      .limit(1);
    if (existingTr.length) continue;

    const baseSlug = slugify(title, `term-${row.id}`);
    const slug = claimSlug(baseSlug);
    await db.insert(schema.glossaryTranslations).values({
      termId,
      locale: "mn",
      slug,
      title,
      body,
    });
    inserted++;
  }

  console.log(
    `\n  srcms_glossary: seen=${seen} inserted=${inserted} ` +
      `dropped_short=${droppedShort} dropped_empty=${droppedEmpty}`,
  );
  console.log("\n✓ Glossary migration complete.");
}

main()
  .then(() => closeDb())
  .catch(async (e) => {
    console.error(e);
    await closeDb();
    process.exit(1);
  });
