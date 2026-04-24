"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db/client";
import { passwordResetTokens, users } from "@/db/schema";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) throw new Error("unauthorized");
  if (session.user.role !== "admin") throw new Error("forbidden");
  return session.user;
}

type Role = "reader" | "contributor" | "editor" | "admin";

export async function setUserRole(userId: number, role: Role) {
  const me = await requireAdmin();
  // Guard: don't let an admin demote themselves to the point of losing access.
  if (Number(me.id) === userId && role !== "admin") {
    throw new Error("You can't demote yourself.");
  }
  await db.update(users).set({ role }).where(eq(users.id, userId));
  revalidatePath("/admin/users");
}

export async function issueResetLink(
  userId: number,
): Promise<{ ok: true; link: string }> {
  await requireAdmin();
  const rows = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!rows.length) throw new Error("User not found.");
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await db.insert(passwordResetTokens).values({
    token,
    userId,
    expiresAt,
  });
  const link = `${process.env.AUTH_URL ?? "http://localhost:3000"}/mn/reset-password/${token}`;
  return { ok: true, link };
}
