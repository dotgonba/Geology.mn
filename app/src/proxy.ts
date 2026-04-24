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
 * Legacy-URL normalization.
 *
 *   /index.php?pid=<P>&id=<N>     → /api/legacy-redirect?id=<N>
 *   /glossary_details.php?id=<N>  → /api/legacy-redirect?id=<N>&type=glossary
 *
 * The destination route looks up the numeric id across every migrated
 * content table and 301s to the new URL.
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

export function proxy(request: NextRequest) {
  const legacy = handleLegacyPath(request);
  if (legacy) return legacy;

  const { pathname } = request.nextUrl;

  // /mn/admin, /en/admin, /{locale}/admin/... → redirect to /admin[...]
  // Admin is intentionally not locale-prefixed (editorial tooling, not content).
  for (const locale of LOCALES) {
    const stripped =
      pathname === `/${locale}/admin`
        ? "/admin"
        : pathname.startsWith(`/${locale}/admin/`)
          ? pathname.slice(`/${locale}`.length)
          : null;
    if (stripped) {
      const url = request.nextUrl.clone();
      url.pathname = stripped;
      return NextResponse.redirect(url);
    }
  }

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
    // Skip Next internals, api routes, static assets, images
    "/((?!_next|api|.*\\.[a-zA-Z0-9]+$).*)",
    // Explicitly include legacy PHP paths (they have dots so they'd be
    // excluded by the generic matcher above).
    "/index.php",
    "/glossary_details.php",
  ],
};
