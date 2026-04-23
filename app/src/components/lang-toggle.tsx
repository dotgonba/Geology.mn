"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/app/[locale]/dictionaries";

/**
 * Client-side language toggle that swaps the locale prefix of the current
 * path so readers stay on the equivalent page instead of bouncing to home.
 *
 *   /mn/articles/foo  →  /en/articles/foo
 *   /mn/forum         →  /en/forum
 *   /mn                →  /en
 */
export function LangToggle({
  locale,
  otherLocale,
  label,
}: {
  locale: Locale;
  otherLocale: Locale;
  label: string;
}) {
  const pathname = usePathname() ?? `/${locale}`;
  let target: string;
  if (pathname === `/${locale}`) {
    target = `/${otherLocale}`;
  } else if (pathname.startsWith(`/${locale}/`)) {
    target = `/${otherLocale}${pathname.slice(locale.length + 1)}`;
  } else {
    target = `/${otherLocale}`;
  }

  return (
    <Link
      href={target}
      prefetch={false}
      className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted transition-colors hover:text-brass"
    >
      {label}
    </Link>
  );
}
