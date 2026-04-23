import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { Meta } from "@/components/primitives";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchGlossaryBySlug } from "@/lib/reference";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/glossary/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(locale)) return {};
  const term = await fetchGlossaryBySlug(locale, slug);
  if (!term) return {};
  const desc = term.body
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
  return {
    title: term.title,
    description: desc,
    openGraph: { title: term.title, description: desc, locale },
  };
}

export default async function GlossaryTermPage({
  params,
}: PageProps<"/[locale]/glossary/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(locale)) notFound();

  const term = await fetchGlossaryBySlug(locale, slug);
  if (!term) notFound();

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[640px] flex-1 px-6 py-16">
        <header className="mb-8">
          <span className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-ink-muted">
            {locale === "mn" ? "Нэр томьёо" : "Glossary"}
          </span>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl italic font-medium leading-[1.15] text-ink">
            {term.title}
          </h1>
        </header>
        <article
          className="prose-body font-[family-name:var(--font-display)] text-[17px] leading-[1.75] text-ink"
          dangerouslySetInnerHTML={{ __html: term.body }}
        />
        <footer className="mt-16 flex items-center justify-between border-t border-[color:var(--rule-soft)] pt-6">
          <a
            href={`/${locale}/glossary`}
            className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted transition-colors hover:text-brass"
          >
            ← {locale === "mn" ? "Бүх нэр томьёо" : "All terms"}
          </a>
          <Meta>Geology.mn</Meta>
        </footer>
      </main>
    </>
  );
}
