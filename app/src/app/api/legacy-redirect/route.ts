import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/db/client";
import {
  articleTranslations,
  articles,
  glossaryTerms,
  glossaryTranslations,
  mineralTranslations,
  minerals,
} from "@/db/schema";

/**
 * GET /api/legacy-redirect?id=<legacy-numeric-id>[&type=<news|mineral|glossary>]
 *
 * Looks up the provided numeric legacy id across every migrated content
 * table and issues a 301 to the new URL. If `type` is not provided, we
 * try each table in turn (news → mineral → glossary → 404).
 *
 * Invoked by the proxy when a request matches a legacy URL pattern like
 *   /index.php?pid=<N>&id=<N>
 *   /glossary_details.php?id=<N>
 */

const DEFAULT_LOCALE = "mn";

type Lookup = {
  legacyTable: string;
  path: (slug: string) => string;
  run: (
    id: number,
  ) => Promise<{ slug: string } | null>;
};

const LOOKUPS: Lookup[] = [
  {
    legacyTable: "srcms_news",
    path: (slug) => `/${DEFAULT_LOCALE}/articles/${slug}`,
    async run(id) {
      const rows = await db
        .select({ slug: articleTranslations.slug })
        .from(articles)
        .innerJoin(
          articleTranslations,
          eq(articleTranslations.articleId, articles.id),
        )
        .where(eq(articles.legacyId, `srcms_news:${id}`))
        .limit(1);
      return rows[0] ?? null;
    },
  },
  {
    legacyTable: "srcms_erdessudlal",
    path: (slug) => `/${DEFAULT_LOCALE}/articles/${slug}`,
    async run(id) {
      const rows = await db
        .select({ slug: articleTranslations.slug })
        .from(articles)
        .innerJoin(
          articleTranslations,
          eq(articleTranslations.articleId, articles.id),
        )
        .where(eq(articles.legacyId, `srcms_erdessudlal:${id}`))
        .limit(1);
      return rows[0] ?? null;
    },
  },
  {
    legacyTable: "srcms_erdes",
    path: (slug) => `/${DEFAULT_LOCALE}/minerals/${slug}`,
    async run(id) {
      const rows = await db
        .select({ slug: mineralTranslations.slug })
        .from(minerals)
        .innerJoin(
          mineralTranslations,
          eq(mineralTranslations.mineralId, minerals.id),
        )
        .where(eq(minerals.legacyId, `srcms_erdes:${id}`))
        .limit(1);
      return rows[0] ?? null;
    },
  },
  {
    legacyTable: "srcms_chuluulaguud",
    path: (slug) => `/${DEFAULT_LOCALE}/minerals/${slug}`,
    async run(id) {
      const rows = await db
        .select({ slug: mineralTranslations.slug })
        .from(minerals)
        .innerJoin(
          mineralTranslations,
          eq(mineralTranslations.mineralId, minerals.id),
        )
        .where(eq(minerals.legacyId, `srcms_chuluulaguud:${id}`))
        .limit(1);
      return rows[0] ?? null;
    },
  },
  {
    legacyTable: "srcms_erdesuud",
    path: (slug) => `/${DEFAULT_LOCALE}/minerals/${slug}`,
    async run(id) {
      const rows = await db
        .select({ slug: mineralTranslations.slug })
        .from(minerals)
        .innerJoin(
          mineralTranslations,
          eq(mineralTranslations.mineralId, minerals.id),
        )
        .where(eq(minerals.legacyId, `srcms_erdesuud:${id}`))
        .limit(1);
      return rows[0] ?? null;
    },
  },
  {
    legacyTable: "srcms_glossary",
    path: (slug) => `/${DEFAULT_LOCALE}/glossary/${slug}`,
    async run(id) {
      const rows = await db
        .select({ slug: glossaryTranslations.slug })
        .from(glossaryTerms)
        .innerJoin(
          glossaryTranslations,
          eq(glossaryTranslations.termId, glossaryTerms.id),
        )
        .where(eq(glossaryTerms.legacyId, `srcms_glossary:${id}`))
        .limit(1);
      return rows[0] ?? null;
    },
  },
];

export async function GET(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id") ?? "");
  const type = req.nextUrl.searchParams.get("type") ?? "";
  if (!id) {
    return NextResponse.redirect(new URL(`/${DEFAULT_LOCALE}`, req.url), 302);
  }

  // If a type is hinted, try that first (narrowing).
  const ordered = type
    ? [
        ...LOOKUPS.filter((l) => l.legacyTable.includes(type)),
        ...LOOKUPS.filter((l) => !l.legacyTable.includes(type)),
      ]
    : LOOKUPS;

  for (const lookup of ordered) {
    const hit = await lookup.run(id);
    if (hit) {
      return NextResponse.redirect(
        new URL(lookup.path(hit.slug), req.url),
        301,
      );
    }
  }
  return NextResponse.redirect(new URL(`/${DEFAULT_LOCALE}`, req.url), 302);
}
