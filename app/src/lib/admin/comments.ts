import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { articleTranslations, articles, comments, users } from "@/db/schema";

export async function fetchAdminComments(limit = 200) {
  return db
    .select({
      id: comments.id,
      body: comments.body,
      isApproved: comments.isApproved,
      isFlagged: comments.isFlagged,
      createdAt: comments.createdAt,
      authorName: users.name,
      authorNameLegacy: comments.authorNameLegacy,
      articleId: comments.articleId,
      articleTitle: articleTranslations.title,
    })
    .from(comments)
    .leftJoin(users, eq(users.id, comments.authorId))
    .innerJoin(articles, eq(articles.id, comments.articleId))
    .leftJoin(
      articleTranslations,
      eq(articleTranslations.articleId, articles.id),
    )
    .orderBy(desc(comments.createdAt))
    .limit(limit);
}
