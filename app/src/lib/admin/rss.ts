import "server-only";
import { XMLParser } from "fast-xml-parser";

/**
 * Lightweight RSS/Atom reader that only extracts what the Top 10 crawler
 * needs: title, link, publish date, and a short description/summary.
 *
 * Supports two shapes:
 *   - RSS 2.0     <rss><channel><item>… (title/link/pubDate/description)
 *   - Atom        <feed><entry>…         (title/link[@href]/published/summary|content)
 */

export type FeedItem = {
  sourceName: string;
  sourceUrl: string;
  title: string;
  url: string;
  publishedAt: Date | null;
  description: string | null;
};

export type FeedConfig = {
  name: string;
  url: string;
  /** optional category hint if every entry in this feed falls under a known slot */
  defaultCategory?:
    | "volcanism"
    | "seismology"
    | "paleontology"
    | "mineralogy"
    | "climate"
    | "tectonics"
    | "hydrology";
};

/** Our starter list — every feed here is publicly reachable RSS or Atom. */
export const DEFAULT_FEEDS: FeedConfig[] = [
  // ── US federal / institutional ──────────────────────────────────────────
  { name: "USGS", url: "https://www.usgs.gov/news/headlines/rss" },
  {
    name: "USGS Significant Earthquakes",
    url: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_week.atom",
    defaultCategory: "seismology",
  },
  {
    name: "USGS Volcano Hazards",
    url: "https://www.usgs.gov/programs/volcano-hazards/news/feed",
    defaultCategory: "volcanism",
  },
  {
    name: "NASA Earth Observatory",
    url: "https://earthobservatory.nasa.gov/feeds/news.rss",
  },
  {
    name: "NOAA Climate",
    url: "https://www.climate.gov/feeds/news.xml",
    defaultCategory: "climate",
  },
  { name: "NOAA Research", url: "https://research.noaa.gov/feed/" },

  // ── International institutional ─────────────────────────────────────────
  {
    name: "ESA Observing Earth",
    url: "https://www.esa.int/rssfeed/Our_Activities/Observing_the_Earth",
  },
  {
    name: "Smithsonian Volcano Weekly",
    url: "https://volcano.si.edu/news/WeeklyVolcanoActivityReports.xml",
    defaultCategory: "volcanism",
  },
  {
    name: "British Geological Survey",
    url: "https://www.bgs.ac.uk/news/feed/",
  },

  // ── Scientific journals / societies ─────────────────────────────────────
  {
    name: "Nature Earth Sciences",
    url: "https://www.nature.com/subjects/earth-sciences.rss",
  },
  { name: "AGU Eos", url: "https://eos.org/feed" },
  {
    name: "Geological Society of London",
    url: "https://www.geolsoc.org.uk/News/RSSFeed",
  },

  // ── Science journalism ──────────────────────────────────────────────────
  { name: "Phys.org Earth", url: "https://phys.org/rss-feed/earth-news/" },
  {
    name: "ScienceDaily Earth & Climate",
    url: "https://www.sciencedaily.com/rss/earth_climate.xml",
  },
  {
    name: "LiveScience",
    url: "https://www.livescience.com/feeds/all",
  },
  {
    name: "New Scientist Earth",
    url: "https://www.newscientist.com/subject/earth/feed/",
  },

  // ── Aggregators — broad coverage (Google News indexes thousands) ────────
  {
    name: "Google News — geology",
    url: "https://news.google.com/rss/search?q=geology+OR+earthquake+OR+volcano+OR+paleontology+OR+%22earth+science%22&hl=en-US&gl=US&ceid=US%3Aen",
  },
  {
    name: "Google News — Mongolia geology",
    url: "https://news.google.com/rss/search?q=mongolia+%28geology+OR+mining+OR+earthquake+OR+fossil+OR+dinosaur%29&hl=en-US&gl=US&ceid=US%3Aen",
  },
];

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseTagValue: false,
  trimValues: true,
});

function parseDate(s: unknown): Date | null {
  if (!s) return null;
  const d = new Date(String(s));
  return isNaN(d.getTime()) ? null : d;
}

function pickText(v: unknown): string | null {
  if (!v) return null;
  if (typeof v === "string") return v.trim();
  if (typeof v === "object" && v !== null && "#text" in v) {
    return String((v as { "#text": string })["#text"] ?? "").trim();
  }
  return null;
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type AnyRecord = Record<string, unknown>;

export async function fetchFeed(cfg: FeedConfig): Promise<FeedItem[]> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15_000);
  let xml: string;
  try {
    const res = await fetch(cfg.url, {
      signal: ctl.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; Geology.mn/1.0; +https://geology.mn)",
        accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
      },
    });
    if (!res.ok) return [];
    xml = await res.text();
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }

  let parsed: AnyRecord;
  try {
    parsed = parser.parse(xml) as AnyRecord;
  } catch {
    return [];
  }

  const out: FeedItem[] = [];

  // RSS 2.0
  const rss = parsed.rss as AnyRecord | undefined;
  const channel = rss?.channel as AnyRecord | undefined;
  if (channel) {
    const items = Array.isArray(channel.item)
      ? (channel.item as AnyRecord[])
      : channel.item
        ? [channel.item as AnyRecord]
        : [];
    for (const it of items) {
      const title = pickText(it.title);
      const link = pickText(it.link);
      if (!title || !link) continue;
      const desc = pickText(it.description) ?? pickText(it["content:encoded"]);
      out.push({
        sourceName: cfg.name,
        sourceUrl: cfg.url,
        title,
        url: link,
        publishedAt: parseDate(it.pubDate ?? it["dc:date"]),
        description: desc ? stripHtml(desc).slice(0, 400) : null,
      });
    }
  }

  // Atom
  const feed = parsed.feed as AnyRecord | undefined;
  if (feed) {
    const entries = Array.isArray(feed.entry)
      ? (feed.entry as AnyRecord[])
      : feed.entry
        ? [feed.entry as AnyRecord]
        : [];
    for (const e of entries) {
      const title = pickText(e.title);
      const linkRaw = e.link;
      let link: string | null = null;
      if (Array.isArray(linkRaw)) {
        const primary =
          (linkRaw as AnyRecord[]).find((l) => !l["@_rel"] || l["@_rel"] === "alternate") ??
          linkRaw[0];
        link = primary ? String(primary["@_href"] ?? "") : null;
      } else if (linkRaw && typeof linkRaw === "object") {
        link = String((linkRaw as AnyRecord)["@_href"] ?? "") || null;
      } else if (typeof linkRaw === "string") {
        link = linkRaw;
      }
      if (!title || !link) continue;
      const summary =
        pickText(e.summary) ?? pickText(e.content) ?? pickText(e["media:description"]);
      out.push({
        sourceName: cfg.name,
        sourceUrl: cfg.url,
        title,
        url: link,
        publishedAt: parseDate(e.published ?? e.updated),
        description: summary ? stripHtml(summary).slice(0, 400) : null,
      });
    }
  }

  return out;
}
