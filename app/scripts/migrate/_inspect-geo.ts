/* eslint-disable no-console */
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { DUMP_PATH } from "./lib/paths";

async function main() {
  let total = 0;
  let hasName = 0;
  let hasWork = 0;
  let hasUni = 0;
  let hasEmail = 0;
  const samples: Record<string, unknown>[] = [];
  for await (const { row } of streamDumpRows(DUMP_PATH, ["geo"])) {
    total++;
    const name = repairMongolianText(String(row.name ?? "")).trim();
    const surname = repairMongolianText(String(row.surname ?? "")).trim();
    const uni = repairMongolianText(String(row.uni ?? "")).trim();
    const work = repairMongolianText(String(row.work ?? "")).trim();
    const email = String(row.email ?? "").trim();
    if (name) hasName++;
    if (work) hasWork++;
    if (uni) hasUni++;
    if (email) hasEmail++;
    if (samples.length < 8 && name) {
      samples.push({
        id: row.id,
        name: `${name} ${surname}`.trim(),
        uni,
        degree: repairMongolianText(String(row.degree ?? "")).trim(),
        byear: row.byear,
        email,
        comment: repairMongolianText(String(row.comment ?? "")).trim().slice(0, 40),
      });
    }
  }
  console.log(`total: ${total}`);
  console.log(`with name: ${hasName}`);
  console.log(`with university: ${hasUni}`);
  console.log(`with work: ${hasWork}`);
  console.log(`with email: ${hasEmail}`);
  console.log(`\nsamples:`);
  for (const s of samples) console.log("  " + JSON.stringify(s));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
