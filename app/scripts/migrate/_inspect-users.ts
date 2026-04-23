/* eslint-disable no-console */
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { DUMP_PATH } from "./lib/paths";

type R = Record<string, string | number | null>;

function nowUnix() {
  return Math.floor(Date.now() / 1000);
}

async function main() {
  let total = 0;
  let emptyEmail = 0;
  let invalidEmail = 0;
  let zeroPosts = 0;
  const passwordLens = new Set<number>();
  const regYears = new Map<number, number>();
  const lastLoginYears = new Map<number, number>();
  const postCounts: number[] = [];
  const duplicateEmails = new Map<string, number>();
  const samples: R[] = [];
  let dormantNoPost = 0;

  const fiveYearsAgo = nowUnix() - 5 * 365 * 86400;

  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_users"])) {
    total++;
    const email = String(row.user_email ?? "").trim().toLowerCase();
    if (!email) emptyEmail++;
    else if (!/.@./.test(email)) invalidEmail++;
    else {
      duplicateEmails.set(email, (duplicateEmails.get(email) ?? 0) + 1);
    }

    const pw = String(row.user_password ?? "");
    passwordLens.add(pw.length);

    const reg = Number(row.user_register) || 0;
    const login = Number(row.user_last_login) || 0;
    const posts = Number(row.user_posts) || 0;
    postCounts.push(posts);
    if (posts === 0) zeroPosts++;

    if (reg) {
      const yr = new Date(reg * 1000).getFullYear();
      regYears.set(yr, (regYears.get(yr) ?? 0) + 1);
    }
    if (login) {
      const yr = new Date(login * 1000).getFullYear();
      lastLoginYears.set(yr, (lastLoginYears.get(yr) ?? 0) + 1);
    }

    if (posts === 0 && (login === 0 || login < fiveYearsAgo)) dormantNoPost++;

    if (samples.length < 4 && email) {
      samples.push({
        id: row.user_id,
        name: repairMongolianText(String(row.user_name ?? "")),
        email,
        pw_len: pw.length,
        posts,
        reg: reg ? new Date(reg * 1000).toISOString().slice(0, 10) : "-",
        login: login ? new Date(login * 1000).toISOString().slice(0, 10) : "-",
      });
    }
  }

  console.log(`total: ${total}`);
  console.log(`empty email: ${emptyEmail}`);
  console.log(`invalid email: ${invalidEmail}`);
  console.log(`zero posts: ${zeroPosts}`);
  console.log(`dormant (no posts, no login in 5+yr): ${dormantNoPost}`);
  console.log(`password lengths seen: ${[...passwordLens].sort((a, b) => a - b).join(", ")}`);

  const dups = [...duplicateEmails.entries()].filter(([, n]) => n > 1);
  console.log(`duplicate emails: ${dups.length} (${dups.slice(0, 5).map(([e, n]) => `${e}×${n}`).join(", ")})`);

  const topRegYears = [...regYears.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  console.log(`\ntop registration years: ${topRegYears.map(([y, n]) => `${y}:${n}`).join("  ")}`);
  const topLoginYears = [...lastLoginYears.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  console.log(`top last-login years:   ${topLoginYears.map(([y, n]) => `${y}:${n}`).join("  ")}`);

  console.log(`\nsample rows:`);
  for (const s of samples) console.log("  " + JSON.stringify(s));

  // Estimate survivors
  const survivors = total - dormantNoPost - emptyEmail - invalidEmail;
  console.log(`\n→ estimated survivors after base filter: ~${survivors}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
