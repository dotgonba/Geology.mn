/* eslint-disable no-console */
/**
 * Migration 01 — seed tags used by articles (primary categories are a fixed
 * Drizzle enum; no table insert needed for them).
 *
 * Idempotent: uses ON CONFLICT (slug) DO NOTHING via a uniqueIndex.
 */
import { sql as pgSql } from "drizzle-orm";
import { closeDb, db, schema } from "./lib/db";
import { collectTagSlugs } from "./lib/categories";

async function main() {
  const slugs = collectTagSlugs();
  console.log(`Seeding ${slugs.length} tags...`);
  for (const slug of slugs) {
    await db
      .insert(schema.tags)
      .values({ slug })
      .onConflictDoNothing({ target: schema.tags.slug });
  }

  const count = (await db.execute(
    pgSql`select count(*)::int as n from ${schema.tags}`,
  )) as unknown as Array<{ n: number }>;
  console.log(`✓ tags table: ${count[0]!.n} rows`);
}

main()
  .then(() => closeDb())
  .catch(async (e) => {
    console.error(e);
    await closeDb();
    process.exit(1);
  });
