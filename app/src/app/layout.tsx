import type { Metadata } from "next";
import { EB_Garamond, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

/**
 * Root layout owns <html> and <body> so every route (locale-scoped public
 * pages AND the non-locale /admin console) gets a valid document shell.
 *
 * `lang` defaults to "en" here; the public-site layout under `[locale]` sets
 * it dynamically on the client via a small effect once the locale is known
 * (see `html-lang.tsx`).
 */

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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${ebGaramond.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-parchment text-ink">
        {children}
      </body>
    </html>
  );
}
