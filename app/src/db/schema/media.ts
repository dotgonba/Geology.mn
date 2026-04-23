import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * Media — both legacy images (served from /public/legacy/) and new uploads
 * (served from Vercel Blob in Phase 3). The `source` column says which.
 */
export const galleries = pgTable(
  "galleries",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    titleEn: text("title_en"),
    titleMn: text("title_mn"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    legacyId: text("legacy_id"),
  },
  (t) => [
    uniqueIndex("galleries_slug_idx").on(t.slug),
    uniqueIndex("galleries_legacy_id_idx").on(t.legacyId),
  ],
);

export const media = pgTable(
  "media",
  {
    id: serial("id").primaryKey(),
    source: text("source").notNull(), // 'legacy' | 'blob'
    url: text("url").notNull(),
    thumbUrl: text("thumb_url"),
    captionEn: text("caption_en"),
    captionMn: text("caption_mn"),
    galleryId: integer("gallery_id").references(() => galleries.id, {
      onDelete: "set null",
    }),
    uploadedBy: integer("uploaded_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    legacyId: text("legacy_id"),
  },
  (t) => [
    index("media_gallery_idx").on(t.galleryId),
    uniqueIndex("media_legacy_id_idx").on(t.legacyId),
  ],
);

export type Media = typeof media.$inferSelect;
export type Gallery = typeof galleries.$inferSelect;
