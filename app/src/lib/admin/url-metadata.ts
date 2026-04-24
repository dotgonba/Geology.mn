"use server";

/**
 * Fetch a URL and extract lightweight metadata for the Top 10 form.
 * No heavy DOM parser — a few targeted regexes cover the common cases
 * (og:title, og:description, og:image, <title>). Times out after 8s.
 */

export type UrlMetadata = {
  ok: boolean;
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  source: string | null;
  error?: string;
};

function pickMeta(html: string, property: string): string | null {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)\\s*=\\s*["']${property.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}["'][^>]*content\\s*=\\s*["']([^"']+)["']`,
    "i",
  );
  const m = html.match(re) ?? html.match(
    new RegExp(
      `<meta[^>]+content\\s*=\\s*["']([^"']+)["'][^>]+(?:property|name)\\s*=\\s*["']${property.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}["']`,
      "i",
    ),
  );
  return m ? decode(m[1]!) : null;
}

function pickTitle(html: string): string | null {
  const m = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return m ? decode(m[1]!.trim()) : null;
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchUrlMetadata(url: string): Promise<UrlMetadata> {
  try {
    const parsed = new URL(url);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(parsed.toString(), {
      signal: ctl.signal,
      redirect: "follow",
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; Geology.mn-crawler/1.0; +https://geology.mn)",
        accept: "text/html",
      },
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        ok: false,
        url,
        title: null,
        description: null,
        image: null,
        source: parsed.hostname.replace(/^www\./, ""),
        error: `HTTP ${res.status}`,
      };
    }
    const html = (await res.text()).slice(0, 200_000);
    const title = pickMeta(html, "og:title") ?? pickTitle(html);
    const description =
      pickMeta(html, "og:description") ?? pickMeta(html, "description");
    const image = pickMeta(html, "og:image");
    return {
      ok: true,
      url: parsed.toString(),
      title,
      description,
      image,
      source: parsed.hostname.replace(/^www\./, ""),
    };
  } catch (e) {
    return {
      ok: false,
      url,
      title: null,
      description: null,
      image: null,
      source: null,
      error: (e as Error).message,
    };
  }
}
