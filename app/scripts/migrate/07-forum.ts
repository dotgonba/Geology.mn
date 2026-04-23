/* eslint-disable no-console */
/**
 * Migration 07 — forum.
 *
 * Sections (srcms_forum_buleg, 26 rows) → forum_sections: all kept.
 *
 * Threads + posts (srcms_forum_bichleg, 54,000 rows) → forum_threads +
 * forum_posts with an aggressive filter:
 *
 *   1. Drop posts whose author isn't among our migrated users. The 2010
 *      post count spiked to ~53k from <50 never-registered-properly author
 *      IDs — all spam. Only ~120 posts come from our 58 migrated users.
 *   2. Drop posts whose body matches spam keywords (viagra / casino / etc).
 *   3. Group surviving posts by legacy `sedev_id` (thread id). Each group
 *      becomes one forum_thread whose head is the earliest post and whose
 *      title is that post's `garchig`.
 *   4. Orphans (posts with sedev_id not present among surviving posts)
 *      become single-post threads.
 */

import { eq, sql as drizzleSql } from "drizzle-orm";
import { streamDumpRows } from "./lib/sql-dump";
import { repairMongolianText } from "./lib/mojibake";
import { rewriteImagePaths } from "./lib/rewrite-html";
import { slugify, withSuffix } from "./lib/slug";
import { DUMP_PATH } from "./lib/paths";
import { closeDb, db, schema } from "./lib/db";

const SPAM_RE = /\b(viagra|casino|loan|crypto|bitcoin|forex|\$\d|escort|porn|replica|pharmacy)\b/i;

async function loadMigratedUserLookup(): Promise<Map<number, number>> {
  const rows = (await db.execute(drizzleSql`
    select id, legacy_id from users
    where legacy_id like 'srcms_users:%'
  `)) as unknown as Array<{ id: number; legacy_id: string }>;
  const out = new Map<number, number>();
  for (const r of rows) {
    const legacyNum = Number(r.legacy_id.split(":")[1]);
    if (!Number.isNaN(legacyNum)) out.set(legacyNum, r.id);
  }
  return out;
}

async function migrateSections(): Promise<Map<number, number>> {
  console.log("Migrating forum sections...");
  const out = new Map<number, number>();

  // Pre-load existing slugs so re-runs don't collide.
  const taken = new Set<string>();
  const existingRows = await db
    .select({ slug: schema.forumSections.slug })
    .from(schema.forumSections);
  for (const r of existingRows) taken.add(r.slug);

  const claim = (base: string) => {
    let slug = base;
    let i = 1;
    while (taken.has(slug)) {
      i++;
      slug = withSuffix(base, i);
      if (i > 200) throw new Error(`section slug exhausted for ${base}`);
    }
    taken.add(slug);
    return slug;
  };

  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_forum_buleg"])) {
    const legacyId = `srcms_forum_buleg:${row.id}`;
    const name = repairMongolianText(String(row.ner ?? "")).trim();
    const desc = repairMongolianText(String(row.tailbar ?? "")).trim() || null;
    if (!name) continue;

    const existing = await db
      .select({ id: schema.forumSections.id })
      .from(schema.forumSections)
      .where(eq(schema.forumSections.legacyId, legacyId))
      .limit(1);
    if (existing.length) {
      out.set(Number(row.id), existing[0]!.id);
      continue;
    }

    const slug = claim(slugify(name, `section-${row.id}`));
    const [inserted] = await db
      .insert(schema.forumSections)
      .values({
        slug,
        title: name,
        description: desc,
        position: Number(row.buleg_sort) || 0,
        legacyId,
      })
      .returning({ id: schema.forumSections.id });
    out.set(Number(row.id), inserted!.id);
  }
  console.log(`  ${out.size} sections ready.`);
  return out;
}

type KeepPost = {
  legacyPostId: number;
  legacySedevId: number;
  legacySectionId: number;
  legacyAuthorId: number;
  title: string;
  body: string;
  createdAt: Date;
};

