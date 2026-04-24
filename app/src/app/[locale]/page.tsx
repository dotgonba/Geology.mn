import Link from "next/link";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { EditorialFooter } from "@/components/editorial-footer";
import { HeroPlaceholder } from "@/components/hero-placeholder";
import {
  FigCaption,
  Kicker,
  Meta,
  SmallCap,
} from "@/components/primitives";
import { fetchLatestArticles, type ArticleCard } from "@/lib/articles";
import { fetchCurrentTop10 } from "@/lib/admin/top10";
import { hasLocale, type Locale } from "./dictionaries";

const CATEGORY_LABEL_EN: Record<string, string> = {
  volcanism: "Volcanism",
  seismology: "Seismology",
  paleontology: "Paleontology",
  mineralogy: "Mineralogy",
  climate: "Climate",
  tectonics: "Tectonics",
  hydrology: "Hydrology",
};

const CATEGORY_LABEL_MN: Record<string, string> = {
  volcanism: "Галт уул",
  seismology: "Газар хөдлөл",
  paleontology: "Эртний амьтан судлал",
  mineralogy: "Эрдэс судлал",
  climate: "Уур амьсгал",
  tectonics: "Тектоник",
  hydrology: "Усзүй",
};

const CATEGORY_COLOR: Record<string, string> = {
  volcanism: "var(--color-cat-volcanism)",
  seismology: "var(--color-cat-seismology)",
  paleontology: "var(--color-cat-paleontology)",
  mineralogy: "var(--color-cat-mineralogy)",
  climate: "var(--color-cat-climate)",
  tectonics: "var(--color-cat-tectonics)",
  hydrology: "var(--color-cat-hydrology)",
};

function categoryLabel(key: string | null | undefined, locale: Locale) {
  if (!key) return null;
  return (locale === "mn" ? CATEGORY_LABEL_MN : CATEGORY_LABEL_EN)[key] ?? key;
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const [articles, top10] = await Promise.all([
    fetchLatestArticles(locale, 24),
    fetchCurrentTop10(10),
  ]);

  const [lead, ...rest] = articles;
  const sidebar = rest.slice(0, 4);
  const grid = rest.slice(4, 10);

  return (
    <>
      <Masthead locale={locale} />

      <main className="flex-1">
        {lead ? (
          <Hero lead={lead} sidebar={sidebar} locale={locale} />
        ) : (
          <EmptyState locale={locale} />
        )}

        {top10.length > 0 ? <Top10Block items={top10} locale={locale} /> : null}

        {grid.length > 0 ? (
          <ResearchGrid items={grid} locale={locale} />
        ) : null}
      </main>

      <EditorialFooter locale={locale} />
    </>
  );
}

