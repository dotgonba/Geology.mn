import path from "node:path";

/** Absolute path to the legacy MySQL dump. */
export const DUMP_PATH = path.resolve(
  process.cwd(),
  "..",
  "wetransfer_geology-mn-backup-file-db_2026-04-19_2358",
  "geos_db.sql",
);

/** Absolute path to the legacy public_html root (source of images/PDFs). */
export const LEGACY_PUBLIC_HTML = path.resolve(
  process.cwd(),
  "..",
  "wetransfer_geology-mn-backup-file-db_2026-04-19_2358",
  "public_htmlwww",
  "public_html",
);

/** Absolute path to where we copy legacy media (served at /legacy/...). */
export const APP_LEGACY_MEDIA = path.resolve(
  process.cwd(),
  "public",
  "legacy",
);
