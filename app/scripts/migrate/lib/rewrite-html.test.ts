/* eslint-disable no-console */
import { rewriteHeroImage, rewriteImagePaths } from "./rewrite-html";

type Case = { label: string; in: string; want: string };

const imgCases: Case[] = [
  {
    label: "root-relative img",
    in: `<img src="/upload/news/foo.jpg" alt="x"/>`,
    want: `<img src="/legacy/upload/news/foo.jpg" alt="x"/>`,
  },
  {
    label: "old-domain absolute img",
    in: `<img src="http://www.geos.mn/upload/news/foo.jpg"/>`,
    want: `<img src="/legacy/upload/news/foo.jpg"/>`,
  },
  {
    label: "old-domain absolute img, no www",
    in: `<img src="https://geos.mn/Geyser/x.jpg"/>`,
    want: `<img src="/legacy/Geyser/x.jpg"/>`,
  },
  {
    label: "already-legacy path stays unchanged",
    in: `<img src="/legacy/upload/news/foo.jpg"/>`,
    want: `<img src="/legacy/upload/news/foo.jpg"/>`,
  },
  {
    label: "<a href> is NOT rewritten",
    in: `<a href="/upload/news/foo.pdf">link</a>`,
    want: `<a href="/upload/news/foo.pdf">link</a>`,
  },
  {
    label: "external http img stays unchanged",
    in: `<img src="http://example.com/x.jpg"/>`,
    want: `<img src="http://example.com/x.jpg"/>`,
  },
];

const heroCases: Array<{ label: string; in: string; want: string | null }> = [
  { label: "bare filename", in: "14_671.jpg", want: "/legacy/upload/news/14_671.jpg" },
  { label: "root path", in: "/foo.jpg", want: "/legacy/foo.jpg" },
  { label: "old-domain url", in: "http://www.geos.mn/foo.jpg", want: "/legacy/foo.jpg" },
  { label: "external url unchanged", in: "http://example.com/x.jpg", want: "http://example.com/x.jpg" },
  { label: "empty string", in: "", want: null },
  { label: "already legacy", in: "/legacy/foo.jpg", want: "/legacy/foo.jpg" },
];

let passed = 0;
let failed = 0;

for (const c of imgCases) {
  const got = rewriteImagePaths(c.in);
  const ok = got === c.want;
  if (ok) {
    passed++;
    console.log(`✓ img: ${c.label}`);
  } else {
    failed++;
    console.log(`✗ img: ${c.label}`);
    console.log(`  in:   ${c.in}`);
    console.log(`  want: ${c.want}`);
    console.log(`  got:  ${got}`);
  }
}
for (const c of heroCases) {
  const got = rewriteHeroImage(c.in);
  const ok = got === c.want;
  if (ok) {
    passed++;
    console.log(`✓ hero: ${c.label}`);
  } else {
    failed++;
    console.log(`✗ hero: ${c.label}`);
    console.log(`  in:   ${JSON.stringify(c.in)}`);
    console.log(`  want: ${JSON.stringify(c.want)}`);
    console.log(`  got:  ${JSON.stringify(got)}`);
  }
}
console.log(`\n${passed}/${passed + failed} tests passed`);
process.exit(failed > 0 ? 1 : 0);
