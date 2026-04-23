import "server-only";

const dictionaries = {
  en: () => import("./en.json").then((m) => m.default),
  mn: () => import("./mn.json").then((m) => m.default),
} as const;

export const LOCALES = Object.keys(dictionaries) as readonly Locale[];
export const DEFAULT_LOCALE: Locale = "en";

export type Locale = keyof typeof dictionaries;
export type Dictionary = Awaited<ReturnType<(typeof dictionaries)[Locale]>>;

export const hasLocale = (value: string): value is Locale =>
  value in dictionaries;

export const getDictionary = async (locale: Locale): Promise<Dictionary> =>
  dictionaries[locale]();
