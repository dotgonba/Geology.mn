import Link from "next/link";
import type { Locale } from "@/app/[locale]/dictionaries";
import { getDictionary } from "@/app/[locale]/dictionaries";
import { Meta } from "./primitives";

type Props = {
  locale: Locale;
  /** Pathname without the locale prefix, e.g. "/articles/foo". Used by the
   *  language switcher to preserve the current route when swapping locales. */
  pathWithoutLocale?: string;
};

const CATEGORY_KEYS = [
  "volcanism",
  "seismology",
  "paleontology",
  "mineralogy",
  "climate",
  "tectonics",
  "hydrology",
] as const;

export async function Masthead({ locale, pathWithoutLocale = "" }: Props) {
  const dict = await getDictionary(locale);
  const otherLocale: Locale = locale === "en" ? "mn" : "en";
  const switchLabel = dict.lang.switch;
  const switchHref = `/${otherLocale}${pathWithoutLocale}`;

  const isoDate = new Intl.DateTimeFormat(
    locale === "mn" ? "mn-MN" : "en-GB",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  ).format(new Date());

  return (
    <header className="border-b border-[color:var(--rule-soft)]">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between px-10 pt-6">
        <Meta className="uppercase">{isoDate}</Meta>
        <div className="flex items-center gap-4">
          <Meta className="uppercase">
            {locale === "mn" ? "Улаанбаатар" : "Ulaanbaatar"}
          </Meta>
          <span className="h-3 w-px bg-ink-muted/40" />
          <Link
            href={switchHref}
            prefetch={false}
            className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-wide text-ink-muted transition-colors hover:text-brass"
          >
            {switchLabel}
          </Link>
          <span className="h-3 w-px bg-ink-muted/40" />
          <Link
            href={`/${locale}/sign-in`}
            prefetch={false}
            className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-wide text-ink-muted transition-colors hover:text-brass"
          >
            {locale === "mn" ? "Нэвтрэх" : "Sign in"}
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] px-10 pb-5 pt-6 text-center">
        <Link
          href={`/${locale}`}
          className="inline-block font-[family-name:var(--font-display)] text-[84px] font-medium italic leading-none tracking-[-0.02em] text-ink"
        >
          Geology<span className="text-brass">.mn</span>
        </Link>
        <div className="mt-2 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.3em] text-ink-muted">
          {locale === "mn"
            ? "— ГАЗАР СУДЛАЛ · ПАЛЕОНТОЛОГИ · ЭРДЭС ЗҮЙ —"
            : "— EARTH · PALAEONTOLOGY · MINERAL STUDIES —"}
        </div>
      </div>

      <nav
        aria-label="Sections"
        className="mx-auto max-w-[1280px] border-b border-t-2 border-ink"
      >
        <div className="flex justify-center gap-8 border-t border-ink px-10 py-3 font-[family-name:var(--font-ui)] text-[11px] font-semibold uppercase tracking-[0.18em]">
          {CATEGORY_KEYS.map((key) => (
            <Link
              key={key}
              href={`/${locale}/category/${key}`}
              className="text-ink transition-colors hover:text-brass"
            >
              {dict.masthead.nav[key]}
            </Link>
          ))}
          <span className="h-4 w-px self-center bg-ink/30" />
          <Link
            href={`/${locale}/minerals`}
            className="text-ink transition-colors hover:text-brass"
          >
            {dict.masthead.nav.minerals}
          </Link>
          <Link
            href={`/${locale}/glossary`}
            className="text-ink transition-colors hover:text-brass"
          >
            {dict.masthead.nav.glossary}
          </Link>
          <Link
            href={`/${locale}/forum`}
            className="text-ink transition-colors hover:text-brass"
          >
            {dict.masthead.nav.forum}
          </Link>
        </div>
      </nav>
    </header>
  );
}
