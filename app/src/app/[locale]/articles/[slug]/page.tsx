import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { Masthead } from "@/components/masthead";
import { DoubleRule, Kicker, Meta } from "@/components/primitives";
import { EditorialFooter } from "@/components/editorial-footer";
import { CommentForm } from "@/components/comment-form";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchArticleBySlug } from "@/lib/articles";
import { fetchApprovedComments } from "@/lib/comments-public";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/articles/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(locale)) return {};
  const article = await fetchArticleBySlug(locale, slug);
  if (!article) return {};
  const desc =
    article.dek ??
    article.body
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200);
  return {
    title: article.title,
    description: desc,
    openGraph: {
      title: article.title,
      description: desc,
      type: "article",
      locale,
      publishedTime: article.publishedAt.toISOString(),
    },
  };
}

const CATEGORY_LABEL_EN: Record<string, string> = {
  volcanism: "Volcanism",
  seismology: "Seismology",
  paleontology: "Paleontology",
  mineralogy: "Mineralogy",
  climate: "Climate",
  tectonics: "Tectonics",
  hydrology: "Hydrology",
};

const CATEGORY_LABEL_MN: Record<string, string> = {
  volcanism: "Галт уул",
  seismology: "Газар хөдлөл",
  paleontology: "Эртний амьтан судлал",
  mineralogy: "Эрдэс судлал",
  climate: "Уур амьсгал",
  tectonics: "Тектоник",
  hydrology: "Усзүй",
};

export default async function ArticlePage({
  params,
}: PageProps<"/[locale]/articles/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(locale)) notFound();

  const article = await fetchArticleBySlug(locale, slug);
  if (!article) notFound();

  const [session, articleComments] = await Promise.all([
    auth(),
    fetchApprovedComments(article.id),
  ]);
  const signedIn = Boolean(session?.user);

  const dateStr = new Intl.DateTimeFormat(
    locale === "mn" ? "mn-MN" : "en-GB",
    { day: "numeric", month: "long", year: "numeric" },
  ).format(article.publishedAt);

  const categoryKey = article.category ?? "";
  const categoryLabel = categoryKey
    ? (locale === "mn"
        ? CATEGORY_LABEL_MN[categoryKey]
        : CATEGORY_LABEL_EN[categoryKey]) ?? null
    : null;

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[720px] flex-1 px-6 py-16">
        <header className="mb-10">
          {categoryLabel ? <Kicker>{categoryLabel}</Kicker> : null}
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-medium leading-[1.05] tracking-[-0.015em] text-ink text-balance md:text-5xl">
            {article.title}
          </h1>
          {article.dek ? (
            <p className="mt-5 font-[family-name:var(--font-display)] text-lg italic leading-relaxed text-ink-soft md:text-xl">
              {article.dek}
            </p>
          ) : null}
          <DoubleRule className="mt-8" />
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-muted">
            <Meta>{dateStr}</Meta>
          </div>
        </header>

        <article
          className="prose-body font-[family-name:var(--font-display)] text-[17px] leading-[1.75] text-ink"
          dangerouslySetInnerHTML={{ __html: article.body }}
        />

        <section className="mt-16 border-t border-[color:var(--rule-soft)] pt-8">
          <h2 className="mb-6 font-[family-name:var(--font-display)] text-2xl italic font-medium text-ink">
            {locale === "mn" ? "Сэтгэгдэл" : "Comments"}
            {articleComments.length > 0 ? (
              <span className="ml-2 font-[family-name:var(--font-mono)] text-xs uppercase tracking-widest text-ink-muted">
                {articleComments.length}
              </span>
            ) : null}
          </h2>

          {articleComments.length === 0 ? (
            <p className="mb-6 text-ink-muted">
              {locale === "mn"
                ? "Эхний сэтгэгдлийг та үлдээгээрэй."
                : "Be the first to comment."}
            </p>
          ) : (
            <ul className="mb-10 space-y-6">
              {articleComments.map((c) => (
                <li
                  key={c.id}
                  className="border-l-2 border-[color:var(--rule-soft)] pl-4"
                >
                  <header className="flex items-baseline gap-3">
                    <span className="font-[family-name:var(--font-ui)] text-sm font-semibold text-ink">
                      {c.authorName ?? (locale === "mn" ? "Уншигч" : "Reader")}
                    </span>
                    <Meta>
                      {new Intl.DateTimeFormat(
                        locale === "mn" ? "mn-MN" : "en-GB",
                        { day: "numeric", month: "short", year: "numeric" },
                      ).format(c.createdAt)}
                    </Meta>
                  </header>
                  <p className="mt-2 whitespace-pre-wrap font-[family-name:var(--font-display)] text-base leading-relaxed text-ink-soft">
                    {c.body}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <CommentForm
            locale={locale}
            articleId={article.id}
            articleSlug={article.slug}
            signedIn={signedIn}
          />
        </section>

        <nav className="mt-16 flex items-center justify-between border-t border-[color:var(--rule-soft)] pt-6">
          <a
            href={`/${locale}`}
            className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted transition-colors hover:text-brass-deep"
          >
            ← {locale === "mn" ? "Буцах" : "Back"}
          </a>
          <Meta>Geology.mn</Meta>
        </nav>
      </main>
      <EditorialFooter locale={locale} />
    </>
  );
}
