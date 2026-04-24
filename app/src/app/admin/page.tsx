import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  articles,
  comments,
  forumPosts,
  minerals,
  top10Items,
  users,
} from "@/db/schema";
import { auth } from "@/auth";

async function counts() {
  const rows = (await db.execute(sql`
    select
      (select count(*)::int from ${articles}) as articles,
      (select count(*)::int from ${minerals}) as minerals,
      (select count(*)::int from ${top10Items} where status = 'pending') as top10_pending,
      (select count(*)::int from ${comments} where is_approved = false) as comments_pending,
      (select count(*)::int from ${users}) as users,
      (select count(*)::int from ${forumPosts}) as forum_posts
  `)) as unknown as Array<{
    articles: number;
    minerals: number;
    top10_pending: number;
    comments_pending: number;
    users: number;
    forum_posts: number;
  }>;
  return rows[0]!;
}

export default async function AdminOverview() {
  const session = await auth();
  const c = await counts();
  const greetingName = session?.user?.name?.split(" ")[0] ?? "there";

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const KPIS = [
    { label: "Articles", value: c.articles },
    { label: "Minerals", value: c.minerals },
    { label: "Users", value: c.users },
    { label: "Forum posts", value: c.forum_posts },
    {
      label: "Top 10 pending",
      value: c.top10_pending,
      accent: c.top10_pending > 0,
    },
    {
      label: "Comments pending",
      value: c.comments_pending,
      accent: c.comments_pending > 0,
    },
  ];

  return (
    <>
      <header className="mb-12">
        <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium text-[color:var(--admin-text)]">
          {greeting}, {greetingName}.
        </h1>
        <p className="mt-2 font-[family-name:var(--font-display)] text-lg text-[color:var(--admin-muted)]">
          Welcome back to the editorial console.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-px bg-[color:var(--admin-rule)] md:grid-cols-3">
        {KPIS.map((k) => (
          <div
            key={k.label}
            className="bg-[color:var(--admin-surface)] px-6 py-5"
          >
            <div className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
              {k.label}
            </div>
            <div
              className={`mt-2 font-[family-name:var(--font-display)] text-4xl font-medium tabular-nums ${
                k.accent
                  ? "text-[color:var(--admin-accent)]"
                  : "text-[color:var(--admin-text)]"
              }`}
            >
              {k.value}
            </div>
          </div>
        ))}
      </section>

      <section className="mt-12">
        <h2 className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
          Quick actions
        </h2>
        <ul className="mt-4 space-y-1 font-[family-name:var(--font-display)] text-lg">
          <li>
            <a
              href="/admin/articles/new"
              className="text-[color:var(--admin-text)] underline-offset-4 hover:underline"
            >
              Write a new article →
            </a>
          </li>
          <li>
            <a
              href="/admin/top10"
              className="text-[color:var(--admin-text)] underline-offset-4 hover:underline"
            >
              Review this week's Top 10 →
            </a>
          </li>
          <li>
            <a
              href="/admin/comments"
              className="text-[color:var(--admin-text)] underline-offset-4 hover:underline"
            >
              Moderate comments →
            </a>
          </li>
        </ul>
      </section>
    </>
  );
}
