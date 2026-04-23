import Link from "next/link";
import type { Locale } from "@/app/[locale]/dictionaries";
import type { ArticleCard } from "@/lib/articles";
import { Meta } from "./primitives";

/**
 * Typography-only card. No hero image (legacy 2008-era images don't earn
 * their place in a minimal modern layout). Clean hierarchy: category →
 * title → dek → date. Hover state on the title only.
 */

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

export function ArticleCardView({
  article,
  locale,
}: {
  article: ArticleCard;
  locale: Locale;
}) {
  const categoryKey = article.category ?? "";
  const categoryLabel = categoryKey
    ? (locale === "mn"
        ? CATEGORY_LABEL_MN[categoryKey]
        : CATEGORY_LABEL_EN[categoryKey]) ?? categoryKey
    : null;

  const dateStr = new Intl.DateTimeFormat(
    locale === "mn" ? "mn-MN" : "en-GB",
    { day: "numeric", month: "short", year: "numeric" },
  ).format(article.publishedAt);

  return (
    <article>
      <Link
        href={`/${locale}/articles/${article.slug}`}
        className="group block"
        prefetch={false}
      >
        <div className="flex items-center gap-3 text-ink-muted">
          {categoryLabel ? (
            <span className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em]">
              {categoryLabel}
            </span>
          ) : null}
          {categoryLabel ? <span className="opacity-40">·</span> : null}
          <Meta>{dateStr}</Meta>
        </div>
        <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-medium leading-[1.25] tracking-[-0.005em] text-ink transition-colors group-hover:text-brass-deep">
          {article.title}
        </h3>
        {article.dek ? (
          <p className="mt-2 line-clamp-2 font-[family-name:var(--font-display)] text-base leading-snug text-ink-soft">
            {article.dek}
          </p>
        ) : null}
      </Link>
    </article>
  );
}
