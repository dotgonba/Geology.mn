/* eslint-disable no-console */
import { slugify } from "./slug";

const cases: Array<{ in: string; want: string }> = [
  { in: "Hello World", want: "hello-world" },
  { in: "Plagioclase feldspar", want: "plagioclase-feldspar" },
  { in: "Тавантолгой", want: "tavantolgoi" },
  {
    in: "Тавантолгой, Оюутолгой, Асгатын хувь заяа хаашаа эргэх вэ?",
    want: "tavantolgoi-oyuutolgoi-asgatyn-khuv-zayaa-khaashaa-ergekh-ve",
  },
  { in: "Эрдэс судлал — Монгол", want: "erdes-sudlal-mongol" },
  { in: "   extra   whitespace   ", want: "extra-whitespace" },
  { in: "Trailing---", want: "trailing" },
  { in: "", want: "untitled" },
  { in: "!!@#$%", want: "untitled" },
];

let passed = 0;
let failed = 0;
for (const c of cases) {
  const got = slugify(c.in);
  const ok = got === c.want;
  if (ok) {
    passed++;
    console.log(`✓ ${JSON.stringify(c.in)} → ${JSON.stringify(got)}`);
  } else {
    failed++;
    console.log(`✗ ${JSON.stringify(c.in)}`);
    console.log(`  want: ${JSON.stringify(c.want)}`);
    console.log(`  got:  ${JSON.stringify(got)}`);
  }
}
console.log(`\n${passed}/${passed + failed} tests passed`);
process.exit(failed > 0 ? 1 : 0);
