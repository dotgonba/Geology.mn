"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db/client";
import { comments } from "@/db/schema";

async function requireEditor() {
  const session = await auth();
  if (!session?.user) throw new Error("unauthorized");
  if (session.user.role !== "admin" && session.user.role !== "editor")
    throw new Error("forbidden");
}

export async function approveComment(id: number) {
  await requireEditor();
  await db
    .update(comments)
    .set({ isApproved: true, isFlagged: false })
    .where(eq(comments.id, id));
  revalidatePath("/admin/comments");
}

export async function flagComment(id: number) {
  await requireEditor();
  await db
    .update(comments)
    .set({ isFlagged: true, isApproved: false })
    .where(eq(comments.id, id));
  revalidatePath("/admin/comments");
}

export async function deleteComment(id: number) {
  await requireEditor();
  await db.delete(comments).where(eq(comments.id, id));
  revalidatePath("/admin/comments");
}
