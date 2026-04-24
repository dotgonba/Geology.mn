import "server-only";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { comments, forumPosts, forumThreads } from "@/db/schema";

/**
 * DB-backed rate limiting by "time since last write."
 *
 * We intentionally query the real content tables rather than a separate
 * counter table — simpler, accurate, and zero risk of drift. Over a few
 * thousand writes per user it stays indexed and fast.
 */

const COMMENT_MIN_SECONDS = 10;
const THREAD_MIN_SECONDS = 60;
const POST_MIN_SECONDS = 15;

type Ok = { ok: true };
type Denied = { ok: false; retryAfterSeconds: number; reason: string };

export type LimitResult = Ok | Denied;

function secondsUntil(lastAt: Date, minSeconds: number): number {
  const elapsed = (Date.now() - lastAt.getTime()) / 1000;
  return Math.max(0, Math.ceil(minSeconds - elapsed));
}

export async function limitComment(userId: number): Promise<LimitResult> {
  const rows = await db
    .select({ createdAt: comments.createdAt })
    .from(comments)
    .where(eq(comments.authorId, userId))
    .orderBy(desc(comments.createdAt))
    .limit(1);
  const last = rows[0];
  if (!last) return { ok: true };
  const wait = secondsUntil(last.createdAt, COMMENT_MIN_SECONDS);
  if (wait > 0) {
    return {
      ok: false,
      retryAfterSeconds: wait,
      reason: `Please wait ${wait}s before posting another comment.`,
    };
  }
  return { ok: true };
}

export async function limitThread(userId: number): Promise<LimitResult> {
  const rows = await db
    .select({ createdAt: forumThreads.createdAt })
    .from(forumThreads)
    .where(eq(forumThreads.authorId, userId))
    .orderBy(desc(forumThreads.createdAt))
    .limit(1);
  const last = rows[0];
  if (!last) return { ok: true };
  const wait = secondsUntil(last.createdAt, THREAD_MIN_SECONDS);
  if (wait > 0) {
    return {
      ok: false,
      retryAfterSeconds: wait,
      reason: `Please wait ${wait}s before starting another thread.`,
    };
  }
  return { ok: true };
}

export async function limitForumPost(userId: number): Promise<LimitResult> {
  const rows = await db
    .select({ createdAt: forumPosts.createdAt })
    .from(forumPosts)
    .where(eq(forumPosts.authorId, userId))
    .orderBy(desc(forumPosts.createdAt))
    .limit(1);
  const last = rows[0];
  if (!last) return { ok: true };
  const wait = secondsUntil(last.createdAt, POST_MIN_SECONDS);
  if (wait > 0) {
    return {
      ok: false,
      retryAfterSeconds: wait,
      reason: `Please wait ${wait}s before replying again.`,
    };
  }
  return { ok: true };
}

/** Very cheap spam detector for public write surfaces. */
export function looksLikeSpam(body: string): boolean {
  const lower = body.toLowerCase();
  if (/(https?:\/\/[^\s]+){3,}/.test(lower)) return true; // 3+ links
  if (/\b(viagra|casino|loan|crypto|bitcoin|forex|escort|pharmacy)\b/.test(lower))
    return true;
  return false;
}
