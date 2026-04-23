import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const LOCALES = ["en", "mn"] as const;
const DEFAULT_LOCALE = "en";

function pickLocale(request: NextRequest): string {
  const header = request.headers.get("accept-language") ?? "";
  const preferred = header
    .split(",")
    .map((part) => part.split(";")[0]?.trim().toLowerCase())
    .find((tag) => {
      if (!tag) return false;
      const base = tag.split("-")[0];
      return LOCALES.includes(base as (typeof LOCALES)[number]);
    });
  if (!preferred) return DEFAULT_LOCALE;
  return preferred.split("-")[0]!;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = LOCALES.some(
    (locale) =>
      pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasLocale) return;

  const locale = pickLocale(request);
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Skip Next internals, API routes, static assets, images
    "/((?!_next|api|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
