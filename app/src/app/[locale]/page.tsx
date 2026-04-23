import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { ArticleCardView } from "@/components/article-card";
import { Meta } from "@/components/primitives";
import { fetchLatestArticles } from "@/lib/articles";
import { hasLocale } from "./dictionaries";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const articles = await fetchLatestArticles(locale, 24);

  return (
    <>
      <Masthead locale={locale} />

      <main className="mx-auto w-full max-w-[760px] flex-1 px-6 py-16">
        {articles.length === 0 ? (
          <EmptyState locale={locale} />
        ) : (
          <div className="space-y-12">
            {articles.map((a, i) => (
              <div key={a.id}>
                <ArticleCardView article={a} locale={locale} />
                {i < articles.length - 1 ? (
                  <div
                    className="mt-12 h-px bg-[color:var(--rule-soft)]"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
            ))}
          </div>
        )}

        <footer className="mt-24 flex items-center justify-between border-t border-[color:var(--rule-soft)] pt-6">
          <Meta>© {new Date().getFullYear()} Geology.mn</Meta>
          <Meta>
            {locale === "mn" ? "Монгол хэл дээрх сэтгүүл" : "Editorial journal"}
          </Meta>
        </footer>
      </main>
    </>
  );
}

function EmptyState({ locale }: { locale: "en" | "mn" }) {
  return (
    <section className="py-20 text-center">
      <h1 className="font-[family-name:var(--font-display)] text-3xl italic font-medium leading-tight text-ink">
        {locale === "mn"
          ? "Энэ хэлний нийтлэлүүд удахгүй нэмэгдэнэ"
          : "Articles in this language are coming soon"}
      </h1>
      <p className="mt-4 font-[family-name:var(--font-display)] text-base leading-relaxed text-ink-soft">
        {locale === "mn"
          ? "Одоогоор монгол хэл дээр нийтлэлүүд байна."
          : "Switch to Монгол in the top right to browse the archive."}
      </p>
    </section>
  );
}
