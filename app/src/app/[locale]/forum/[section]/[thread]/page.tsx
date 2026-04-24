import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { Masthead } from "@/components/masthead";
import { Meta } from "@/components/primitives";
import { ReplyForm } from "@/components/reply-form";
import { hasLocale } from "@/app/[locale]/dictionaries";
import { fetchThreadWithPosts } from "@/lib/forum";

export default async function ForumThreadPage({
  params,
}: PageProps<"/[locale]/forum/[section]/[thread]">) {
  const { locale, section: sectionSlug, thread: threadSlug } = await params;
  if (!hasLocale(locale)) notFound();

  const [data, session] = await Promise.all([
    fetchThreadWithPosts(sectionSlug, threadSlug),
    auth(),
  ]);
  if (!data) notFound();
  const { section, thread, posts } = data;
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
            href={`/${locale}/forum/${section.slug}`}
            className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted transition-colors hover:text-brass"
          >
            ← {section.title}
          </a>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl italic font-medium leading-tight text-ink">
            {thread.title}
          </h1>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-xs uppercase tracking-wide text-ink-muted">
            {posts.length} {locale === "mn" ? "бичлэг" : "posts"}
          </p>
        </header>

        <ol className="space-y-10">
          {posts.map((p, i) => (
            <li
              key={p.id}
              className={i === 0 ? "" : "border-t border-[color:var(--rule-soft)] pt-10"}
            >
              <header className="mb-3 flex items-baseline gap-3">
                <span className="font-[family-name:var(--font-ui)] text-sm font-semibold text-ink">
                  {p.authorName ?? (locale === "mn" ? "Гишүүн" : "Member")}
                </span>
                <Meta>{fmt.format(new Date(p.createdAt))}</Meta>
              </header>
              <div
                className="prose-body font-[family-name:var(--font-display)] text-base leading-[1.7] text-ink"
                dangerouslySetInnerHTML={{ __html: p.body }}
              />
            </li>
          ))}
        </ol>

        <ReplyForm
          locale={locale}
          sectionSlug={section.slug}
          threadSlug={threadSlug}
          signedIn={signedIn}
        />

        <footer className="mt-16 border-t border-[color:var(--rule-soft)] pt-6">
          <Meta>Geology.mn</Meta>
        </footer>
      </main>
    </>
  );
}
