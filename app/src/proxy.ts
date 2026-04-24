import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const LOCALES = ["en", "mn"] as const;
const DEFAULT_LOCALE = "mn";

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

/**
 * Legacy-URL normalization. See Phase 1e.
 *   /index.php?pid=<P>&id=<N>     → /api/legacy-redirect?id=<N>
 *   /glossary_details.php?id=<N>  → /api/legacy-redirect?id=<N>&type=glossary
 */
function handleLegacyPath(request: NextRequest): NextResponse | null {
  const { pathname, searchParams } = request.nextUrl;
  const id = searchParams.get("id") ?? "";
  if (!id) return null;

  if (pathname === "/index.php") {
    const url = request.nextUrl.clone();
    url.pathname = "/api/legacy-redirect";
    url.search = `?id=${encodeURIComponent(id)}`;
    return NextResponse.rewrite(url);
  }
  if (pathname === "/glossary_details.php") {
    const url = request.nextUrl.clone();
    url.pathname = "/api/legacy-redirect";
    url.search = `?id=${encodeURIComponent(id)}&type=glossary`;
    return NextResponse.rewrite(url);
  }
  return null;
}

/** Is this path owned by the admin section — intentionally not locale-scoped? */
function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export function proxy(request: NextRequest) {
  const legacy = handleLegacyPath(request);
  if (legacy) return legacy;

  const { pathname } = request.nextUrl;

  // /{locale}/admin(/...) → /admin(/...) — admin is not locale-scoped.
  for (const locale of LOCALES) {
    if (pathname === `/${locale}/admin`) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      return NextResponse.redirect(url);
    }
    if (pathname.startsWith(`/${locale}/admin/`)) {
      const url = request.nextUrl.clone();
      url.pathname = pathname.slice(`/${locale}`.length);
      return NextResponse.redirect(url);
    }
  }

  // Admin paths pass through without locale prefixing.
  if (isAdminPath(pathname)) return;

  // Locale routing for the rest of the app.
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
    "/((?!_next|api|.*\\.[a-zA-Z0-9]+$).*)",
    "/index.php",
    "/glossary_details.php",
  ],
};
