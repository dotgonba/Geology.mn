"use client";

import { useEffect } from "react";

/**
 * Client-side sync of <html lang> to the route's locale. The root layout
 * hardcodes lang="en"; this effect swaps it on every locale mount so the
 * dom attribute matches what the reader is actually reading. Accessibility
 * and client-side screen readers benefit; static SEO crawlers still see
 * lang="en" (acceptable trade-off for our 80/20 MN-first content).
 */
export function HtmlLang({ locale }: { locale: "en" | "mn" }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
