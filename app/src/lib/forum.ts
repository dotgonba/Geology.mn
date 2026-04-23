import "server-only";
import { asc, count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { forumPosts, forumSections, forumThreads, users } from "@/db/schema";

export type ForumSectionRow = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  threadCount: number;
};

export async function fetchForumSections(): Promise<ForumSectionRow[]> {
  const rows = await db
    .select({
      id: forumSections.id,
      slug: forumSections.slug,
      title: forumSections.title,
      description: forumSections.description,
      threadCount: count(forumThreads.id),
    })
    .from(forumSections)
    .leftJoin(forumThreads, eq(forumThreads.sectionId, forumSections.id))
    .groupBy(forumSections.id)
    .orderBy(asc(forumSections.position), asc(forumSections.title));
  return rows.filter((r) => r.threadCount > 0);
}

export type ForumThreadRow = {
  id: number;
  slug: string;
  title: string;
  createdAt: Date;
  lastPostAt: Date;
  postCount: number;
  authorName: string | null;
};

/** Threads are addressed by a slug we synthesize from title+legacy-id. */
export function threadSlug(thread: { id: number; title: string }): string {
  const base = thread.title
    .toLowerCase()
    .replace(/[^a-z0-9а-яөү\s-]/gi, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${base || "thread"}-${thread.id}`;
}

export async function fetchThreadsInSection(sectionSlug: string) {
  const section = await db
    .select()
    .from(forumSections)
    .where(eq(forumSections.slug, sectionSlug))
    .limit(1);
  if (!section.length) return null;

  const rows = await db
    .select({
      id: forumThreads.id,
      title: forumThreads.title,
      createdAt: forumThreads.createdAt,
      lastPostAt: forumThreads.lastPostAt,
      authorName: users.name,
      postCount: sql<number>`(select count(*)::int from ${forumPosts} where ${forumPosts.threadId} = ${forumThreads.id})`,
    })
    .from(forumThreads)
    .leftJoin(users, eq(users.id, forumThreads.authorId))
    .where(eq(forumThreads.sectionId, section[0]!.id))
    .orderBy(desc(forumThreads.lastPostAt));

  return {
    section: section[0]!,
    threads: rows.map((r) => ({
      ...r,
      slug: threadSlug({ id: r.id, title: r.title }),
    })),
  };
}

export type ForumPostRow = {
  id: number;
  body: string;
  createdAt: Date;
  authorName: string | null;
};

export async function fetchThreadWithPosts(
  sectionSlug: string,
  threadSlugValue: string,
) {
  const threadId = Number(threadSlugValue.split("-").pop() ?? "0");
  if (!threadId) return null;

  const threadRows = await db
    .select({
      thread: forumThreads,
      section: forumSections,
    })
    .from(forumThreads)
    .innerJoin(forumSections, eq(forumSections.id, forumThreads.sectionId))
    .where(eq(forumThreads.id, threadId))
    .limit(1);

  if (!threadRows.length) return null;
  const { thread, section } = threadRows[0]!;
  if (section.slug !== sectionSlug) return null;

  const posts = await db
    .select({
      id: forumPosts.id,
      body: forumPosts.body,
      createdAt: forumPosts.createdAt,
      authorName: users.name,
    })
    .from(forumPosts)
    .leftJoin(users, eq(users.id, forumPosts.authorId))
    .where(eq(forumPosts.threadId, thread.id))
    .orderBy(asc(forumPosts.createdAt));

  return { thread, section, posts };
}
