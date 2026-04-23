/* eslint-disable no-console */
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { DUMP_PATH } from "./lib/paths";

async function main() {
  const imgSrcs = new Set<string>();
  const hrefs = new Set<string>();
  let count = 0;
  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_news"])) {
    const body = repairMongolianText(String(row.body ?? ""));
    // All img src values
    for (const m of body.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
      imgSrcs.add(m[1]!);
    }
    for (const m of body.matchAll(/<a[^>]+href=["']([^"']+)["']/gi)) {
      hrefs.add(m[1]!);
    }
    count++;
    if (count >= 30 && imgSrcs.size >= 20) break;
  }
  console.log("Unique <img src> samples (first 25):");
  for (const s of [...imgSrcs].slice(0, 25)) console.log("  " + s);
  console.log(`\nUnique <a href> samples (first 15):`);
  for (const s of [...hrefs].slice(0, 15)) console.log("  " + s);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
