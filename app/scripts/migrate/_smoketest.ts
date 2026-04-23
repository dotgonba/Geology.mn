/* eslint-disable no-console */
/**
 * End-to-end smoke test: read a small table from the real dump, apply
 * mojibake repair, print the result. Not a unit test — just to eyeball
 * that the pipeline is doing what we expect.
 */
import path from "node:path";
import { loadTable } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";

const DUMP = path.resolve(
  process.cwd(),
  "..",
  "wetransfer_geology-mn-backup-file-db_2026-04-19_2358",
  "geos_db.sql",
);

async function main() {
  console.log("reading:", DUMP);
  const rows = await loadTable(DUMP, "srcms_news_cats");
  console.log(`  ${rows.length} rows`);
  console.log("");
  for (const r of rows) {
    const raw = String(r.title ?? "");
    const fixed = repairMongolianText(raw);
    console.log(`  id=${r.id}  ${JSON.stringify(fixed)}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
