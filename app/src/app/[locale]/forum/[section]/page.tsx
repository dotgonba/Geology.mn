import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { Masthead } from "@/components/masthead";
import { Meta } from "@/components/primitives";
import { NewThreadForm } from "@/components/new-thread-form";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchThreadsInSection } from "@/lib/forum";

export default async function ForumSectionPage({
  params,
}: PageProps<"/[locale]/forum/[section]">) {
  const { locale, section: sectionSlug } = await params;
  if (!hasLocale(locale)) notFound();

  const [data, session] = await Promise.all([
    fetchThreadsInSection(sectionSlug),
    auth(),
  ]);
  if (!data) notFound();
  const { section, threads } = data;
  const signedIn = Boolean(session?.user);

  const fmt = new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <>
      <Masthead locale={locale} />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-6 py-16">
        <header className="mb-10">
          <a
            href={`/${locale}/forum`}
            className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted transition-colors hover:text-brass"
          >
            ← {locale === "mn" ? "Бүх бүлэг" : "All sections"}
          </a>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl italic font-medium text-ink">
            {section.title}
          </h1>
          {section.description ? (
            <p className="mt-2 font-[family-name:var(--font-display)] text-base text-ink-soft">
              {section.description}
            </p>
          ) : null}
        </header>

        <div className="mb-8">
          <NewThreadForm
            locale={locale}
            sectionSlug={section.slug}
            signedIn={signedIn}
          />
        </div>

        <ul className="divide-y divide-[color:var(--rule-soft)]">
          {threads.map((t) => (
            <li key={t.id}>
              <Link
                href={`/${locale}/forum/${section.slug}/${t.slug}`}
                className="group block py-4"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-medium leading-tight text-ink transition-colors group-hover:text-brass-deep">
                    {t.title}
                  </h2>
                  <Meta className="shrink-0">
                    {t.postCount} ·{" "}
                    {fmt.format(new Date(t.lastPostAt))}
                  </Meta>
                </div>
                {t.authorName ? (
                  <p className="mt-1 text-sm text-ink-muted">{t.authorName}</p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>

        <footer className="mt-16 border-t border-[color:var(--rule-soft)] pt-6">
          <Meta>Geology.mn</Meta>
        </footer>
      </main>
    </>
  );
}
