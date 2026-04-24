import Link from "next/link";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { Kicker, Meta } from "@/components/primitives";
import { EditorialFooter } from "@/components/editorial-footer";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchMinerals } from "@/lib/reference";

const SUBTYPE_LABEL_EN = {
  mineral: "Minerals",
  rock: "Rocks",
  study: "Studies",
} as const;

const SUBTYPE_LABEL_MN = {
  mineral: "Эрдэс",
  rock: "Чулуулаг",
  study: "Судалгаа",
} as const;

export default async function MineralsIndex({
  params,
}: PageProps<"/[locale]/minerals">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const items = await fetchMinerals(locale);
  const bySubtype: Record<"mineral" | "rock" | "study", typeof items> = {
    mineral: [],
    rock: [],
    study: [],
  };
  for (const it of items) bySubtype[it.subtype].push(it);

  const labels = locale === "mn" ? SUBTYPE_LABEL_MN : SUBTYPE_LABEL_EN;

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[880px] flex-1 px-6 py-16">
        <header className="mb-12">
          <Kicker>{locale === "mn" ? "Лавлах" : "Reference"}</Kicker>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl italic font-medium text-ink md:text-5xl">
            {locale === "mn" ? "Эрдэс ба чулуулаг" : "Minerals & rocks"}
          </h1>
          <p className="mt-3 font-[family-name:var(--font-display)] text-lg text-ink-soft">
            {items.length}{" "}
            {locale === "mn" ? "бичлэг · цагаан толгойн дарааллаар" : "entries, A–Z"}
          </p>
        </header>

        {(["mineral", "rock", "study"] as const).map((subtype) => {
          const list = bySubtype[subtype];
          if (!list.length) return null;
          return (
            <section key={subtype} className="mb-14">
              <div className="mb-6 flex items-baseline justify-between border-b border-[color:var(--rule-soft)] pb-2">
                <h2 className="font-[family-name:var(--font-display)] text-xl italic font-medium text-ink">
                  {labels[subtype]}
                </h2>
                <Meta>{list.length}</Meta>
              </div>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 md:grid-cols-3">
                {list.map((it) => (
                  <li key={it.id}>
                    <Link
                      href={`/${locale}/minerals/${it.slug}`}
                      className="block font-[family-name:var(--font-display)] text-base text-ink transition-colors hover:text-brass-deep"
                    >
                      {it.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

      </main>
      <EditorialFooter locale={locale} />
    </>
  );
}
