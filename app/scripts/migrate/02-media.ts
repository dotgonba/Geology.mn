/* eslint-disable no-console */
/**
 * Migration 02 — copy legacy media files into /public/legacy/.
 *
 * Running scope (extended across sub-phases; idempotent):
 *   Phase 1a: upload/news/, root loose images, erdes/
 *   Phase 1b: upload/glossary/, upload/Petrography/
 *   (Forum avatars + smileys deliberately skipped — not worth the bytes.)
 *
 * Idempotent: skip if destination already exists with matching size.
 * Quality filter: skip files with 0 bytes (broken uploads).
 */
import fs from "node:fs/promises";
import type { Dirent } from "node:fs";
import path from "node:path";
import { APP_LEGACY_MEDIA, LEGACY_PUBLIC_HTML } from "./lib/paths";

type CopyStats = { copied: number; skipped: number; tooSmall: number };

const IMAGE_EXTS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".svg",
]);

async function fileExistsSameSize(
  src: string,
  dest: string,
): Promise<boolean> {
  try {
    const [s, d] = await Promise.all([fs.stat(src), fs.stat(dest)]);
    return s.size === d.size;
  } catch {
    return false;
  }
}

async function copyFile(src: string, dest: string, stats: CopyStats) {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  if (await fileExistsSameSize(src, dest)) {
    stats.skipped++;
    return;
  }
  const s = await fs.stat(src);
  if (s.size < 64) {
    // Too small to be a real image. Common pattern: broken uploads that
    // got saved as 0-byte or HTML-error-page files.
    stats.tooSmall++;
    return;
  }
  await fs.copyFile(src, dest);
  stats.copied++;
}

async function copyDirRecursive(
  srcDir: string,
  destDir: string,
  filter: (name: string) => boolean,
  stats: CopyStats,
) {
  let entries: Dirent[];
  try {
    entries = (await fs.readdir(srcDir, { withFileTypes: true })) as Dirent[];
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return;
    throw e;
  }
  for (const entry of entries) {
    const src = path.join(srcDir, entry.name);
    const dest = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDirRecursive(src, dest, filter, stats);
    } else if (entry.isFile() && filter(entry.name)) {
      await copyFile(src, dest, stats);
    }
  }
}

async function copyRootLooseImages(stats: CopyStats) {
  const entries = (await fs.readdir(LEGACY_PUBLIC_HTML, {
    withFileTypes: true,
  })) as Dirent[];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) continue;
    const src = path.join(LEGACY_PUBLIC_HTML, entry.name);
    const dest = path.join(APP_LEGACY_MEDIA, entry.name);
    await copyFile(src, dest, stats);
  }
}

async function main() {
  console.log(`Source: ${LEGACY_PUBLIC_HTML}`);
  console.log(`Dest:   ${APP_LEGACY_MEDIA}\n`);

  const stats: CopyStats = { copied: 0, skipped: 0, tooSmall: 0 };

  // 1. upload/news/ — news article heroes + inline images
  console.log("Copying upload/news/ ...");
  await copyDirRecursive(
    path.join(LEGACY_PUBLIC_HTML, "upload", "news"),
    path.join(APP_LEGACY_MEDIA, "upload", "news"),
    (name) => IMAGE_EXTS.has(path.extname(name).toLowerCase()),
    stats,
  );

  // 2. Root-level loose images (mineral/rock photos referenced as /foo.jpg)
  console.log("Copying root-level loose images ...");
  await copyRootLooseImages(stats);

  // 3. erdes/ — older mineral page photos
  console.log("Copying erdes/ ...");
  await copyDirRecursive(
    path.join(LEGACY_PUBLIC_HTML, "erdes"),
    path.join(APP_LEGACY_MEDIA, "erdes"),
    (name) => IMAGE_EXTS.has(path.extname(name).toLowerCase()),
    stats,
  );

  // 4. upload/glossary/ — glossary term photos
  console.log("Copying upload/glossary/ ...");
  await copyDirRecursive(
    path.join(LEGACY_PUBLIC_HTML, "upload", "glossary"),
    path.join(APP_LEGACY_MEDIA, "upload", "glossary"),
    (name) => IMAGE_EXTS.has(path.extname(name).toLowerCase()),
    stats,
  );

  // 5. upload/Petrography/ — mineral/rock page photos
  console.log("Copying upload/Petrography/ ...");
  await copyDirRecursive(
    path.join(LEGACY_PUBLIC_HTML, "upload", "Petrography"),
    path.join(APP_LEGACY_MEDIA, "upload", "Petrography"),
    (name) => IMAGE_EXTS.has(path.extname(name).toLowerCase()),
    stats,
  );

  // 6. Everything else under upload/ — recursive. Skips non-image files,
  //    so the huge PhysicalGeology PowerPoint HTML bits get included only
  //    for their images and the markup gets ignored.
  console.log("Copying upload/ (recursive, images only)...");
  await copyDirRecursive(
    path.join(LEGACY_PUBLIC_HTML, "upload"),
    path.join(APP_LEGACY_MEDIA, "upload"),
    (name) => IMAGE_EXTS.has(path.extname(name).toLowerCase()),
    stats,
  );

  // 7. Geyser/ — inline article figures
  console.log("Copying Geyser/ ...");
  await copyDirRecursive(
    path.join(LEGACY_PUBLIC_HTML, "Geyser"),
    path.join(APP_LEGACY_MEDIA, "Geyser"),
    (name) => IMAGE_EXTS.has(path.extname(name).toLowerCase()),
    stats,
  );

  console.log(`\n✓ copied:    ${stats.copied}`);
  console.log(`  skipped:   ${stats.skipped} (already present)`);
  console.log(`  too small: ${stats.tooSmall}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
