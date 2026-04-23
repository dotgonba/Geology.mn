/* eslint-disable no-console */
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { DUMP_PATH } from "./lib/paths";
import { closeDb, sql } from "./lib/db";

async function main() {
  console.log("=== srcms_forum_buleg (sections) ===");
  let sectionCount = 0;
  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_forum_buleg"])) {
    sectionCount++;
    if (sectionCount <= 8) {
      const name = repairMongolianText(String(row.ner ?? ""));
      console.log(
        `  id=${row.id}  "${name}"  topics=${row.niit_sedev} posts=${row.niit_bichleg}`,
      );
    }
  }
  console.log(`total: ${sectionCount}\n`);

  console.log("=== srcms_forum_bichleg (posts) ===");
  let posts = 0;
  let threads = 0;
  const authorCounts = new Map<number, number>();
  const yearCounts = new Map<number, number>();
  let suspiciousBodies = 0;
  const SPAM_RE = /\b(viagra|casino|loan|crypto|bitcoin|forex|\$\d|escort|porn)\b/i;

  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_forum_bichleg"])) {
    posts++;
    const author = Number(row.bichsen_hun) || 0;
    authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1);
    const t = Number(row.onsar) || 0;
    if (t) {
      const yr = new Date(t * 1000).getFullYear();
      yearCounts.set(yr, (yearCounts.get(yr) ?? 0) + 1);
    }
    if (Number(row.id) === Number(row.sedev_id)) threads++;
    const body = String(row.message ?? "");
    if (SPAM_RE.test(body)) suspiciousBodies++;
  }

  console.log(`total posts: ${posts}`);
  console.log(`total threads (root posts): ${threads}`);
  console.log(`unique authors: ${authorCounts.size}`);
  console.log(`posts flagged as spam (keyword match): ${suspiciousBodies}`);

  // Cross-reference with our migrated users
  const migratedRows = (await sql`
    select legacy_id from users where legacy_id is not null and legacy_id like 'srcms_users:%'
  `) as Array<{ legacy_id: string }>;
  const migratedIds = new Set(
    migratedRows.map((r) => Number(r.legacy_id.split(":")[1])),
  );
  console.log(`\nmigrated users: ${migratedIds.size}`);
  let postsFromMigrated = 0;
  for (const [author, count] of authorCounts) {
    if (migratedIds.has(author)) postsFromMigrated += count;
  }
  console.log(`posts from migrated users: ${postsFromMigrated}`);
  console.log(`posts from NOT-migrated users: ${posts - postsFromMigrated}`);

  const topYears = [...yearCounts.entries()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, 15);
  console.log(`\nposts by year: ${topYears.map(([y, n]) => `${y}:${n}`).join("  ")}`);
}

main()
  .then(() => closeDb())
  .catch(async (e) => {
    console.error(e);
    await closeDb();
    process.exit(1);
  });
