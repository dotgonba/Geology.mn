"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db/client";
import { forumPosts, forumSections, forumThreads } from "@/db/schema";
import { limitForumPost, limitThread, looksLikeSpam } from "./rate-limit";
import { threadSlug } from "./forum";

type PostResult =
  | { ok: true }
  | { ok: false; message: string; retryAfterSeconds?: number };

const MIN_BODY = 10;
const MAX_BODY = 10000;
const MIN_TITLE = 4;
const MAX_TITLE = 140;

async function requireSignedIn() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("unauthorized");
  const userId = Number(session.user.id);
  if (!Number.isFinite(userId)) throw new Error("unauthorized");
  return { userId, role: session.user.role };
}

export async function createThread(
  sectionSlug: string,
  title: string,
  body: string,
  locale: "en" | "mn",
): Promise<
  { ok: true; redirectTo: string } | { ok: false; message: string; retryAfterSeconds?: number }
> {
  let me: Awaited<ReturnType<typeof requireSignedIn>>;
  try {
    me = await requireSignedIn();
  } catch {
    return { ok: false, message: "You must be signed in." };
  }

  const cleanTitle = title.trim();
  const cleanBody = body.trim();
  if (cleanTitle.length < MIN_TITLE)
    return {
      ok: false,
      message: `Title must be at least ${MIN_TITLE} characters.`,
    };
  if (cleanTitle.length > MAX_TITLE)
    return {
      ok: false,
      message: `Title must be under ${MAX_TITLE} characters.`,
    };
  if (cleanBody.length < MIN_BODY)
    return {
      ok: false,
      message: `Body must be at least ${MIN_BODY} characters.`,
    };
  if (cleanBody.length > MAX_BODY)
    return { ok: false, message: `Body must be under ${MAX_BODY} characters.` };
  if (looksLikeSpam(cleanBody) || looksLikeSpam(cleanTitle)) {
    return { ok: false, message: "This looks like spam. Please rephrase." };
  }

  const limit = await limitThread(me.userId);
  if (!limit.ok) {
    return {
      ok: false,
      message: limit.reason,
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  const sectionRows = await db
    .select({ id: forumSections.id })
    .from(forumSections)
    .where(eq(forumSections.slug, sectionSlug))
    .limit(1);
  const section = sectionRows[0];
  if (!section) return { ok: false, message: "Section not found." };

  const now = new Date();
  const [thread] = await db
    .insert(forumThreads)
    .values({
      sectionId: section.id,
      authorId: me.userId,
      title: cleanTitle,
      createdAt: now,
      lastPostAt: now,
    })
    .returning({ id: forumThreads.id, title: forumThreads.title });
  await db.insert(forumPosts).values({
    threadId: thread!.id,
    authorId: me.userId,
    body: cleanBody,
    createdAt: now,
  });

  const slug = threadSlug({ id: thread!.id, title: thread!.title });
  revalidatePath(`/${locale}/forum`);
  revalidatePath(`/${locale}/forum/${sectionSlug}`);
  return {
    ok: true,
    redirectTo: `/${locale}/forum/${sectionSlug}/${slug}`,
  };
}

export async function replyToThread(
  sectionSlug: string,
  threadSlugValue: string,
  body: string,
  locale: "en" | "mn",
): Promise<PostResult> {
  let me: Awaited<ReturnType<typeof requireSignedIn>>;
  try {
    me = await requireSignedIn();
  } catch {
    return { ok: false, message: "You must be signed in." };
  }

  const cleanBody = body.trim();
  if (cleanBody.length < MIN_BODY)
    return {
      ok: false,
      message: `Reply must be at least ${MIN_BODY} characters.`,
    };
  if (cleanBody.length > MAX_BODY)
    return {
      ok: false,
      message: `Reply must be under ${MAX_BODY} characters.`,
    };
  if (looksLikeSpam(cleanBody))
    return { ok: false, message: "This looks like spam. Please rephrase." };

  const limit = await limitForumPost(me.userId);
  if (!limit.ok) {
    return {
      ok: false,
      message: limit.reason,
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  const threadId = Number(threadSlugValue.split("-").pop() ?? "0");
  if (!threadId) return { ok: false, message: "Thread not found." };

  const threadRows = await db
    .select({
      id: forumThreads.id,
      sectionId: forumThreads.sectionId,
      isLocked: forumThreads.isLocked,
    })
    .from(forumThreads)
    .where(eq(forumThreads.id, threadId))
    .limit(1);
  const t = threadRows[0];
  if (!t) return { ok: false, message: "Thread not found." };
  if (t.isLocked) return { ok: false, message: "This thread is locked." };

  const now = new Date();
  await db.insert(forumPosts).values({
    threadId: t.id,
    authorId: me.userId,
    body: cleanBody,
    createdAt: now,
  });
  await db
    .update(forumThreads)
    .set({ lastPostAt: now })
    .where(eq(forumThreads.id, t.id));

  revalidatePath(`/${locale}/forum/${sectionSlug}/${threadSlugValue}`);
  revalidatePath(`/${locale}/forum/${sectionSlug}`);
  return { ok: true };
}
