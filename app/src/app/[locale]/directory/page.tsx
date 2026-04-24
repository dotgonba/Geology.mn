import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { Kicker, Meta } from "@/components/primitives";
import { EditorialFooter } from "@/components/editorial-footer";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchPeople } from "@/lib/people";

export default async function DirectoryPage({
  params,
}: PageProps<"/[locale]/directory">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const people = await fetchPeople();

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[860px] flex-1 px-6 py-16">
        <header className="mb-12">
          <Kicker>{locale === "mn" ? "Жагсаалт" : "Directory"}</Kicker>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl italic font-medium text-ink md:text-5xl">
            {locale === "mn" ? "Геологичдын жагсаалт" : "Geologists directory"}
          </h1>
          <p className="mt-3 font-[family-name:var(--font-display)] text-lg text-ink-soft">
            {people.length}{" "}
            {locale === "mn" ? "хүн бүртгэгдсэн" : "registered"}
          </p>
        </header>

        <ul className="divide-y divide-[color:var(--rule-soft)]">
          {people.map((p) => (
            <li key={p.id} className="py-4">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-[family-name:var(--font-display)] text-lg font-medium text-ink">
                  {p.name}
                  {p.surname ? ` ${p.surname}` : ""}
                </span>
                {p.birthYear ? <Meta>b.{p.birthYear}</Meta> : null}
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-ink-soft">
                {p.university ? <span>{p.university}</span> : null}
                {p.bio ? (
                  <>
                    {p.university ? <span className="opacity-40">·</span> : null}
                    <span className="italic">{p.bio}</span>
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>

      </main>
      <EditorialFooter locale={locale} />
    </>
  );
}
