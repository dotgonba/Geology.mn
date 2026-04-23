/* eslint-disable no-console */
import { parseValueList, splitTuples } from "./sql-dump";

type Case<T> = { label: string; in: string; want: T };

const listCases: Array<Case<Array<string | number | null>>> = [
  { label: "int + string + null", in: `1, 'hello', NULL`, want: [1, "hello", null] },
  { label: "escaped quote", in: `'it\\'s'`, want: ["it's"] },
  { label: "escaped newline", in: `'line1\\nline2'`, want: ["line1\nline2"] },
  { label: "escaped backslash", in: `'a\\\\b'`, want: ["a\\b"] },
  { label: "negative int", in: `-42`, want: [-42] },
  {
    label: "html with entities",
    in: `1, '<p>hello &amp; world</p>', 'cat\\'s cradle'`,
    want: [1, "<p>hello &amp; world</p>", "cat's cradle"],
  },
  { label: "quote-containing string", in: `'say "hi"'`, want: ['say "hi"'] },
];

const tupleCases: Array<Case<string[]>> = [
  {
    label: "simple",
    in: `(1, 'a'), (2, 'b')`,
    want: ["1, 'a'", "2, 'b'"],
  },
  {
    label: "comma inside quoted string",
    in: `(1, 'a, b, c'), (2, 'd')`,
    want: ["1, 'a, b, c'", "2, 'd'"],
  },
  {
    label: "escaped quote inside string doesn't end tuple",
    in: `(1, 'it\\'s'), (2, 'ok')`,
    want: ["1, 'it\\'s'", "2, 'ok'"],
  },
];

let passed = 0;
let failed = 0;

for (const c of listCases) {
  const got = parseValueList(c.in);
  const ok = JSON.stringify(got) === JSON.stringify(c.want);
  if (ok) {
    passed++;
    console.log(`✓ parseValueList: ${c.label}`);
  } else {
    failed++;
    console.log(`✗ parseValueList: ${c.label}`);
    console.log(`  in:   ${JSON.stringify(c.in)}`);
    console.log(`  want: ${JSON.stringify(c.want)}`);
    console.log(`  got:  ${JSON.stringify(got)}`);
  }
}

for (const c of tupleCases) {
  const got = splitTuples(c.in);
  const ok = JSON.stringify(got) === JSON.stringify(c.want);
  if (ok) {
    passed++;
    console.log(`✓ splitTuples: ${c.label}`);
  } else {
    failed++;
    console.log(`✗ splitTuples: ${c.label}`);
    console.log(`  in:   ${JSON.stringify(c.in)}`);
    console.log(`  want: ${JSON.stringify(c.want)}`);
    console.log(`  got:  ${JSON.stringify(got)}`);
  }
}

console.log(`\n${passed}/${passed + failed} tests passed`);
process.exit(failed > 0 ? 1 : 0);
