/**
 * Rewrite HTML bodies to point image/source references at /public/legacy/
 * instead of the original root paths.
 *
 *   http://www.geos.mn/upload/news/foo.jpg → /legacy/upload/news/foo.jpg
 *   /upload/news/foo.jpg                   → /legacy/upload/news/foo.jpg
 *   /Geyser/geyser01.jpg                   → /legacy/Geyser/geyser01.jpg
 *
 * We only touch <img> and <source> tags. <a href> is left alone — those get
 * handled by the legacy_redirects table in Phase 1e.
 */

const OLD_DOMAIN = /https?:\/\/(?:www\.)?geos\.mn\//gi;

export function rewriteImagePaths(html: string): string {
  if (!html) return html;

  let out = html;

  // 1. Normalize old-domain absolute URLs in img/source tags only.
  //    A greedy global replace is safe here because the pattern is specific
  //    enough and the substring "geos.mn/" in article prose is vanishingly
  //    rare. The rewrite only runs over tag attributes in practice.
  out = out.replace(
    /(<(?:img|source)\s[^>]*?\b(?:src|srcset)\s*=\s*["'])\s*/gi,
    (m) => m,
  );

  // Step A: convert old-domain absolute URLs to root-relative for img/source.
  //   We do this via a two-pass match so we don't accidentally rewrite text
  //   nodes (e.g. plain URLs inside <p> tags).
  out = out.replace(
    /(<(?:img|source)\b[^>]*?\b(?:src|srcset)\s*=\s*["'])([^"']+)(["'])/gi,
    (_m, prefix: string, url: string, suffix: string) => {
      let u = url.replace(OLD_DOMAIN, "/");
      if (u.startsWith("/") && !u.startsWith("//") && !u.startsWith("/legacy/")) {
        u = "/legacy" + u;
      }
      return prefix + u + suffix;
    },
  );

  return out;
}

/** Rewrite a bare hero image filename. Legacy `srcms_news.image` holds
 *  filenames without a path like "14_671.jpg"; we assume they live under
 *  upload/news/ on disk. Returns null for empty input. */
export function rewriteHeroImage(raw: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Absolute / protocol-relative: normalize old domain, prefix /legacy.
  if (/^https?:\/\//i.test(trimmed)) {
    const noDomain = trimmed.replace(OLD_DOMAIN, "/");
    if (noDomain === trimmed) return trimmed; // external domain, leave alone
    return "/legacy" + noDomain;
  }
  if (trimmed.startsWith("//")) return trimmed;
  if (trimmed.startsWith("/legacy/")) return trimmed;
  if (trimmed.startsWith("/")) return "/legacy" + trimmed;
  // Bare filename → assume upload/news/
  return "/legacy/upload/news/" + trimmed;
}
