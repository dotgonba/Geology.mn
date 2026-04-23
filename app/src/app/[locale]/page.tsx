import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { ArticleCardView } from "@/components/article-card";
import { Meta, Rule, SmallCap } from "@/components/primitives";
import { fetchLatestArticles } from "@/lib/articles";
import { getDictionary, hasLocale } from "./dictionaries";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const dict = await getDictionary(locale);

  const articles = await fetchLatestArticles(locale, 12);
  const featured = articles[0];
  const rest = articles.slice(1);

  return (
    <>
      <Masthead locale={locale} />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-10 py-10">
        {!featured ? (
          <EmptyState locale={locale} />
        ) : (
          <>
            {/* Featured hero */}
            <section className="mb-14 grid gap-10 md:grid-cols-5">
              <div className="md:col-span-3">
                <ArticleCardView article={featured} locale={locale} />
              </div>
              <aside className="md:col-span-2">
                <SmallCap className="text-ink-muted">
                  {dict.home.section.thisWeek}
                </SmallCap>
                <Rule className="mt-2" />
                <ul className="mt-4 space-y-4">
                  {rest.slice(0, 5).map((a, i) => (
                    <li key={a.id} className="flex gap-3">
                      <Meta className="w-6 shrink-0 text-right tabular-nums">
                        {String(i + 1).padStart(2, "0")}
                      </Meta>
                      <a
                        href={`/${locale}/articles/${a.slug}`}
                        className="flex-1 font-[family-name:var(--font-display)] text-base leading-snug text-ink transition-colors hover:text-brass-deep"
                      >
                        {a.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </aside>
            </section>

            <Rule className="mb-10" />

            {/* Latest grid */}
            <section>
              <div className="mb-8 flex items-end justify-between">
                <h2 className="font-[family-name:var(--font-display)] text-3xl italic font-medium text-ink">
                  {dict.home.section.latest}
                </h2>
                <Meta>{rest.length} articles</Meta>
              </div>
              <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((a) => (
                  <ArticleCardView key={a.id} article={a} locale={locale} />
                ))}
              </div>
            </section>
          </>
        )}

        <Rule className="mt-16" />
        <footer className="mt-8 flex items-center justify-between">
          <Meta>© {new Date().getFullYear()} Geology.mn</Meta>
          <Meta>
            {locale === "mn" ? "ҮЕ ШАТ 1A · 262 НИЙТЛЭЛ" : "PHASE 1A · 262 ARTICLES"}
          </Meta>
        </footer>
      </main>
    </>
  );
}

function EmptyState({ locale }: { locale: "en" | "mn" }) {
  return (
    <section className="mx-auto max-w-2xl py-20 text-center">
      <SmallCap className="text-copper">
        {locale === "mn" ? "Шинэ эхлэл" : "New beginning"}
      </SmallCap>
      <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl italic font-medium text-ink">
        {locale === "mn"
          ? "Энэ хэлний нийтлэлүүд удахгүй нэмэгдэнэ"
          : "Articles in this language are coming soon"}
      </h1>
      <p className="mt-4 font-[family-name:var(--font-display)] text-lg leading-relaxed text-ink-soft">
        {locale === "mn"
          ? "Одоогоор монгол хэл дээр 262 нийтлэл шилжсэн. Англи орчуулгууд хожим нэмэгдэнэ."
          : "262 Mongolian articles have migrated. English translations will be added later — switch to Монгол in the top right to browse them."}
      </p>
    </section>
  );
}