function Hero({
  lead,
  sidebar,
  locale,
}: {
  lead: ArticleCard;
  sidebar: ArticleCard[];
  locale: Locale;
}) {
  const t = locale === "mn";
  const leadCat = categoryLabel(lead.category, locale);
  const leadDate = new Intl.DateTimeFormat(
    locale === "mn" ? "mn-MN" : "en-GB",
    { day: "numeric", month: "short", year: "numeric" },
  ).format(lead.publishedAt);

  return (
    <section className="mx-auto grid max-w-[1100px] grid-cols-1 gap-12 px-6 py-10 lg:grid-cols-[1.8fr_1fr] lg:gap-14">
      <article>
        {leadCat ? (
          <Kicker>
            {t ? "Хээрийн тайлан" : "Field report"} · {leadCat}
          </Kicker>
        ) : (
          <Kicker>{t ? "Хээрийн тайлан" : "Field report"}</Kicker>
        )}
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-medium leading-[0.98] tracking-[-0.02em] text-ink text-balance md:text-5xl lg:text-[3.75rem]">
          <Link
            href={`/${locale}/articles/${lead.slug}`}
            className="transition-colors hover:text-brass-deep"
            prefetch={false}
          >
            {lead.title}
          </Link>
        </h1>
        {lead.dek ? (
          <p className="mt-5 max-w-[640px] font-[family-name:var(--font-display)] text-lg italic leading-relaxed text-ink-soft md:text-xl">
            {lead.dek}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Meta>{leadDate}</Meta>
        </div>

        <div className="mt-6">
          {lead.heroImageUrl ? (
            <div className="aspect-[16/9] w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lead.heroImageUrl}
                alt=""
                className="size-full object-cover"
              />
            </div>
          ) : (
            <HeroPlaceholder
              tone="earth"
              label={lead.category ?? (t ? "хээр" : "field")}
            />
          )}
          <FigCaption className="mt-2">
            {t
              ? `Зураг 1 · ${lead.title}`
              : `Fig. 1 · ${lead.title}`}
          </FigCaption>
        </div>
      </article>

      <aside className="lg:border-l lg:border-[color:var(--rule-soft)] lg:pl-10">
        <SmallCap className="text-ink-muted">
          {t ? "Шинэ мэдээ" : "Latest"}
        </SmallCap>
        <ul className="mt-4">
          {sidebar.map((item, i) => {
            const cat = item.category ?? "";
            const color = CATEGORY_COLOR[cat] ?? "var(--color-ink-faint)";
            const label = categoryLabel(cat, locale);
            const date = new Intl.DateTimeFormat(
              locale === "mn" ? "mn-MN" : "en-GB",
              { day: "numeric", month: "short" },
            ).format(item.publishedAt);
            return (
              <li
                key={item.id}
                className={`py-4 ${
                  i === 0 ? "" : "border-t border-[color:var(--rule-soft)]"
                }`}
              >
                <Link
                  href={`/${locale}/articles/${item.slug}`}
                  prefetch={false}
                  className="group block"
                >
                  {label ? (
                    <div className="mb-1.5 flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-block size-1.5 rounded-full"
                        style={{ background: color }}
                      />
                      <SmallCap style={{ color }}>{label}</SmallCap>
                    </div>
                  ) : null}
                  <h3 className="font-[family-name:var(--font-display)] text-[17px] font-medium leading-snug text-ink text-pretty transition-colors group-hover:text-brass-deep">
                    {item.title}
                  </h3>
                  <Meta className="mt-1.5 block">{date}</Meta>
                </Link>
              </li>
            );
          })}
        </ul>
      </aside>
    </section>
  );
}

function Top10Block({
  items,
  locale,
}: {
  items: Awaited<ReturnType<typeof fetchCurrentTop10>>;
  locale: Locale;
}) {
  const t = locale === "mn";
  const updated = new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  return (
    <section className="border-y border-[color:var(--rule-soft)] bg-parchment-soft">
      <div className="mx-auto max-w-[1100px] px-6 py-12">
        <header className="mb-8 flex flex-col gap-4 border-b border-ink pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <Kicker>
              {t ? "Автоматаар цуглуулсан · 7 хоног" : "Auto-curated · 7 day digest"}
            </Kicker>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-medium italic leading-none tracking-[-0.015em] text-ink md:text-[2.5rem]">
              {t
                ? "Долоо хоногийн дэлхийн геологи"
                : "This Week in World Geology"}
            </h2>
            <Meta className="mt-2 block">
              {t ? "Шинэчилсэн" : "updated"} {updated} · {items.length}{" "}
              {t ? "эх сурвалж" : "stories"}
            </Meta>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="border border-ink px-3.5 py-2 font-[family-name:var(--font-ui)] text-[11px] font-semibold uppercase tracking-[0.15em] text-ink transition-colors hover:bg-ink hover:text-parchment"
            >
              {t ? "Архив" : "Archive"}
            </button>
            <button
              type="button"
              className="border border-ink bg-ink px-3.5 py-2 font-[family-name:var(--font-ui)] text-[11px] font-semibold uppercase tracking-[0.15em] text-parchment transition-colors hover:bg-ink-soft"
            >
              {t ? "Бүгдийг үзэх →" : "View all →"}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-x-14 md:grid-cols-2">
          {items.map((item, i) => {
            const cat = item.category ?? "";
            const color = CATEGORY_COLOR[cat] ?? "var(--color-ink-faint)";
            const label = categoryLabel(cat, locale) ?? cat;
            const title =
              locale === "mn" && item.titleMn ? item.titleMn : item.titleEn;
            const isFirstInColumn = i === 0 || i === Math.ceil(items.length / 2);
            return (
              <article
                key={item.id}
                className={`grid grid-cols-[44px_1fr] gap-5 py-4 ${
                  isFirstInColumn
                    ? ""
                    : "border-t border-[color:var(--rule-soft)]"
                }`}
              >
                <div
                  className="font-[family-name:var(--font-display)] text-4xl font-medium italic leading-[0.9] text-ink tabular-nums"
                  aria-hidden="true"
                >
                  {String(item.rank).padStart(2, "0")}
                </div>
                <div className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      aria-hidden="true"
                      className="inline-block size-1.5 rounded-full"
                      style={{ background: color }}
                    />
                    <SmallCap style={{ color }}>{label}</SmallCap>
                    <span aria-hidden="true" className="text-ink-faint">·</span>
                    <Meta>{item.source}</Meta>
                    {item.sourceLocation ? (
                      <>
                        <span aria-hidden="true" className="text-ink-faint">·</span>
                        <Meta>{item.sourceLocation}</Meta>
                      </>
                    ) : null}
                  </div>
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="block font-[family-name:var(--font-display)] text-[17px] font-medium leading-snug text-ink-soft text-pretty transition-colors hover:text-ink"
                  >
                    {title}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ResearchGrid({
  items,
  locale,
}: {
  items: ArticleCard[];
  locale: Locale;
}) {
  const t = locale === "mn";
  return (
    <section className="mx-auto max-w-[1100px] px-6 py-14">
      <header className="mb-8 border-b border-ink pb-3">
        <SmallCap>
          {t ? "Судалгаа · Хээрийн тайлан" : "Research · field reports"}
        </SmallCap>
      </header>
      <div className="grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
        {items.map((a) => {
          const cat = a.category ?? "";
          const color = CATEGORY_COLOR[cat] ?? "var(--color-ink-faint)";
          const label = categoryLabel(cat, locale);
          const date = new Intl.DateTimeFormat(
            locale === "mn" ? "mn-MN" : "en-GB",
            { day: "numeric", month: "short", year: "numeric" },
          ).format(a.publishedAt);
          return (
            <article key={a.id}>
              <Link
                href={`/${locale}/articles/${a.slug}`}
                prefetch={false}
                className="group block"
              >
                {a.heroImageUrl ? (
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={a.heroImageUrl}
                      alt=""
                      className="size-full object-cover"
                    />
                  </div>
                ) : (
                  <HeroPlaceholder
                    ratio="4/3"
                    tone={cat === "climate" ? "cool" : "warm"}
                    label={label ?? undefined}
                  />
                )}
                <div className="mt-4">
                  {label ? (
                    <SmallCap style={{ color }}>{label}</SmallCap>
                  ) : null}
                  <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-xl font-medium leading-tight text-ink text-pretty transition-colors group-hover:text-brass-deep md:text-2xl">
                    {a.title}
                  </h3>
                  {a.dek ? (
                    <p className="mt-2 line-clamp-2 font-[family-name:var(--font-display)] text-[15px] leading-snug text-ink-soft">
                      {a.dek}
                    </p>
                  ) : null}
                  <Meta className="mt-2 block">{date}</Meta>
                </div>
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function EmptyState({ locale }: { locale: Locale }) {
  return (
    <section className="mx-auto w-full max-w-[760px] px-6 py-32 text-center">
      <h1 className="font-[family-name:var(--font-display)] text-3xl italic font-medium leading-tight text-ink">
        {locale === "mn"
          ? "Энэ хэлний нийтлэлүүд удахгүй нэмэгдэнэ"
          : "Articles in this language are coming soon"}
      </h1>
      <p className="mt-4 font-[family-name:var(--font-display)] text-base leading-relaxed text-ink-soft">
        {locale === "mn"
          ? "Одоогоор монгол хэл дээр нийтлэлүүд байна."
          : "Switch to Монгол in the top right to browse the archive."}
      </p>
    </section>
  );
}
