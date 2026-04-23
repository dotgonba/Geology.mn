import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EB_Garamond, Inter, JetBrains_Mono } from "next/font/google";
import { hasLocale, LOCALES } from "./dictionaries";
import "../globals.css";

const ebGaramond = EB_Garamond({
  variable: "--font-eb-garamond",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Geology.mn",
    template: "%s · Geology.mn",
  },
  description:
    "A bilingual (EN / MN) geology journal — field reports, mineralogy, and the weekly world top ten.",
};

// Intentionally no generateStaticParams here: every page under [locale] hits
// Postgres for content, so prerendering en/mn for all of them would queue
// parallel reads through our single pooled connection and trip the pooler's
// statement timeout. Pages are rendered on-demand (SSR) instead.

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return (
    <html
      lang={locale}
      className={`${ebGaramond.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-parchment text-ink">
        {children}
      </body>
    </html>
  );
}
