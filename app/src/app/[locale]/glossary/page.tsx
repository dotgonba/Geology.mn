import Link from "next/link";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { Kicker, Meta } from "@/components/primitives";
import { EditorialFooter } from "@/components/editorial-footer";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchGlossary } from "@/lib/reference";

/**
 * Glossary index — A–Z list, grouped by first-letter initial for easy scan.
 * Typography-only, no images, three columns on wide screens.
 */
export default async function GlossaryIndex({
  params,
}: PageProps<"/[locale]/glossary">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const items = await fetchGlossary(locale);

  // Group by first letter.
  const groups = new Map<string, typeof items>();
  for (const it of items) {
    const letter = (it.title.match(/\p{L}/u)?.[0] ?? "#").toUpperCase();
    const bucket = groups.get(letter) ?? [];
    bucket.push(it);
    groups.set(letter, bucket);
  }
  const letters = [...groups.keys()].sort((a, b) => a.localeCompare(b, locale));

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[880px] flex-1 px-6 py-16">
        <header className="mb-12">
          <Kicker>{locale === "mn" ? "Лавлах" : "Reference"}</Kicker>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl italic font-medium text-ink md:text-5xl">
            {locale === "mn" ? "Нэр томьёо" : "Glossary"}
          </h1>
          <p className="mt-3 font-[family-name:var(--font-display)] text-lg text-ink-soft">
            {items.length}{" "}
            {locale === "mn" ? "томьёо" : "terms"}
          </p>
        </header>

        {letters.map((letter) => (
          <section key={letter} className="mb-10">
            <div className="mb-4 flex items-baseline gap-4">
              <h2 className="font-[family-name:var(--font-display)] text-2xl italic text-brass-deep">
                {letter}
              </h2>
              <span className="h-px flex-1 bg-[color:var(--rule-soft)]" />
              <Meta>{groups.get(letter)!.length}</Meta>
            </div>
            <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 md:grid-cols-3">
              {groups.get(letter)!.map((it) => (
                <li key={it.id}>
                  <Link
                    href={`/${locale}/glossary/${it.slug}`}
                    className="block font-[family-name:var(--font-display)] text-base text-ink transition-colors hover:text-brass-deep"
                  >
                    {it.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

      </main>
      <EditorialFooter locale={locale} />
    </>
  );
}
