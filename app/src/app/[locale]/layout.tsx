import { notFound } from "next/navigation";
import { hasLocale } from "./dictionaries";
import { HtmlLang } from "./html-lang";

/**
 * Public-site layout (locale-scoped). The root layout (app/layout.tsx) owns
 * <html>/<body>/fonts; this layer validates the locale parameter and syncs
 * the html-lang attribute on the client.
 *
 * Intentionally no generateStaticParams — every page under [locale] hits
 * Postgres, and prerendering en+mn × N pages queues parallel reads through
 * our pooled connection and trips the pooler's statement timeout. On-demand
 * SSR is the right default for a content site on Vercel.
 */

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return (
    <>
      <HtmlLang locale={locale} />
      {children}
    </>
  );
}
