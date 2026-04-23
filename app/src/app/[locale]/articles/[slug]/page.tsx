import Image from "next/image";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { Meta, Rule, SmallCap } from "@/components/primitives";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchArticleBySlug } from "@/lib/articles";

const CATEGORY_TEXT_CLASS: Record<string, string> = {
  volcanism: "text-cat-volcanism",
  seismology: "text-cat-seismology",
  paleontology: "text-cat-paleontology",
  mineralogy: "text-cat-mineralogy",
  climate: "text-cat-climate",
  tectonics: "text-cat-tectonics",
  hydrology: "text-cat-hydrology",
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
    { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  ).format(article.publishedAt);

  const categoryKey = article.category ?? "";
  const categoryClass = CATEGORY_TEXT_CLASS[categoryKey] ?? "text-ink-muted";

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[820px] flex-1 px-6 py-16">
        <header className="mb-10 text-center">
          <SmallCap className={categoryClass}>
            {categoryKey || (locale === "mn" ? "НИЙТЛЭЛ" : "ARTICLE")}
          </SmallCap>
          <h1 className="mt-6 font-[family-name:var(--font-display)] text-5xl italic font-medium leading-[1.1] tracking-[-0.01em] text-ink">
            {article.title}
          </h1>
          {article.dek ? (
            <p className="mx-auto mt-6 max-w-[640px] font-[family-name:var(--font-display)] text-xl leading-relaxed text-ink-soft">
              {article.dek}
            </p>
          ) : null}
          <div className="mt-6 flex items-center justify-center gap-4">
            <Meta>{dateStr}</Meta>
          </div>
        </header>

        {article.heroImageUrl ? (
          <figure className="mb-12">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-parchment-deep">
              <Image
                src={article.heroImageUrl}
                alt=""
                fill
                sizes="(max-width: 820px) 100vw, 820px"
                className="object-cover"
                priority
                unoptimized
              />
            </div>
          </figure>
        ) : null}

        <Rule className="mb-10" />

        <article
          className="prose-body font-[family-name:var(--font-display)] text-lg leading-[1.75] text-ink"
          dangerouslySetInnerHTML={{ __html: article.body }}
        />

        <Rule className="mt-16" />

        <div className="mt-6 flex items-center justify-between">
          <a
            href={`/${locale}`}
            className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wide text-ink-muted hover:text-brass"
          >
            ← {locale === "mn" ? "Нүүр хуудас" : "Home"}
          </a>
          <Meta>Geology.mn</Meta>
        </div>
      </main>
    </>
  );
}
