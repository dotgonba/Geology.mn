/* eslint-disable no-console */
/**
 * Roundtrip tests for the mojibake repair.
 *
 * We can't safely paste the corrupted byte sequences as source literals —
 * some bytes (0x8D, 0x81, 0x90 etc.) are undefined in Windows-1252 and may
 * be silently normalized by editors / pipelines. Instead we synthesize the
 * mojibake deterministically: encode clean Cyrillic as UTF-8, then decode
 * those bytes as Windows-1252. Repair should reverse that exactly.
 */
import iconv from "iconv-lite";
import { repairMongolianText } from "./mojibake";

/** Corrupt clean UTF-8 text the same way the legacy DB did. */
function synthesizeMojibake(clean: string): string {
  const utf8Bytes = Buffer.from(clean, "utf-8");
  return iconv.decode(utf8Bytes, "iso-8859-1");
}

const cleanCases: Array<{ label: string; clean: string }> = [
  { label: "single Mongolian word — 'Эрдэс'", clean: "Эрдэс" },
  { label: "two-word phrase — 'Эрдэс судлал'", clean: "Эрдэс судлал" },
  {
    label: "Mongolia mining phrase",
    clean: "Монгол Улсын уул уурхайн татвар",
  },
  {
    label: "mixed HTML + Cyrillic",
    clean: "<p>Энэ бол <strong>Монгол</strong> хэл юм.</p>",
  },
  { label: "long paragraph", clean: "Дэлхийн зах зээл дэх зэсийн үнэ." },
];

const passthroughCases: Array<{ label: string; text: string }> = [
  { label: "pure ASCII stays unchanged", text: "Plagioclase feldspar" },
  {
    label: "clean Cyrillic stays unchanged",
    text: "Эрдэс судлал — Монгол",
  },
  {
    label: "clean mixed HTML + Cyrillic stays unchanged",
    text: "<p>Цагаан <strong>Эрдэс</strong></p>",
  },
  { label: "empty string", text: "" },
  { label: "pure markup", text: "<p>&nbsp;</p>" },
];

let passed = 0;
let failed = 0;

for (const c of cleanCases) {
  const mojibake = synthesizeMojibake(c.clean);
  const repaired = repairMongolianText(mojibake);
  const ok = repaired === c.clean;
  if (ok) {
    passed++;
    console.log(`✓ repair: ${c.label}`);
  } else {
    failed++;
    console.log(`✗ repair: ${c.label}`);
    console.log(`  mojibake input: ${JSON.stringify(mojibake)}`);
    console.log(`  want:           ${JSON.stringify(c.clean)}`);
    console.log(`  got:            ${JSON.stringify(repaired)}`);
  }
}

for (const c of passthroughCases) {
  const got = repairMongolianText(c.text);
  const ok = got === c.text;
  if (ok) {
    passed++;
    console.log(`✓ passthrough: ${c.label}`);
  } else {
    failed++;
    console.log(`✗ passthrough: ${c.label}`);
    console.log(`  want: ${JSON.stringify(c.text)}`);
    console.log(`  got:  ${JSON.stringify(got)}`);
  }
}

console.log(`\n${passed}/${passed + failed} tests passed`);
process.exit(failed > 0 ? 1 : 0);
