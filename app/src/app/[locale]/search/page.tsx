import Link from "next/link";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { Meta } from "@/components/primitives";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { search } from "@/lib/search";

function labelFor(kind: "article" | "mineral" | "glossary", locale: "en" | "mn") {
  const en = { article: "Article", mineral: "Mineral", glossary: "Glossary" };
  const mn = { article: "Нийтлэл", mineral: "Эрдэс", glossary: "Нэр томьёо" };
  return (locale === "mn" ? mn : en)[kind];
}

function hrefFor(
  r: { kind: "article" | "mineral" | "glossary"; slug: string },
  locale: "en" | "mn",
) {
  const seg =
    r.kind === "article"
      ? "articles"
      : r.kind === "mineral"
        ? "minerals"
        : "glossary";
  return `/${locale}/${seg}/${r.slug}`;
}

export default async function SearchPage({
  params,
  searchParams,
}: PageProps<"/[locale]/search">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim();
  const results = q.length >= 2 ? await search(locale, q, 40) : [];

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-6 py-16">
        <header className="mb-10">
          <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium text-ink">
            {locale === "mn" ? "Хайлт" : "Search"}
          </h1>
          <form method="get" action={`/${locale}/search`} className="mt-6">
            <input
              type="search"
              name="q"
              defaultValue={q}
              autoFocus
              placeholder={
                locale === "mn" ? "Хайх үг бичнэ үү…" : "Type to search…"
              }
              className="w-full border-b border-ink bg-transparent pb-2 font-[family-name:var(--font-display)] text-2xl italic text-ink outline-none placeholder:text-ink-faint focus:border-brass"
            />
          </form>
        </header>

        {q && q.length < 2 ? (
          <p className="text-ink-muted">
            {locale === "mn"
              ? "2+ тэмдэгт оруулна уу"
              : "Type at least 2 characters"}
          </p>
        ) : q && results.length === 0 ? (
          <p className="text-ink-muted">
            {locale === "mn"
              ? `"${q}" гэсэн илэрц олдсонгүй.`
              : `No results for "${q}".`}
          </p>
        ) : q ? (
          <>
            <p className="mb-6 text-sm text-ink-muted">
              {results.length}{" "}
              {locale === "mn" ? "илэрц" : "results"}
            </p>
            <ul className="divide-y divide-[color:var(--rule-soft)]">
              {results.map((r) => (
                <li key={`${r.kind}-${r.slug}`}>
                  <Link
                    href={hrefFor(r, locale)}
                    className="group block py-4"
                  >
                    <div className="flex items-baseline gap-3">
                      <Meta>{labelFor(r.kind, locale)}</Meta>
                    </div>
                    <h2 className="mt-1 font-[family-name:var(--font-display)] text-lg font-medium text-ink transition-colors group-hover:text-brass-deep">
                      {r.title}
                    </h2>
                    {r.snippet ? (
                      <p className="mt-1 line-clamp-2 text-sm text-ink-soft">
                        {r.snippet}
                      </p>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-ink-muted">
            {locale === "mn"
              ? "Нийтлэл, эрдэс, нэр томьёог нэрээр хайна."
              : "Search across articles, minerals, and glossary by title."}
          </p>
        )}

        <footer className="mt-16 border-t border-[color:var(--rule-soft)] pt-6">
          <Meta>Geology.mn</Meta>
        </footer>
      </main>
    </>
  );
}
