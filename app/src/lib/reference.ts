import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  glossaryTerms,
  glossaryTranslations,
  mineralTranslations,
  minerals,
} from "@/db/schema";
import type { Locale } from "@/app/[locale]/dictionaries";

export type MineralListItem = {
  id: number;
  slug: string;
  title: string;
  subtype: "mineral" | "rock" | "study";
};

export async function fetchMinerals(locale: Locale): Promise<MineralListItem[]> {
  const rows = await db
    .select({
      id: minerals.id,
      slug: mineralTranslations.slug,
      title: mineralTranslations.title,
      subtype: minerals.subtype,
    })
    .from(minerals)
    .innerJoin(
      mineralTranslations,
      eq(mineralTranslations.mineralId, minerals.id),
    )
    .where(eq(mineralTranslations.locale, locale))
    .orderBy(asc(mineralTranslations.title));
  return rows;
}

export type MineralDetail = MineralListItem & { body: string };

export async function fetchMineralBySlug(
  locale: Locale,
  slug: string,
): Promise<MineralDetail | null> {
  const rows = await db
    .select({
      id: minerals.id,
      slug: mineralTranslations.slug,
      title: mineralTranslations.title,
      body: mineralTranslations.body,
      subtype: minerals.subtype,
    })
    .from(minerals)
    .innerJoin(
      mineralTranslations,
      eq(mineralTranslations.mineralId, minerals.id),
    )
    .where(eq(mineralTranslations.locale, locale))
    .limit(200);
  const hit = rows.find((r) => r.slug === slug);
  return hit ?? null;
}

export type GlossaryListItem = {
  id: number;
  slug: string;
  title: string;
};

export async function fetchGlossary(locale: Locale): Promise<GlossaryListItem[]> {
  const rows = await db
    .select({
      id: glossaryTerms.id,
      slug: glossaryTranslations.slug,
      title: glossaryTranslations.title,
    })
    .from(glossaryTerms)
    .innerJoin(
      glossaryTranslations,
      eq(glossaryTranslations.termId, glossaryTerms.id),
    )
    .where(eq(glossaryTranslations.locale, locale))
    .orderBy(asc(glossaryTranslations.title));
  return rows;
}

export type GlossaryDetail = GlossaryListItem & { body: string };

export async function fetchGlossaryBySlug(
  locale: Locale,
  slug: string,
): Promise<GlossaryDetail | null> {
  const rows = await db
    .select({
      id: glossaryTerms.id,
      slug: glossaryTranslations.slug,
      title: glossaryTranslations.title,
      body: glossaryTranslations.body,
    })
    .from(glossaryTerms)
    .innerJoin(
      glossaryTranslations,
      eq(glossaryTranslations.termId, glossaryTerms.id),
    )
    .where(eq(glossaryTranslations.locale, locale))
    .limit(500);
  const hit = rows.find((r) => r.slug === slug);
  return hit ?? null;
}
