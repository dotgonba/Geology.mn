"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/db/client";
import { comments } from "@/db/schema";
import { limitComment, looksLikeSpam } from "./rate-limit";

export type SubmitCommentResult =
  | { ok: true; pending: true }
  | { ok: false; message: string; retryAfterSeconds?: number };

const MIN = 4;
const MAX = 4000;

/**
 * Post a comment to an article. Always lands as `is_approved=false` — even
 * the admin's own comments go through moderation so the queue stays the
 * single source of truth. Spam-regex matches are auto-flagged.
 */
export async function submitComment(
  articleId: number,
  body: string,
  articleSlug: string,
  locale: "en" | "mn",
): Promise<SubmitCommentResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, message: "You must be signed in to comment." };
  }
  const userId = Number(session.user.id);
  if (!Number.isFinite(userId)) {
    return { ok: false, message: "Invalid session." };
  }

  const trimmed = body.trim();
  if (trimmed.length < MIN) {
    return { ok: false, message: `Comment must be at least ${MIN} characters.` };
  }
  if (trimmed.length > MAX) {
    return { ok: false, message: `Comment must be under ${MAX} characters.` };
  }

  const limit = await limitComment(userId);
  if (!limit.ok) {
    return {
      ok: false,
      message: limit.reason,
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  const isSpam = looksLikeSpam(trimmed);
  await db.insert(comments).values({
    articleId,
    authorId: userId,
    body: trimmed,
    isApproved: false,
    isFlagged: isSpam,
  });

  revalidatePath(`/${locale}/articles/${articleSlug}`);
  revalidatePath("/admin/comments");
  return { ok: true, pending: true };
}
