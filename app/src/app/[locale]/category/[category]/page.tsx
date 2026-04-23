import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { ArticleCardView } from "@/components/article-card";
import { Meta } from "@/components/primitives";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchArticlesByCategory, isCategory } from "@/lib/articles";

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

export default async function CategoryPage({
  params,
}: PageProps<"/[locale]/category/[category]">) {
  const { locale, category } = await params;
  if (!hasLocale(locale)) notFound();
  if (!isCategory(category)) notFound();

  const articles = await fetchArticlesByCategory(locale, category, 100);
  const label = (locale === "mn" ? CATEGORY_LABEL_MN : CATEGORY_LABEL_EN)[
    category
  ]!;

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-6 py-16">
        <header className="mb-12">
          <span className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-ink-muted">
            {locale === "mn" ? "Ангилал" : "Category"}
          </span>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl italic font-medium text-ink">
            {label}
          </h1>
          <p className="mt-2 font-[family-name:var(--font-display)] text-base text-ink-soft">
            {articles.length}{" "}
            {locale === "mn" ? "нийтлэл" : "articles"}
          </p>
        </header>

        {articles.length === 0 ? (
          <p className="py-8 text-center text-ink-muted">
            {locale === "mn"
              ? "Энэ ангилалд одоогоор нийтлэл байхгүй."
              : "No articles in this category yet."}
          </p>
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

        <footer className="mt-16 border-t border-[color:var(--rule-soft)] pt-6">
          <Meta>Geology.mn</Meta>
        </footer>
      </main>
    </>
  );
}
