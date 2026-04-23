/**
 * Slug generation for migrated content.
 *
 * We're doing ASCII-friendly transliteration of Mongolian Cyrillic so that
 * slugs are URL-safe and readable:
 *   "Тавантолгой, Оюутолгой" → "tavantolgoi-oyutolgoi"
 * SEO-wise this is inferior to native Cyrillic slugs, but it dodges an
 * entire class of URL-encoding bugs and works universally. The native
 * Cyrillic version stays accessible via title/body search.
 */

// Mongolian Cyrillic → Latin (BGN/PCGN-ish, with some common simplifications).
const CYRILLIC_MAP: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "ye", ё: "yo",
  ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n",
  о: "o", ө: "u", п: "p", р: "r", с: "s", т: "t", у: "u", ү: "u",
  ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "",
  ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

function transliterate(input: string): string {
  let out = "";
  for (const ch of input) {
    const lower = ch.toLowerCase();
    if (CYRILLIC_MAP[lower] !== undefined) {
      const mapped = CYRILLIC_MAP[lower];
      // Preserve uppercase: capitalize first char of the mapping.
      out += ch === lower ? mapped : mapped.charAt(0).toUpperCase() + mapped.slice(1);
    } else {
      out += ch;
    }
  }
  return out;
}

/** Convert a title to a URL-safe kebab-case slug. Guaranteed non-empty. */
export function slugify(title: string, fallback: string = "untitled"): string {
  if (!title) return fallback;

  const transliterated = transliterate(title);
  const slug = transliterated
    .toLowerCase()
    // Strip HTML entities
    .replace(/&[a-z0-9#]+;/g, " ")
    // Drop anything not alphanumeric, space, or hyphen
    .replace(/[^a-z0-9\s-]/g, " ")
    // Collapse whitespace/hyphens into single hyphens
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return slug || fallback;
}

/** Append a short suffix to disambiguate. Used when slugify result collides. */
export function withSuffix(slug: string, suffix: string | number): string {
  return `${slug}-${suffix}`;
}
