/* eslint-disable no-console */
/**
 * Migration 04 — minerals, rocks, and mineral-studies.
 *
 * Three legacy tables fold into one `minerals` table with a subtype enum:
 *   • srcms_erdes         (131 rows) → subtype=mineral
 *   • srcms_chuluulaguud  (14 rows)  → subtype=rock
 *   • srcms_erdesuud      (36 rows)  → subtype=study
 *
 * All rows are Mongolian-only (no lang column). Bodies are substantial
 * reference content; no quality filter needed (min body is 1226 chars).
 * Inline images in bodies get rewritten to /legacy/…
 */

import { and, eq } from "drizzle-orm";
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { rewriteImagePaths } from "./lib/rewrite-html";
import { slugify, withSuffix } from "./lib/slug";
import { DUMP_PATH } from "./lib/paths";
import { closeDb, db, schema } from "./lib/db";

type Subtype = "mineral" | "rock" | "study";

const slugsInUse = new Set<string>();

async function primeSlugs() {
  const rows = await db
    .select({ slug: schema.mineralTranslations.slug })
    .from(schema.mineralTranslations)
    .where(eq(schema.mineralTranslations.locale, "mn"));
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

async function migrateTable(
  table: "srcms_erdes" | "srcms_chuluulaguud" | "srcms_erdesuud",
  subtype: Subtype,
) {
  let seen = 0;
  let inserted = 0;
  let skipped = 0;
  for await (const { row } of streamDumpRows(DUMP_PATH, [table])) {
    seen++;
    const title = repairMongolianText(String(row.title ?? "")).trim();
    const bodyRaw = repairMongolianText(String(row.comment ?? ""));
    if (!title || !bodyRaw) {
      skipped++;
      continue;
    }
    const body = rewriteImagePaths(bodyRaw);
    const legacyId = `${table}:${row.id}`;

    // Upsert the mineral row.
    const existing = await db
      .select({ id: schema.minerals.id })
      .from(schema.minerals)
      .where(eq(schema.minerals.legacyId, legacyId))
      .limit(1);

    let mineralId: number;
    if (existing.length) {
      mineralId = existing[0]!.id;
    } else {
      const [inserted] = await db
        .insert(schema.minerals)
        .values({ subtype, legacyId })
        .returning({ id: schema.minerals.id });
      mineralId = inserted!.id;
    }

    // Check for existing translation.
    const existingTr = await db
      .select({ id: schema.mineralTranslations.id })
      .from(schema.mineralTranslations)
      .where(
        and(
          eq(schema.mineralTranslations.mineralId, mineralId),
          eq(schema.mineralTranslations.locale, "mn"),
        ),
      )
      .limit(1);
    if (existingTr.length) continue;

    const baseSlug = slugify(title, `${subtype}-${row.id}`);
    const slug = claimSlug(baseSlug);
    await db.insert(schema.mineralTranslations).values({
      mineralId,
      locale: "mn",
      slug,
      title,
      body,
    });
    inserted++;
  }
  console.log(
    `  ${table} (subtype=${subtype}): seen=${seen} inserted=${inserted} skipped=${skipped}`,
  );
}

async function main() {
  await primeSlugs();
  console.log(`Slug cache primed with ${slugsInUse.size} existing slugs.`);

  console.log("Migrating minerals...");
  await migrateTable("srcms_erdes", "mineral");
  await migrateTable("srcms_chuluulaguud", "rock");
  await migrateTable("srcms_erdesuud", "study");
  console.log("\n✓ Mineral migration complete.");
}

main()
  .then(() => closeDb())
  .catch(async (e) => {
    console.error(e);
    await closeDb();
    process.exit(1);
  });
