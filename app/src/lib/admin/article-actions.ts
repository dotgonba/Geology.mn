"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db/client";
import { articleTranslations, articles } from "@/db/schema";
import { slugify, withSuffix } from "../../../scripts/migrate/lib/slug";

type Locale = "en" | "mn";
type Category =
  | "volcanism"
  | "seismology"
  | "paleontology"
  | "mineralogy"
  | "climate"
  | "tectonics"
  | "hydrology";
type ArticleType = "news" | "longform" | "gallery" | "paper" | "field_report";
type Status = "draft" | "published" | "archived";

async function requireEditor() {
  const session = await auth();
  if (!session?.user) throw new Error("unauthorized");
  const role = session.user.role;
  if (role !== "admin" && role !== "editor") throw new Error("forbidden");
  return session.user;
}

/** Generate a slug that doesn't collide with any existing translation
 *  in the same locale. Scans at most N retries. */
async function claimUniqueSlug(
  locale: Locale,
  base: string,
  ignoreTranslationId: number | null = null,
): Promise<string> {
  let slug = base || "untitled";
  for (let i = 1; i <= 100; i++) {
    const existing = await db
      .select({ id: articleTranslations.id })
      .from(articleTranslations)
      .where(
        and(
          eq(articleTranslations.locale, locale),
          eq(articleTranslations.slug, slug),
        ),
      )
      .limit(1);
    if (!existing.length) return slug;
    if (ignoreTranslationId && existing[0]!.id === ignoreTranslationId) return slug;
    i++;
    slug = withSuffix(base || "untitled", i);
  }
  throw new Error("slug retries exhausted");
}

type SubmitInput = {
  translationId?: number; // present → update, absent → create
  articleId?: number; // present when adding translation to an existing article
  type: ArticleType;
  /** One of `Category` or "" — widened to string for FormData compatibility. */
  category: string;
  status: Status;
  locale: Locale;
  title: string;
  dek: string;
  body: string;
  publishedAt: string; // ISO
  isFeatured: boolean;
  heroImageUrl: string;
};

const KNOWN_CATEGORIES: Category[] = [
  "volcanism",
  "seismology",
  "paleontology",
  "mineralogy",
  "climate",
  "tectonics",
  "hydrology",
];
function asCategory(v: string): Category | null {
  return (KNOWN_CATEGORIES as string[]).includes(v) ? (v as Category) : null;
}

export async function saveArticle(input: SubmitInput): Promise<
  | { ok: true; translationId: number }
  | { ok: false; message: string }
> {
  await requireEditor();

  const title = input.title.trim();
  if (!title) return { ok: false, message: "Title is required." };
  if (!input.body.trim()) return { ok: false, message: "Body is required." };

  const publishedAt = new Date(input.publishedAt);
  if (isNaN(publishedAt.getTime()))
    return { ok: false, message: "Invalid publish date." };

  // If editing an existing translation, update in place.
  if (input.translationId) {
    const existing = await db
      .select({
        id: articleTranslations.id,
        articleId: articleTranslations.articleId,
      })
      .from(articleTranslations)
      .where(eq(articleTranslations.id, input.translationId))
      .limit(1);
    if (!existing.length) return { ok: false, message: "Not found." };

    const baseSlug = slugify(title, `article-${existing[0]!.articleId}`);
    const slug = await claimUniqueSlug(
      input.locale,
      baseSlug,
      input.translationId,
    );

    await db
      .update(articles)
      .set({
        type: input.type,
        category: asCategory(input.category),
        status: input.status,
        heroImageUrl: input.heroImageUrl || null,
        publishedAt,
        isFeatured: input.isFeatured,
        updatedAt: new Date(),
      })
      .where(eq(articles.id, existing[0]!.articleId));

    await db
      .update(articleTranslations)
      .set({
        locale: input.locale,
        slug,
        title,
        dek: input.dek.trim() || null,
        body: input.body,
      })
      .where(eq(articleTranslations.id, input.translationId));

    revalidatePath(`/${input.locale}/articles/${slug}`);
    revalidatePath(`/${input.locale}`);
    return { ok: true, translationId: input.translationId };
  }

  // Create — new article (or attach new translation to existing article)
  let articleId = input.articleId ?? 0;
  if (!articleId) {
    const [inserted] = await db
      .insert(articles)
      .values({
        type: input.type,
        category: asCategory(input.category),
        status: input.status,
        heroImageUrl: input.heroImageUrl || null,
        publishedAt,
        isFeatured: input.isFeatured,
      })
      .returning({ id: articles.id });
    articleId = inserted!.id;
  }

  const baseSlug = slugify(title, `article-${articleId}`);
  const slug = await claimUniqueSlug(input.locale, baseSlug);

  const [row] = await db
    .insert(articleTranslations)
    .values({
      articleId,
      locale: input.locale,
      slug,
      title,
      dek: input.dek.trim() || null,
      body: input.body,
    })
    .returning({ id: articleTranslations.id });

  revalidatePath(`/${input.locale}/articles/${slug}`);
  revalidatePath(`/${input.locale}`);
  return { ok: true, translationId: row!.id };
}

// Needed for type narrow cast above
type Article = typeof articles.$inferSelect;

export async function deleteArticle(translationId: number) {
  await requireEditor();
  const rows = await db
    .select({ id: articleTranslations.articleId })
    .from(articleTranslations)
    .where(eq(articleTranslations.id, translationId))
    .limit(1);
  if (!rows.length) return;
  const articleId = rows[0]!.id;
  // Count sibling translations
  const sibs = await db
    .select({ id: articleTranslations.id })
    .from(articleTranslations)
    .where(eq(articleTranslations.articleId, articleId));
  if (sibs.length <= 1) {
    // Delete the whole article (cascade removes translations + tags)
    await db.delete(articles).where(eq(articles.id, articleId));
  } else {
    await db
      .delete(articleTranslations)
      .where(eq(articleTranslations.id, translationId));
  }
  revalidatePath("/admin/articles");
  redirect("/admin/articles");
}
