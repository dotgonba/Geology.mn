import Link from "next/link";
import { auth } from "@/auth";
import type { Locale } from "@/app/[locale]/dictionaries";
import { getDictionary } from "@/app/[locale]/dictionaries";
import { LangToggle } from "./lang-toggle";
import { WeatherClock } from "./weather-clock";

/**
 * Magazine masthead — centered wordmark, italic display, ceremonial top
 * utility row (date · time · weather · lang · sign-in), strapline of focus
 * areas, then a double-rule + horizontal nav row.
 *
 * `compact` halves the vertical chrome for inner pages.
 */
export async function Masthead({
  locale,
  compact = false,
}: {
  locale: Locale;
  compact?: boolean;
}) {
  const [dict, session] = await Promise.all([getDictionary(locale), auth()]);
  const otherLocale: Locale = locale === "en" ? "mn" : "en";
  const signedIn = Boolean(session?.user);

  const NAV: Array<{ href: string; label: string }> = [
    { href: `/${locale}`, label: locale === "mn" ? "Мэдээ" : "News" },
    { href: `/${locale}/minerals`, label: dict.masthead.nav.minerals },
    { href: `/${locale}/glossary`, label: dict.masthead.nav.glossary },
    { href: `/${locale}/forum`, label: dict.masthead.nav.forum },
    { href: `/${locale}/directory`, label: dict.masthead.nav.directory },
    { href: `/${locale}/search`, label: dict.masthead.nav.search },
  ];

  const strapline =
    locale === "mn"
      ? ["ГАЗАР", "ПАЛЕОНТОЛОГИ", "ЭРДЭС", "УУР АМЬСГАЛ"]
      : ["EARTH", "PALEONTOLOGY", "MINERAL", "CLIMATE"];

  return (
    <header className="border-b border-ink">
      <div className="mx-auto max-w-[1100px] px-6">
        {/* Top utility row */}
        <div
          className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 ${
            compact ? "pt-3" : "pt-5"
          }`}
        >
          <WeatherClock locale={locale} />
          <div className="flex items-center gap-4 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            <LangToggle
              locale={locale}
              otherLocale={otherLocale}
              label={dict.lang.switch}
            />
            <span aria-hidden="true" className="h-2.5 w-px bg-ink/30" />
            <Link
              href={signedIn ? `/admin` : `/${locale}/sign-in`}
              className="transition-colors hover:text-brass-deep"
            >
              {signedIn
                ? locale === "mn"
                  ? "Бүртгэл"
                  : "Account"
                : locale === "mn"
                  ? "Нэвтрэх"
                  : "Sign in"}
            </Link>
          </div>
        </div>

        {/* Wordmark */}
        <div className={`text-center ${compact ? "pb-3 pt-3" : "pb-5 pt-5"}`}>
          <Link
            href={`/${locale}`}
            className="inline-block font-[family-name:var(--font-display)] font-medium italic leading-[0.9] tracking-[-0.04em] text-ink"
            style={{ fontSize: compact ? "3.4rem" : "5.25rem" }}
          >
            Geology<span className="text-brass">.mn</span>
          </Link>
          <div className="mt-2 flex items-center justify-center gap-2 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.3em] text-ink-muted">
            <span aria-hidden="true">—</span>
            {strapline.map((s, i) => (
              <span key={s} className="flex items-center gap-2">
                {i > 0 ? (
                  <span aria-hidden="true" className="text-brass">·</span>
                ) : null}
                {s}
              </span>
            ))}
            <span aria-hidden="true">—</span>
          </div>
        </div>

        {/* Double rule + nav */}
        <div className="border-t-2 border-ink">
          <nav
            aria-label="Sections"
            className="border-t border-ink/80 py-2.5"
          >
            <ul className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 font-[family-name:var(--font-ui)] text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
              {NAV.map((item, i) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`transition-colors hover:text-brass-deep ${
                      i === 0
                        ? "border-b-2 border-brass pb-0.5"
                        : ""
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
