/* eslint-disable no-console */
/**
 * Migration 08 — people directory.
 *
 * Migrates the legacy `geo` table (497 rows) into `people`. Quality filter:
 * drop rows whose name field still shows triple-encoding mojibake (starts
 * with Ã/© control chars we can't recover). ~450 clean entries survive.
 *
 * degree is stored as a numeric (1–4) — kept as-is; we don't know the
 * mapping precisely enough to label it. Birth-year kept as integer.
 */

import { eq } from "drizzle-orm";
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { DUMP_PATH } from "./lib/paths";
import { closeDb, db, schema } from "./lib/db";

/** Name looks like triple-encoded mojibake if it has more "Ã" than real chars. */
function isMojibakeRemnant(s: string): boolean {
  if (!s) return true;
  const badChars = (s.match(/[ÃÂ©«ª]/g) ?? []).length;
  return badChars >= 3;
}

async function main() {
  let seen = 0;
  let inserted = 0;
  let skippedCorrupt = 0;
  let skippedEmpty = 0;
  let skippedExisting = 0;

  for await (const { row } of streamDumpRows(DUMP_PATH, ["geo"])) {
    seen++;
    const name = repairMongolianText(String(row.name ?? "")).trim();
    const surname = repairMongolianText(String(row.surname ?? "")).trim();
    if (!name) {
      skippedEmpty++;
      continue;
    }
    if (isMojibakeRemnant(name) || isMojibakeRemnant(surname)) {
      skippedCorrupt++;
      continue;
    }

    const legacyId = `geo:${row.id}`;
    const existing = await db
      .select({ id: schema.people.id })
      .from(schema.people)
      .where(eq(schema.people.legacyId, legacyId))
      .limit(1);
    if (existing.length) {
      skippedExisting++;
      continue;
    }

    const uni = repairMongolianText(String(row.uni ?? "")).trim() || null;
    const degree = String(row.degree ?? "").trim() || null;
    const gender = String(row.gender ?? "").trim() || null;
    const birthYear = Number(row.byear) || null;
    const bio = repairMongolianText(String(row.comment ?? "")).trim() || null;
    const opinion = repairMongolianText(String(row.opi ?? "")).trim() || null;
    const email = String(row.email ?? "").trim() || null;

    await db.insert(schema.people).values({
      name,
      surname: surname || null,
      university: uni,
      degree,
      gender,
      birthYear: birthYear && birthYear > 1900 && birthYear < 2025 ? birthYear : null,
      bio,
      opinion,
      email,
      work: null, // legacy `work` column was always "1" — meaningless
      legacyId,
    });
    inserted++;
  }

  console.log(
    `seen=${seen} inserted=${inserted} skipped_corrupt=${skippedCorrupt} ` +
      `skipped_empty=${skippedEmpty} skipped_existing=${skippedExisting}`,
  );
}

main()
  .then(() => closeDb())
  .catch(async (e) => {
    console.error(e);
    await closeDb();
    process.exit(1);
  });
