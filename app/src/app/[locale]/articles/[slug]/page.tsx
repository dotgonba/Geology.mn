import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { Meta } from "@/components/primitives";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchArticleBySlug } from "@/lib/articles";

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
          <div className="flex items-center gap-3 text-ink-muted">
            {categoryLabel ? (
              <span className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em]">
                {categoryLabel}
              </span>
            ) : null}
            {categoryLabel ? <span className="opacity-40">·</span> : null}
            <Meta>{dateStr}</Meta>
          </div>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl italic font-medium leading-[1.15] tracking-[-0.01em] text-ink">
            {article.title}
          </h1>
          {article.dek ? (
            <p className="mt-5 font-[family-name:var(--font-display)] text-lg leading-relaxed text-ink-soft">
              {article.dek}
            </p>
          ) : null}
        </header>

        <article
          className="prose-body font-[family-name:var(--font-display)] text-[17px] leading-[1.75] text-ink"
          dangerouslySetInnerHTML={{ __html: article.body }}
        />

        <footer className="mt-16 flex items-center justify-between border-t border-[color:var(--rule-soft)] pt-6">
          <a
            href={`/${locale}`}
            className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted transition-colors hover:text-brass"
          >
            ← {locale === "mn" ? "Буцах" : "Back"}
          </a>
          <Meta>Geology.mn</Meta>
        </footer>
      </main>
    </>
  );
}
