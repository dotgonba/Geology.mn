import Link from "next/link";
import type { Locale } from "@/app/[locale]/dictionaries";
import { Meta, SmallCap } from "./primitives";

/**
 * Four-column editorial footer — wordmark + colophon + sections,
 * with a thin colophon strip at the bottom (ISSN-style).
 */
export function EditorialFooter({ locale }: { locale: Locale }) {
  const t = locale === "mn";
  const year = new Date().getFullYear();

  const sections: Array<[string, Array<[string, string]>]> = [
    [
      t ? "Хэсгүүд" : "Sections",
      [
        [t ? "Нийтлэл" : "Articles", `/${locale}`],
        [t ? "Эрдэс" : "Minerals", `/${locale}/minerals`],
        [t ? "Нэр томьёо" : "Glossary", `/${locale}/glossary`],
        [t ? "Форум" : "Forum", `/${locale}/forum`],
      ],
    ],
    [
      t ? "Нөөц" : "Resources",
      [
        [t ? "Жагсаалт" : "Directory", `/${locale}/directory`],
        [t ? "Хайлт" : "Search", `/${locale}/search`],
      ],
    ],
  ];

  return (
    <footer className="mt-24 border-t-2 border-ink bg-parchment-deep">
      <div className="mx-auto grid max-w-[1100px] grid-cols-1 gap-10 px-6 py-12 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <div className="font-[family-name:var(--font-display)] text-2xl font-medium italic leading-none tracking-[-0.02em]">
            Geology<span className="text-brass">.mn</span>
          </div>
          <p className="mt-3 max-w-[320px] font-[family-name:var(--font-display)] text-sm leading-relaxed text-ink-muted">
            {t
              ? "Монголын газар судлалын бие даасан сэтгүүл. 2014 оноос хойш."
              : "An independent record of earth science in Mongolia. Published since 2014."}
          </p>
        </div>

        {sections.map(([title, rows]) => (
          <div key={title}>
            <SmallCap className="text-ink-muted">{title}</SmallCap>
            <ul className="mt-3 grid gap-1.5">
              {rows.map(([label, href]) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-ink-soft transition-colors hover:text-brass-deep"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <SmallCap className="text-ink-muted">{t ? "Холбоо" : "Contact"}</SmallCap>
          <ul className="mt-3 grid gap-1.5 text-ink-soft">
            <li>editor@geology.mn</li>
            <li>{t ? "Улаанбаатар" : "Ulaanbaatar, MN"}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[color:var(--rule-soft)]">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-2 px-6 py-4 md:flex-row md:items-center md:justify-between">
          <Meta>© 2014–{year} GEOLOGY.MN</Meta>
          <Meta>SET IN EB GARAMOND · INTER · JETBRAINS MONO</Meta>
        </div>
      </div>
    </footer>
  );
}
