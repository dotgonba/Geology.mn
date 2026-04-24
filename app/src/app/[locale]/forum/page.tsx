import Link from "next/link";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { Kicker, Meta } from "@/components/primitives";
import { EditorialFooter } from "@/components/editorial-footer";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchForumSections } from "@/lib/forum";

export default async function ForumIndex({
  params,
}: PageProps<"/[locale]/forum">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const sections = await fetchForumSections();

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-6 py-16">
        <header className="mb-12">
          <Kicker>{locale === "mn" ? "Архив" : "Archive"}</Kicker>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl italic font-medium text-ink md:text-5xl">
            {locale === "mn" ? "Форум" : "Forum"}
          </h1>
          <p className="mt-3 font-[family-name:var(--font-display)] text-lg text-ink-soft">
            {locale === "mn"
              ? "2010 оны хуучин хэлэлцүүлгийн архив"
              : "Archive of 2010-era discussions (read-only)"}
          </p>
        </header>

        {sections.length === 0 ? (
          <p className="text-ink-muted">
            {locale === "mn" ? "Хоосон." : "No sections yet."}
          </p>
        ) : (
          <ul className="divide-y divide-[color:var(--rule-soft)]">
            {sections.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/${locale}/forum/${s.slug}`}
                  className="group block py-5"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="font-[family-name:var(--font-display)] text-xl font-medium leading-tight text-ink transition-colors group-hover:text-brass-deep">
                      {s.title}
                    </h2>
                    <Meta>
                      {s.threadCount}{" "}
                      {locale === "mn" ? "сэдэв" : "threads"}
                    </Meta>
                  </div>
                  {s.description ? (
                    <p className="mt-1 line-clamp-2 font-[family-name:var(--font-display)] text-sm text-ink-soft">
                      {s.description}
                    </p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}

      </main>
      <EditorialFooter locale={locale} />
    </>
  );
}
