"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { del, put } from "@vercel/blob";
import { auth } from "@/auth";
import { db } from "@/db/client";
import { media } from "@/db/schema";

async function requireEditor() {
  const session = await auth();
  if (!session?.user) throw new Error("unauthorized");
  if (session.user.role !== "admin" && session.user.role !== "editor")
    throw new Error("forbidden");
  return session.user;
}

export type UploadResult =
  | { ok: true; id: number; url: string }
  | { ok: false; message: string };

export async function uploadMedia(formData: FormData): Promise<UploadResult> {
  const user = await requireEditor();
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return {
      ok: false,
      message:
        "BLOB_READ_WRITE_TOKEN is not configured. Set it in .env.local to enable uploads.",
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "No file provided." };
  }
  if (file.size > 25 * 1024 * 1024) {
    return { ok: false, message: "Max file size is 25 MB." };
  }

  const caption = String(formData.get("caption") ?? "").trim();
  // Normalize filename: lowercase, replace spaces, keep extension.
  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
  const key = `media/${Date.now()}-${safeName}`;

  try {
    const blob = await put(key, file, {
      access: "public",
      addRandomSuffix: false,
    });
    const [row] = await db
      .insert(media)
      .values({
        source: "blob",
        url: blob.url,
        captionEn: caption || null,
        uploadedBy: Number(user.id),
      })
      .returning({ id: media.id, url: media.url });
    revalidatePath("/admin/media");
    return { ok: true, id: row!.id, url: row!.url };
  } catch (err) {
    return {
      ok: false,
      message: `Upload failed: ${(err as Error).message}`,
    };
  }
}

export async function deleteMedia(id: number) {
  await requireEditor();
  const rows = await db.select().from(media).where(eq(media.id, id)).limit(1);
  const row = rows[0];
  if (!row) return;
  // Remove blob if it's actually hosted by us. Legacy items (source='legacy')
  // stay on disk in /public/legacy/ — we just drop the DB row.
  if (row.source === "blob" && process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      await del(row.url);
    } catch {
      // ignore; we still want to drop the DB row
    }
  }
  await db.delete(media).where(eq(media.id, id));
  revalidatePath("/admin/media");
}