async function collectKeepPosts(
  migratedUsers: Map<number, number>,
): Promise<KeepPost[]> {
  const keep: KeepPost[] = [];
  let seen = 0;
  let droppedAuthor = 0;
  let droppedSpam = 0;
  let droppedEmpty = 0;

  for await (const { row } of streamDumpRows(DUMP_PATH, ["srcms_forum_bichleg"])) {
    seen++;
    const authorLegacy = Number(row.bichsen_hun) || 0;
    if (!migratedUsers.has(authorLegacy)) {
      droppedAuthor++;
      continue;
    }
    const bodyRaw = repairMongolianText(String(row.message ?? ""));
    if (!bodyRaw.trim()) {
      droppedEmpty++;
      continue;
    }
    if (SPAM_RE.test(bodyRaw)) {
      droppedSpam++;
      continue;
    }
    const title = repairMongolianText(String(row.garchig ?? "")).trim() || "(untitled)";
    const ts = Number(row.onsar) || 0;
    const createdAt = ts ? new Date(ts * 1000) : new Date("2010-01-01T00:00:00Z");
    keep.push({
      legacyPostId: Number(row.id),
      legacySedevId: Number(row.sedev_id) || Number(row.id),
      legacySectionId: Number(row.buleg_id) || 0,
      legacyAuthorId: authorLegacy,
      title,
      body: rewriteImagePaths(bodyRaw),
      createdAt,
    });
  }

  console.log(
    `  posts seen=${seen} kept=${keep.length} dropped_author=${droppedAuthor} ` +
      `dropped_spam=${droppedSpam} dropped_empty=${droppedEmpty}`,
  );
  return keep;
}

async function main() {
  const sectionMap = await migrateSections();
  const userMap = await loadMigratedUserLookup();
  console.log(`migrated users looked up: ${userMap.size}`);

  const keep = await collectKeepPosts(userMap);
  if (!keep.length) {
    console.log("No posts to migrate. Done.");
    return;
  }

  // Group by legacy sedev_id. Each group becomes one thread.
  const byThread = new Map<number, KeepPost[]>();
  for (const p of keep) {
    const arr = byThread.get(p.legacySedevId) ?? [];
    arr.push(p);
    byThread.set(p.legacySedevId, arr);
  }
  // Sort each group by createdAt so the earliest is the head.
  for (const [, arr] of byThread) arr.sort((a, b) => +a.createdAt - +b.createdAt);

  console.log(`\nbuilding ${byThread.size} threads from ${keep.length} posts...`);
  let threadsCreated = 0;
  let postsCreated = 0;

  for (const [sedevId, group] of byThread) {
    const head = group[0]!;
    const sectionId = sectionMap.get(head.legacySectionId);
    if (!sectionId) continue; // section was skipped; drop the thread

    const threadLegacyId = `srcms_forum_thread:${sedevId}`;
    const existing = await db
      .select({ id: schema.forumThreads.id })
      .from(schema.forumThreads)
      .where(eq(schema.forumThreads.legacyId, threadLegacyId))
      .limit(1);

    let threadId: number;
    if (existing.length) {
      threadId = existing[0]!.id;
    } else {
      const [inserted] = await db
        .insert(schema.forumThreads)
        .values({
          sectionId,
          authorId: userMap.get(head.legacyAuthorId) ?? null,
          title: head.title,
          createdAt: head.createdAt,
          lastPostAt: group[group.length - 1]!.createdAt,
          legacyId: threadLegacyId,
        })
        .returning({ id: schema.forumThreads.id });
      threadId = inserted!.id;
      threadsCreated++;
    }

    for (const p of group) {
      const postLegacyId = `srcms_forum_post:${p.legacyPostId}`;
      const existingPost = await db
        .select({ id: schema.forumPosts.id })
        .from(schema.forumPosts)
        .where(eq(schema.forumPosts.legacyId, postLegacyId))
        .limit(1);
      if (existingPost.length) continue;

      await db.insert(schema.forumPosts).values({
        threadId,
        authorId: userMap.get(p.legacyAuthorId) ?? null,
        body: p.body,
        createdAt: p.createdAt,
        legacyId: postLegacyId,
      });
      postsCreated++;
    }
  }

  console.log(`\n✓ threads created: ${threadsCreated}`);
  console.log(`  posts   created: ${postsCreated}`);
}

main()
  .then(() => closeDb())
  .catch(async (e) => {
    console.error(e);
    await closeDb();
    process.exit(1);
  });
