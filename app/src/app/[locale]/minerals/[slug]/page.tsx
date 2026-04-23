import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { Meta } from "@/components/primitives";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchMineralBySlug } from "@/lib/reference";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/minerals/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(locale)) return {};
  const item = await fetchMineralBySlug(locale, slug);
  if (!item) return {};
  const desc = item.body
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
  return {
    title: item.title,
    description: desc,
    openGraph: { title: item.title, description: desc, locale },
  };
}

const SUBTYPE_LABEL_EN = {
  mineral: "Mineral",
  rock: "Rock",
  study: "Mineral study",
};
const SUBTYPE_LABEL_MN = {
  mineral: "Эрдэс",
  rock: "Чулуулаг",
  study: "Эрдэс судлал",
};

export default async function MineralPage({
  params,
}: PageProps<"/[locale]/minerals/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(locale)) notFound();

  const item = await fetchMineralBySlug(locale, slug);
  if (!item) notFound();

  const labels = locale === "mn" ? SUBTYPE_LABEL_MN : SUBTYPE_LABEL_EN;

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[720px] flex-1 px-6 py-16">
        <header className="mb-10">
          <span className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-ink-muted">
            {labels[item.subtype]}
          </span>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl italic font-medium leading-[1.15] text-ink">
            {item.title}
          </h1>
        </header>
        <article
          className="prose-body font-[family-name:var(--font-display)] text-[17px] leading-[1.75] text-ink"
          dangerouslySetInnerHTML={{ __html: item.body }}
        />
        <footer className="mt-16 flex items-center justify-between border-t border-[color:var(--rule-soft)] pt-6">
          <a
            href={`/${locale}/minerals`}
            className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted transition-colors hover:text-brass"
          >
            ← {locale === "mn" ? "Бүх эрдэс" : "All minerals"}
          </a>
          <Meta>Geology.mn</Meta>
        </footer>
      </main>
    </>
  );
}
