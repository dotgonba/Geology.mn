import Link from "next/link";
import type { Locale } from "@/app/[locale]/dictionaries";
import { getDictionary } from "@/app/[locale]/dictionaries";

/**
 * Minimal masthead — wordmark + four nav links + language toggle.
 * Trimmed from the original V1 design per the "simple/modern" directive.
 */
export async function Masthead({
  locale,
  pathWithoutLocale = "",
}: {
  locale: Locale;
  pathWithoutLocale?: string;
}) {
  const dict = await getDictionary(locale);
  const otherLocale: Locale = locale === "en" ? "mn" : "en";

  const NAV = [
    { href: `/${locale}`, label: locale === "mn" ? "Нийтлэл" : "Articles" },
    {
      href: `/${locale}/minerals`,
      label: dict.masthead.nav.minerals,
    },
    {
      href: `/${locale}/glossary`,
      label: dict.masthead.nav.glossary,
    },
    {
      href: `/${locale}/forum`,
      label: dict.masthead.nav.forum,
    },
    {
      href: `/${locale}/directory`,
      label: dict.masthead.nav.directory,
    },
    {
      href: `/${locale}/search`,
      label: dict.masthead.nav.search,
    },
  ];

  return (
    <header className="border-b border-[color:var(--rule-soft)]">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between px-6 py-6">
        <Link
          href={`/${locale}`}
          className="font-[family-name:var(--font-display)] text-3xl font-medium italic leading-none tracking-[-0.02em] text-ink"
        >
          Geology<span className="text-brass">.mn</span>
        </Link>

        <nav aria-label="Sections" className="hidden md:block">
          <ul className="flex items-center gap-8 font-[family-name:var(--font-ui)] text-[13px] text-ink">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="transition-colors hover:text-brass-deep"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <Link
          href={`/${otherLocale}${pathWithoutLocale}`}
          prefetch={false}
          className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted transition-colors hover:text-brass"
        >
          {dict.lang.switch}
        </Link>
      </div>
    </header>
  );
}
