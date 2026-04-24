import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { top10Items } from "@/db/schema";

/**
 * ISO week key — e.g. "2026-W17". Standardized so the weekOf column can
 * participate in simple equality queries and a UI can group by week.
 */
export function isoWeek(date: Date = new Date()): string {
  // Shift to Thursday in the current week so the week number is correct.
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export async function fetchTop10ByWeek(week: string) {
  return db
    .select()
    .from(top10Items)
    .where(eq(top10Items.weekOf, week))
    .orderBy(top10Items.rank);
}

export async function fetchTop10AllWeeks(limit = 60) {
  return db
    .select()
    .from(top10Items)
    .orderBy(desc(top10Items.weekOf), top10Items.rank)
    .limit(limit);
}

/** Publicly visible approved items for the current week. */
export async function fetchCurrentTop10(limit = 10) {
  const week = isoWeek();
  return db
    .select()
    .from(top10Items)
    .where(and(eq(top10Items.weekOf, week), eq(top10Items.status, "approved")))
    .orderBy(top10Items.rank)
    .limit(limit);
}
