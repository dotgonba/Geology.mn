/* eslint-disable no-console */
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { DUMP_PATH } from "./lib/paths";

async function inspect(table: string, samples: number = 3) {
  console.log(`\n=== ${table} ===`);
  let count = 0;
  let shown = 0;
  const lens: number[] = [];
  for await (const { row } of streamDumpRows(DUMP_PATH, [table])) {
    count++;
    const title = repairMongolianText(String(row.title ?? ""));
    const body = repairMongolianText(String(row.comment ?? ""));
    lens.push(body.length);
    if (shown < samples) {
      console.log(`id=${row.id}  title=${JSON.stringify(title.slice(0, 80))}`);
      console.log(`   body len=${body.length}  preview=${JSON.stringify(body.replace(/<[^>]+>/g, "").trim().slice(0, 120))}`);
      shown++;
    }
  }
  lens.sort((a, b) => a - b);
  console.log(`rows: ${count}  body lens — min=${lens[0]} med=${lens[Math.floor(lens.length/2)]} max=${lens[lens.length-1]}`);
  console.log(`  < 100 chars: ${lens.filter(n => n < 100).length}`);
  console.log(`  < 200 chars: ${lens.filter(n => n < 200).length}`);
}

async function main() {
  await inspect("srcms_erdes");
  await inspect("srcms_chuluulaguud");
  await inspect("srcms_erdesuud");
  await inspect("srcms_glossary");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
