/**
 * Map legacy `srcms_news_cats` IDs to our new schema.
 *
 * Target: our closed `category` enum has 7 slots
 *   volcanism · seismology · paleontology · mineralogy · climate · tectonics · hydrology
 * Anything that doesn't cleanly fit becomes a tag instead of a category, so
 * articles never lose their original grouping.
 *
 * The 2008–2020-era Geology.mn was heavily mining/mineral-focused (the site
 * ran under Mongolia's Mineral Resources Authority). So most legacy rows
 * fold into `mineralogy`. Generic "news" or "other" rows become null-category
 * articles with a tag only.
 */

import { categoryEnum } from "../../../src/db/schema/enums";

type Category = (typeof categoryEnum.enumValues)[number];

export type LegacyCatMapping = {
  /** One of our 7 enum values, or null if the article has no primary category. */
  category: Category | null;
  /** Tag slugs applied on top of the category. Primary is first. */
  tags: string[];
};

/**
 * Legacy id → mapping. Ids are from the actual `srcms_news_cats` dump.
 * Titles are the repaired Mongolian names; left as comments for reviewers.
 */
export const LEGACY_NEWS_CAT_MAP: Record<number, LegacyCatMapping> = {
  1:  { category: null,         tags: ["news"] },              // Мэдээ
  2:  { category: null,         tags: ["other"] },             // Бусад
  3:  { category: null,         tags: ["new"] },               // Шинээр нэмэгдсэн
  5:  { category: "mineralogy", tags: ["deposits"] },          // Орд газрууд
  6:  { category: null,         tags: ["downloads"] },         // Татаж авах
  7:  { category: null,         tags: ["science"] },           // Шинжлэх ухааны өгүүлэлүүд
  11: { category: null,         tags: ["interesting"] },       // Сонирхолтой
  12: { category: null,         tags: ["english-news"] },      // English News
  15: { category: "mineralogy", tags: ["discovery-history"] }, // Ордуудыг нээсэн түүх
  17: { category: "mineralogy", tags: ["igneous-rocks"] },     // Магмын чулуулаг
  19: { category: "mineralogy", tags: ["mineral-wealth"] },    // Эрдэс баялагийн эргэн тойронд
  21: { category: null,         tags: ["gis"] },               // GIS
  22: { category: null,         tags: ["geology-70"] },        // Geology-70
};

/** The full set of tag slugs that the article migration might insert. */
export function collectTagSlugs(): string[] {
  const s = new Set<string>();
  for (const m of Object.values(LEGACY_NEWS_CAT_MAP)) {
    for (const t of m.tags) s.add(t);
  }
  return [...s];
}
