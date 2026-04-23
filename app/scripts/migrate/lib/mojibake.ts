/**
 * Mojibake repair for the legacy Geology.mn MySQL dump.
 *
 * Story of the bytes:
 *   1. The app wrote UTF-8-encoded Mongolian text into latin1-declared
 *      columns (so bytes went in verbatim, no conversion at write time).
 *   2. phpMyAdmin dumped those columns "as UTF-8", which meant each raw
 *      byte was reinterpreted via MySQL's "latin1" charset (= Windows-1252
 *      for defined slots, ISO-8859-1 passthrough for the five undefined
 *      slots 0x81 / 0x8D / 0x8F / 0x90 / 0x9D) and emitted as the
 *      corresponding UTF-8 code point.
 *   3. So a stored byte `0xD0` became the codepoint U+00D0 "Ð", a byte
 *      `0x9C` became U+0153 "œ", a byte `0x8D` became U+008D, etc.
 *
 * Repair: reverse step 2 (codepoints → raw bytes via a Win1252-with-passthrough
 * table), then decode those bytes as UTF-8.
 *
 * We apply the repair only when it yields *more* Cyrillic than the input,
 * so already-clean rows pass through untouched.
 */

/** Unicode codepoints that Windows-1252 maps into 0x80..0x9F. */
const WIN1252_SPECIALS: Record<number, number> = {
  0x20ac: 0x80, // €
  0x201a: 0x82, // ‚
  0x0192: 0x83, // ƒ
  0x201e: 0x84, // „
  0x2026: 0x85, // …
  0x2020: 0x86, // †
  0x2021: 0x87, // ‡
  0x02c6: 0x88, // ˆ
  0x2030: 0x89, // ‰
  0x0160: 0x8a, // Š
  0x2039: 0x8b, // ‹
  0x0152: 0x8c, // Œ
  0x017d: 0x8e, // Ž
  0x2018: 0x91, // '
  0x2019: 0x92, // '
  0x201c: 0x93, // "
  0x201d: 0x94, // "
  0x2022: 0x95, // •
  0x2013: 0x96, // –
  0x2014: 0x97, // —
  0x02dc: 0x98, // ˜
  0x2122: 0x99, // ™
  0x0161: 0x9a, // š
  0x203a: 0x9b, // ›
  0x0153: 0x9c, // œ
  0x017e: 0x9e, // ž
  0x0178: 0x9f, // Ÿ
};

/** Encode a string as "MySQL-latin1" bytes. Returns null if any char is
 *  outside the encoding's reversible range. */
function toMysqlLatin1(s: string): Buffer | null {
  const out: number[] = [];
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if (cp < 0x80) {
      out.push(cp);
    } else if (cp <= 0xff) {
      // ISO-8859-1 direct mapping (covers the 5 undefined Win1252 slots
      // 0x81 / 0x8D / 0x8F / 0x90 / 0x9D and the regular 0xA0..0xFF).
      out.push(cp);
    } else if (cp in WIN1252_SPECIALS) {
      out.push(WIN1252_SPECIALS[cp]!);
    } else {
      return null;
    }
  }
  return Buffer.from(out);
}

function cyrillicCount(s: string): number {
  let n = 0;
  for (const ch of s) {
    const code = ch.codePointAt(0)!;
    if (code >= 0x0400 && code <= 0x04ff) n++;
  }
  return n;
}

/** Try to repair mojibake. Falls back to the original if repair would make
 *  things worse (e.g. the input was already clean Cyrillic). */
export function repairMongolianText(input: string): string {
  if (!input) return input;

  // Fast path: ASCII-only → nothing to repair.
  let hasHighBit = false;
  for (let i = 0; i < input.length; i++) {
    if (input.charCodeAt(i) > 0x7f) {
      hasHighBit = true;
      break;
    }
  }
  if (!hasHighBit) return input;

  const bytes = toMysqlLatin1(input);
  if (!bytes) return input;

  const repaired = bytes.toString("utf-8");

  // Bail if the decode produced replacement characters (invalid UTF-8).
  if (repaired.includes("�")) return input;

  // Keep repair only if it yielded more Cyrillic than the original.
  // (An already-clean Cyrillic string will fail to encode to latin1 at all
  // because of the 0x0400..0x04FF codepoints, so we never reach this line.
  // The check is here to catch weird mixed inputs.)
  const origCyrillic = cyrillicCount(input);
  const newCyrillic = cyrillicCount(repaired);
  if (newCyrillic > origCyrillic) return repaired;

  return input;
}
