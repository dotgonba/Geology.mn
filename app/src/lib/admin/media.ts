import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { media } from "@/db/schema";

export async function fetchAdminMedia(limit = 200) {
  return db
    .select()
    .from(media)
    .orderBy(desc(media.createdAt))
    .limit(limit);
}

export async function fetchMediaById(id: number) {
  const rows = await db.select().from(media).where(eq(media.id, id)).limit(1);
  return rows[0] ?? null;
}

export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}
