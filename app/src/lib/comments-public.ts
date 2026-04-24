import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { comments, users } from "@/db/schema";

export type PublicComment = {
  id: number;
  body: string;
  createdAt: Date;
  authorName: string | null;
};

/** Approved comments for an article, oldest first (chronological thread). */
export async function fetchApprovedComments(
  articleId: number,
): Promise<PublicComment[]> {
  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
      authorName: users.name,
    })
    .from(comments)
    .leftJoin(users, eq(users.id, comments.authorId))
    .where(and(eq(comments.articleId, articleId), eq(comments.isApproved, true)))
    .orderBy(asc(comments.createdAt));
  return rows;
}
