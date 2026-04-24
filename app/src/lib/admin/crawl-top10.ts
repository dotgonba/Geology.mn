import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { top10Items } from "@/db/schema";
import { DEFAULT_FEEDS, fetchFeed, type FeedItem } from "./rss";
import { isoWeek } from "./top10";

/**
 * Weekly geology news crawl. For each configured RSS feed:
 *   1. fetch + parse
 *   2. score each entry by keyword relevance + recency
 *   3. keep up to N highest-scoring items across all feeds
 *   4. dedupe against existing top10_items (any week) by externalUrl
 *   5. insert into the current week as status='pending' for admin review
 *
 * Never auto-publishes. Existing approved items stay approved; this
 * script only adds candidates.
 */

const KEYWORDS: Record<string, number> = {
  // high-signal
  earthquake: 5,
  magnitude: 4,
  eruption: 5,
  volcano: 5,
  volcanic: 4,
  mineral: 3,
  mining: 3,
  geology: 3,
  geological: 3,
  fossil: 4,
  paleontology: 5,
  dinosaur: 4,
  plate: 2,
  tectonic: 4,
  fault: 3,
  seismic: 3,
  landslide: 4,
  tsunami: 5,
  permafrost: 4,
  glacier: 3,
  ice: 2,
  climate: 2,
  // Mongolia-specific boost
  mongolia: 6,
  gobi: 5,
  nemegt: 6,
  "oyu tolgoi": 6,
  ulaanbaatar: 3,
};

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  volcanism: ["volcano", "volcanic", "eruption", "lava", "magma", "caldera"],
  seismology: ["earthquake", "magnitude", "seismic", "fault", "tremor", "tsunami"],
  paleontology: ["fossil", "dinosaur", "paleontology", "paleontologist", "tarbosaurus", "cretaceous"],
  mineralogy: ["mineral", "mining", "deposit", "ore", "copper", "gold"],
  climate: ["permafrost", "glacier", "ice shelf", "climate", "warming"],
  tectonics: ["tectonic", "plate", "subduction", "rift"],
  hydrology: ["aquifer", "groundwater", "river", "watershed", "hydrology"],
};

type Scored = FeedItem & { score: number; guessedCategory: string | null };

function score(item: FeedItem): Scored {
  const text = `${item.title} ${item.description ?? ""}`.toLowerCase();
  let total = 0;
  for (const [kw, weight] of Object.entries(KEYWORDS)) {
    if (text.includes(kw)) total += weight;
  }
  // Recency bonus — up to +5 for last 24h, linearly down to 0 at 14 days.
  if (item.publishedAt) {
    const daysOld = (Date.now() - item.publishedAt.getTime()) / 86_400_000;
    const freshness = Math.max(0, Math.min(5, 5 - (daysOld / 14) * 5));
    total += freshness;
  }

  // Guess a category based on the strongest matching keyword bucket.
  let guessedCategory: string | null = null;
  let bestHits = 0;
  for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
    const hits = kws.filter((k) => text.includes(k)).length;
    if (hits > bestHits) {
      bestHits = hits;
      guessedCategory = cat;
    }
  }

  return { ...item, score: total, guessedCategory };
}

export type CrawlReport = {
  fetched: number;
  scored: number;
  inserted: number;
  skipped_duplicate: number;
  skipped_low_score: number;
  week: string;
};

const INSERT_CAP = 15;
const MIN_SCORE = 3;

export async function crawlTop10(): Promise<CrawlReport> {
  const week = isoWeek();

  // Pull every configured feed in parallel, drop empties.
  const raws = await Promise.all(DEFAULT_FEEDS.map((f) => fetchFeed(f)));
  const all = raws.flat();
  const fetched = all.length;

  // Score + sort descending.
  const scored = all
    .map(score)
    .filter((s) => s.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score);

  // Pull existing URLs so we skip dupes.
  const existing = await db
    .select({ externalUrl: top10Items.externalUrl })
    .from(top10Items);
  const existingUrls = new Set(existing.map((r) => r.externalUrl));

  // Find the next rank in the current week.
  const currentRows = await db
    .select({ rank: top10Items.rank })
    .from(top10Items)
    .where(eq(top10Items.weekOf, week));
  const takenRanks = new Set(currentRows.map((r) => r.rank));
  let cursor = 1;
  const claimRank = () => {
    while (takenRanks.has(cursor)) cursor++;
    takenRanks.add(cursor);
    return cursor++;
  };

  let inserted = 0;
  let skippedDuplicate = 0;
  const skippedLowScore = all.length - scored.length;

  for (const s of scored) {
    if (inserted >= INSERT_CAP) break;
    if (existingUrls.has(s.url)) {
      skippedDuplicate++;
      continue;
    }
    existingUrls.add(s.url);

    await db.insert(top10Items).values({
      rank: claimRank(),
      category: s.guessedCategory as never,
      source: s.sourceName,
      sourceLocation: null,
      externalUrl: s.url,
      titleEn: s.title.slice(0, 400),
      titleMn: null,
      summaryEn: s.description,
      summaryMn: null,
      weekOf: week,
      status: "pending",
    });
    inserted++;
  }

  return {
    fetched,
    scored: scored.length,
    inserted,
    skipped_duplicate: skippedDuplicate,
    skipped_low_score: skippedLowScore,
    week,
  };
}
