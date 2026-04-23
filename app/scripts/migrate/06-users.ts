/* eslint-disable no-console */
/**
 * Migration 06 — users + admins.
 *
 * Quality bar: only keep users who have posted at least once.
 * srcms_users has 26,048 rows but 25,990 of them never posted; the bulk are
 * bot/spam registrations from the 2021–2023 period when the site was already
 * dormant. Keeping just the ~58 real contributors matches the
 * "quality-over-quantity" directive.
 *
 * Passwords: legacy stored as raw 32-char MD5. We put them in password_legacy
 * (never validated) and set must_reset=true. First login triggers the reset
 * flow and the new Argon2/bcrypt hash lands in password_hash.
 *
 * Admins (srcms_admins, 4 rows) imported separately with role=admin. If an
 * admin email collides with a forum user we keep one row and merge — admin
 * role wins.
 */

import { sql as drizzleSql, eq } from "drizzle-orm";
import { streamDumpRows, type Row } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { DUMP_PATH } from "./lib/paths";
import { closeDb, db, schema } from "./lib/db";

function parseUnix(v: unknown): Date | null {
  const n = Number(v) || 0;
  if (!n) return null;
  return new Date(n * 1000);
}

function validEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

type MigratedUser = {
  legacyId: string;
  email: string;
  name: string;
  role: "reader" | "contributor" | "editor" | "admin";
  passwordLegacy: string | null;
  createdAt: Date;
  lastLoginAt: Date | null;
  location: string | null;
  bio: string | null;
};

function mapSrcmsUser(row: Row): MigratedUser | null {
  const email = String(row.user_email ?? "").trim().toLowerCase();
  if (!email || !validEmail(email)) return null;
  const posts = Number(row.user_posts) || 0;
  if (posts === 0) return null; // quality bar: must have posted

  const pw = String(row.user_password ?? "");
  return {
    legacyId: `srcms_users:${row.user_id}`,
    email,
    name:
      repairMongolianText(String(row.user_name ?? "")).trim() ||
      email.split("@")[0]!,
    role: posts >= 50 ? "contributor" : "reader",
    passwordLegacy: pw.length ? pw : null,
    createdAt: parseUnix(row.user_register) ?? new Date("2008-01-01T00:00:00Z"),
    lastLoginAt: parseUnix(row.user_last_login),
    location: repairMongolianText(String(row.user_location ?? "")).trim() || null,
    bio: repairMongolianText(String(row.user_signature ?? "")).trim() || null,
  };
}

function mapSrcmsAdmin(row: Row): MigratedUser | null {
  const name = String(row.name ?? "").trim();
  if (!name) return null;
  const pw = String(row.password ?? "");
  // Admins had no email column in the legacy schema. We invent one so the
  // unique constraint holds; you'll change it post-migration or on first
  // login via the reset flow.
  const email = `${name.toLowerCase().replace(/[^a-z0-9]/g, "")}@admin.geology.mn`;
  return {
    legacyId: `srcms_admins:${row.id}`,
    email,
    name: repairMongolianText(name),
    role: "admin",
    passwordLegacy: pw.length ? pw : null,
    createdAt: new Date("2008-01-01T00:00:00Z"),
    lastLoginAt: null,
    location: null,
    bio: null,
  };
}

async function upsertUser(u: MigratedUser) {
  // Keep existing row if already imported (by legacyId). If email collision
  // on a different legacyId, skip (first writer wins).
  const existingById = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.legacyId, u.legacyId))
    .limit(1);
  if (existingById.length) return { action: "skipped" as const };

  const existingByEmail = await db
    .select({ id: schema.users.id, role: schema.users.role })
    .from(schema.users)
    .where(eq(schema.users.email, u.email))
    .limit(1);
  if (existingByEmail.length) {
    // If the newcomer is admin and existing isn't, promote.
    if (u.role === "admin" && existingByEmail[0]!.role !== "admin") {
      await db
        .update(schema.users)
        .set({ role: "admin", legacyId: u.legacyId })
        .where(eq(schema.users.id, existingByEmail[0]!.id));
      return { action: "promoted" as const };
    }
    return { action: "email-collision" as const };
  }

  await db.insert(schema.users).values({
    email: u.email,
    name: u.name,
    role: u.role,
    passwordHash: null,
    passwordLegacy: u.passwordLegacy,
    mustReset: true,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
    location: u.location,
    bio: u.bio,
    legacyId: u.legacyId,
  });
  return { action: "inserted" as const };
}

async function main() {
  console.log("Importing srcms_admins...");
  let adminsSeen = 0;
  let adminsInserted = 0;
  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_admins"])) {
    adminsSeen++;
    const u = mapSrcmsAdmin(row);
    if (!u) continue;
    const res = await upsertUser(u);
    if (res.action === "inserted") adminsInserted++;
    console.log(`  [${res.action}] ${u.email} (${u.name})`);
  }
  console.log(`  admins: seen=${adminsSeen} inserted=${adminsInserted}\n`);

  console.log("Importing srcms_users (posts>0 only)...");
  let seen = 0;
  let kept = 0;
  let droppedSpam = 0;
  let droppedNoEmail = 0;
  let emailCollisions = 0;
  let inserted = 0;

  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_users"])) {
    seen++;
    const posts = Number(row.user_posts) || 0;
    if (posts === 0) {
      droppedSpam++;
      continue;
    }
    const u = mapSrcmsUser(row);
    if (!u) {
      droppedNoEmail++;
      continue;
    }
    kept++;
    const res = await upsertUser(u);
    if (res.action === "inserted") inserted++;
    else if (res.action === "email-collision") emailCollisions++;
  }

  console.log(`  seen=${seen} kept=${kept} inserted=${inserted}`);
  console.log(
    `  dropped_spam_no_posts=${droppedSpam} dropped_invalid_email=${droppedNoEmail} email_collisions=${emailCollisions}`,
  );

  const total = (await db.execute(
    drizzleSql`select count(*)::int as n from users`,
  )) as unknown as Array<{ n: number }>;
  console.log(`\n✓ Users table: ${total[0]!.n} rows total.`);
}

main()
  .then(() => closeDb())
  .catch(async (e) => {
    console.error(e);
    await closeDb();
    process.exit(1);
  });
