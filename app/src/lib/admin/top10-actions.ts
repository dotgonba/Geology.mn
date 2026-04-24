"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db/client";
import { top10Items } from "@/db/schema";
import { fetchUrlMetadata } from "./url-metadata";
import { isoWeek } from "./top10";

async function requireEditor() {
  const session = await auth();
  if (!session?.user) throw new Error("unauthorized");
  const role = session.user.role;
  if (role !== "admin" && role !== "editor") throw new Error("forbidden");
  return session.user;
}

type KnownCategory =
  | "volcanism"
  | "seismology"
  | "paleontology"
  | "mineralogy"
  | "climate"
  | "tectonics"
  | "hydrology";

const KNOWN_CATEGORIES: KnownCategory[] = [
  "volcanism",
  "seismology",
  "paleontology",
  "mineralogy",
  "climate",
  "tectonics",
  "hydrology",
];

function asCategory(v: string | null): KnownCategory | null {
  if (!v) return null;
  return (KNOWN_CATEGORIES as string[]).includes(v)
    ? (v as KnownCategory)
    : null;
}

/**
 * Add a URL to the current week's Top 10 queue. Fetches metadata and
 * inserts a pending row. Rank = next available slot in the week (1–10).
 */
export async function addTop10Url(rawUrl: string): Promise<
  | { ok: true; id: number }
  | { ok: false; message: string }
> {
  await requireEditor();
  const url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) {
    return { ok: false, message: "URL must start with http:// or https://" };
  }

  const meta = await fetchUrlMetadata(url);
  if (!meta.ok && !meta.title) {
    return {
      ok: false,
      message: `Could not fetch metadata: ${meta.error ?? "unknown error"}. You can still paste one manually via the edit form.`,
    };
  }

  const week = isoWeek();
  const rankRows = (await db.execute(sql`
    select coalesce(max(${top10Items.rank}), 0) + 1 as next_rank
    from ${top10Items}
    where ${top10Items.weekOf} = ${week}
  `)) as unknown as Array<{ next_rank: number }>;
  const rank = Math.min(rankRows[0]!.next_rank, 50);

  const [row] = await db
    .insert(top10Items)
    .values({
      rank,
      category: null,
      source: meta.source ?? new URL(url).hostname,
      sourceLocation: null,
      externalUrl: meta.url,
      titleEn: meta.title ?? "(untitled — please fill in)",
      titleMn: null,
      summaryEn: meta.description ?? null,
      summaryMn: null,
      weekOf: week,
      status: "pending",
    })
    .returning({ id: top10Items.id });

  revalidatePath("/admin/top10");
  return { ok: true, id: row!.id };
}

type UpdateInput = {
  id: number;
  rank: number;
  category: string;
  source: string;
  sourceLocation: string;
  externalUrl: string;
  titleEn: string;
  titleMn: string;
  summaryEn: string;
  summaryMn: string;
  status: "pending" | "approved" | "rejected";
};

export async function saveTop10Item(
  input: UpdateInput,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const session = await requireEditor();
  if (!input.titleEn.trim())
    return { ok: false, message: "Title (EN) is required." };
  if (!/^https?:\/\//i.test(input.externalUrl))
    return { ok: false, message: "External URL must be http/https." };

  await db
    .update(top10Items)
    .set({
      rank: Math.max(1, Math.min(50, Math.round(input.rank))),
      category: asCategory(input.category),
      source: input.source.trim() || "Unknown",
      sourceLocation: input.sourceLocation.trim() || null,
      externalUrl: input.externalUrl.trim(),
      titleEn: input.titleEn.trim(),
      titleMn: input.titleMn.trim() || null,
      summaryEn: input.summaryEn.trim() || null,
      summaryMn: input.summaryMn.trim() || null,
      status: input.status,
      reviewedBy:
        input.status !== "pending" ? Number(session.id) : null,
    })
    .where(eq(top10Items.id, input.id));

  revalidatePath("/admin/top10");
  revalidatePath("/mn");
  revalidatePath("/en");
  return { ok: true };
}

export async function setTop10Status(
  id: number,
  status: "pending" | "approved" | "rejected",
) {
  const session = await requireEditor();
  await db
    .update(top10Items)
    .set({
      status,
      reviewedBy: status !== "pending" ? Number(session.id) : null,
    })
    .where(eq(top10Items.id, id));
  revalidatePath("/admin/top10");
  revalidatePath("/mn");
  revalidatePath("/en");
}

export async function deleteTop10Item(id: number) {
  await requireEditor();
  await db.delete(top10Items).where(eq(top10Items.id, id));
  revalidatePath("/admin/top10");
}
