import Link from "next/link";
import Image from "next/image";
import type { Locale } from "@/app/[locale]/dictionaries";
import type { ArticleCard } from "@/lib/articles";
import { Meta, SmallCap } from "./primitives";

const CATEGORY_TEXT_CLASS: Record<string, string> = {
  volcanism: "text-cat-volcanism",
  seismology: "text-cat-seismology",
  paleontology: "text-cat-paleontology",
  mineralogy: "text-cat-mineralogy",
  climate: "text-cat-climate",
  tectonics: "text-cat-tectonics",
  hydrology: "text-cat-hydrology",
};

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
  dense = false,
}: {
  article: ArticleCard;
  locale: Locale;
  dense?: boolean;
}) {
  const categoryKey = article.category ?? "";
  const categoryText = categoryKey
    ? (locale === "mn"
        ? CATEGORY_LABEL_MN[categoryKey]
        : CATEGORY_LABEL_EN[categoryKey]) ?? categoryKey
    : locale === "mn"
      ? "Мэдээ"
      : "Feature";
  const categoryClass = CATEGORY_TEXT_CLASS[categoryKey] ?? "text-ink-muted";

  const dateStr = new Intl.DateTimeFormat(
    locale === "mn" ? "mn-MN" : "en-GB",
    { day: "numeric", month: "short", year: "numeric" },
  ).format(article.publishedAt);

  return (
    <article className="group">
      <Link
        href={`/${locale}/articles/${article.slug}`}
        className="block"
        prefetch={false}
      >
        {article.heroImageUrl && !dense ? (
          <div className="relative mb-4 aspect-[4/3] w-full overflow-hidden bg-parchment-deep">
            <Image
              src={article.heroImageUrl}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 33vw, 400px"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              unoptimized
            />
          </div>
        ) : null}
        <div className="flex items-center gap-3">
          <SmallCap className={categoryClass}>{categoryText}</SmallCap>
          <span className="h-px flex-1 bg-[color:var(--rule-soft)]" />
          <Meta>{dateStr}</Meta>
        </div>
        <h3
          className={`mt-3 font-[family-name:var(--font-display)] ${
            dense ? "text-xl" : "text-2xl"
          } font-medium leading-[1.2] tracking-[-0.01em] text-ink transition-colors group-hover:text-brass-deep`}
        >
          {article.title}
        </h3>
        {article.dek ? (
          <p className="mt-2 line-clamp-3 font-[family-name:var(--font-display)] text-base leading-relaxed text-ink-soft">
            {article.dek}
          </p>
        ) : null}
      </Link>
    </article>
  );
}
