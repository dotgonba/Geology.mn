import { notFound } from "next/navigation";
import Link from "next/link";
import { fetchAdminArticleById } from "@/lib/admin/articles";
import { ArticleForm } from "../../article-form";
import { DeleteButton } from "./delete-button";

export default async function EditArticlePage({
  params,
}: PageProps<"/admin/articles/[id]/edit">) {
  const { id } = await params;
  const translationId = Number(id);
  if (!Number.isFinite(translationId)) notFound();

  const data = await fetchAdminArticleById(translationId);
  if (!data) notFound();
  const { article, translation, siblingLocales } = data;

  const publishedAt = article.publishedAt;
  const iso = new Date(
    publishedAt.getTime() - publishedAt.getTimezoneOffset() * 60_000,
  )
    .toISOString()
    .slice(0, 16);

  const otherLocales = siblingLocales.filter((s) => s.id !== translation.id);

  return (
    <>
      <header className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium">
            Edit article
          </h1>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[color:var(--admin-muted)]">
            article #{article.id} · translation #{translation.id}
          </p>
        </div>
        <DeleteButton translationId={translation.id} />
      </header>

      {otherLocales.length ? (
        <div className="mb-6 border border-[color:var(--admin-rule)] bg-[color:var(--admin-raised)] px-4 py-3">
          <span className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
            Other translations:
          </span>
          {otherLocales.map((s) => (
            <Link
              key={s.id}
              href={`/admin/articles/${s.id}/edit`}
              className="ml-3 font-[family-name:var(--font-ui)] text-sm text-[color:var(--admin-accent)] underline-offset-4 hover:underline"
            >
              {s.locale.toUpperCase()}
            </Link>
          ))}
        </div>
      ) : null}

      <ArticleForm
        initial={{
          translationId: translation.id,
          articleId: article.id,
          type: article.type,
          category: article.category ?? "",
          status: article.status,
          locale: translation.locale,
          title: translation.title,
          dek: translation.dek ?? "",
          body: translation.body,
          publishedAtIso: iso,
          isFeatured: article.isFeatured,
          heroImageUrl: article.heroImageUrl ?? "",
        }}
      />
    </>
  );
}
