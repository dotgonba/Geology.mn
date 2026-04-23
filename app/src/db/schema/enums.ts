import { pgEnum } from "drizzle-orm/pg-core";

/** Supported content languages. Matches /en and /mn route prefixes. */
export const localeEnum = pgEnum("locale", ["en", "mn"]);

/** Closed category taxonomy (matches the 7 design-token accent colors). */
export const categoryEnum = pgEnum("category", [
  "volcanism",
  "seismology",
  "paleontology",
  "mineralogy",
  "climate",
  "tectonics",
  "hydrology",
]);

/** Editorial type for articles. */
export const articleTypeEnum = pgEnum("article_type", [
  "news",
  "longform",
  "gallery",
  "paper",
  "field_report",
]);

/** Publication state. Public queries filter status='published' AND published_at <= now(). */
export const publishStatusEnum = pgEnum("publish_status", [
  "draft",
  "published",
  "archived",
]);

/** User authorization tiers. */
export const userRoleEnum = pgEnum("user_role", [
  "reader",
  "contributor",
  "editor",
  "admin",
]);

/** Mineral subtype (covers legacy minerals/rocks/studies). */
export const mineralSubtypeEnum = pgEnum("mineral_subtype", [
  "mineral",
  "rock",
  "study",
]);

/** Top 10 approval state. */
export const top10StatusEnum = pgEnum("top10_status", [
  "pending",
  "approved",
  "rejected",
]);
