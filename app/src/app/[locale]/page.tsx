import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { SmallCap, Meta, Rule } from "@/components/primitives";
import { getDictionary, hasLocale } from "./dictionaries";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const dict = await getDictionary(locale);

  return (
    <>
      <Masthead locale={locale} />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-10 py-12">
        <section className="mb-16 max-w-3xl">
          <SmallCap className="text-copper">{dict.home.kicker}</SmallCap>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-5xl font-medium italic leading-[1.05] tracking-[-0.01em] text-ink">
            {dict.home.welcome}
          </h1>
          <p className="mt-5 font-[family-name:var(--font-display)] text-xl leading-relaxed text-ink-soft">
            {dict.home.dek}
          </p>
          <div className="mt-6 flex gap-4">
            <Meta>{locale.toUpperCase()}</Meta>
            <Meta>·</Meta>
            <Meta>PHASE 0 · SCAFFOLD</Meta>
          </div>
        </section>

        <Rule className="mb-12" />

        <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
          <PlaceholderColumn
            label={dict.home.section.featured}
            body={dict.home.placeholder.featured}
            accent="cat-paleontology"
          />
          <PlaceholderColumn
            label={dict.home.section.thisWeek}
            body={dict.home.placeholder.top10}
            accent="cat-volcanism"
          />
          <PlaceholderColumn
            label={dict.home.section.latest}
            body={dict.home.placeholder.latest}
            accent="cat-tectonics"
          />
        </div>

        <Rule className="mt-16" />

        <footer className="mt-8 flex items-center justify-between">
          <Meta>© {new Date().getFullYear()} Geology.mn</Meta>
          <Meta>
            {locale === "mn"
              ? "ҮНДСЭН СУУРЬ · ҮЕ ШАТ 0"
              : "FOUNDATION · PHASE 0"}
          </Meta>
        </footer>
      </main>
    </>
  );
}

function PlaceholderColumn({
  label,
  body,
  accent,
}: {
  label: string;
  body: string;
  accent: "cat-paleontology" | "cat-volcanism" | "cat-tectonics";
}) {
  const accentMap = {
    "cat-paleontology": "text-cat-paleontology",
    "cat-volcanism": "text-cat-volcanism",
    "cat-tectonics": "text-cat-tectonics",
  } as const;
  return (
    <article>
      <SmallCap className={accentMap[accent]}>{label}</SmallCap>
      <div className="mt-3 h-px bg-ink" />
      <p className="mt-4 font-[family-name:var(--font-display)] text-lg leading-relaxed text-ink-soft">
        {body}
      </p>
    </article>
  );
}
