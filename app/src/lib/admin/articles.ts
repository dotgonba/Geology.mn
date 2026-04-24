import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  articleTranslations,
  articles,
  type Article,
  type ArticleTranslation,
} from "@/db/schema";

export type AdminArticleRow = {
  translationId: number;
  articleId: number;
  locale: "en" | "mn";
  slug: string;
  title: string;
  status: Article["status"];
  category: Article["category"];
  type: Article["type"];
  publishedAt: Date;
  isFeatured: boolean;
};

export async function fetchAdminArticles(limit = 200): Promise<AdminArticleRow[]> {
  return db
    .select({
      translationId: articleTranslations.id,
      articleId: articles.id,
      locale: articleTranslations.locale,
      slug: articleTranslations.slug,
      title: articleTranslations.title,
      status: articles.status,
      category: articles.category,
      type: articles.type,
      publishedAt: articles.publishedAt,
      isFeatured: articles.isFeatured,
    })
    .from(articles)
    .innerJoin(
      articleTranslations,
      eq(articleTranslations.articleId, articles.id),
    )
    .orderBy(desc(articles.publishedAt))
    .limit(limit);
}

export type AdminArticleEditData = {
  article: Article;
  translation: ArticleTranslation;
  siblingLocales: Array<{ id: number; locale: "en" | "mn"; slug: string }>;
};

export async function fetchAdminArticleById(
  translationId: number,
): Promise<AdminArticleEditData | null> {
  const rows = await db
    .select({ article: articles, translation: articleTranslations })
    .from(articleTranslations)
    .innerJoin(articles, eq(articles.id, articleTranslations.articleId))
    .where(eq(articleTranslations.id, translationId))
    .limit(1);
  if (!rows.length) return null;
  const { article, translation } = rows[0]!;
  const siblings = await db
    .select({
      id: articleTranslations.id,
      locale: articleTranslations.locale,
      slug: articleTranslations.slug,
    })
    .from(articleTranslations)
    .where(
      and(
        eq(articleTranslations.articleId, article.id),
      ),
    );
  return { article, translation, siblingLocales: siblings };
}
