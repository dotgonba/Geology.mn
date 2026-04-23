/* eslint-disable no-console */
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { DUMP_PATH } from "./lib/paths";

async function main() {
  let total = 0;
  let mn = 0;
  let en = 0;
  const onsarSamples = new Set<string>();
  const imageSamples = new Set<string>();
  const titles: string[] = [];
  const bodyLens: number[] = [];

  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_news"])) {
    total++;
    const lang = String(row.lang ?? "");
    if (lang === "mn") mn++;
    else if (lang === "en") en++;

    const title = repairMongolianText(String(row.title ?? ""));
    const onsar = String(row.onsar ?? "");
    const image = String(row.image ?? "");
    const body = String(row.body ?? "");

    if (titles.length < 6) titles.push(`[${lang}] ${title}`);
    if (onsarSamples.size < 20 && onsar) onsarSamples.add(onsar);
    if (imageSamples.size < 10 && image) imageSamples.add(image);
    bodyLens.push(body.length);
  }

  bodyLens.sort((a, b) => a - b);
  console.log(`total: ${total}  (mn=${mn} en=${en})\n`);
  console.log("title samples:");
  for (const t of titles) console.log("  " + t);
  console.log("\nonsar samples (date field):");
  for (const o of onsarSamples) console.log("  " + JSON.stringify(o));
  console.log("\nimage samples (hero):");
  for (const i of imageSamples) console.log("  " + JSON.stringify(i));
  console.log(
    `\nbody length: min=${bodyLens[0]} med=${bodyLens[Math.floor(bodyLens.length / 2)]} max=${bodyLens[bodyLens.length - 1]}`,
  );
  console.log(
    `  rows with body<200 chars: ${bodyLens.filter((n) => n < 200).length}`,
  );
  console.log(
    `  rows with body<500 chars: ${bodyLens.filter((n) => n < 500).length}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
