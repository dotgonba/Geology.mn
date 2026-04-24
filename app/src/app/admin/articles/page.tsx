import Link from "next/link";
import { fetchAdminArticles } from "@/lib/admin/articles";

export default async function AdminArticlesIndex() {
  const rows = await fetchAdminArticles(300);

  const fmt = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <>
      <header className="mb-8 flex items-end justify-between">
        <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium">
          Articles
        </h1>
        <Link
          href="/admin/articles/new"
          className="border border-[color:var(--admin-accent)] px-4 py-2 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[color:var(--admin-accent)] transition-colors hover:bg-[color:var(--admin-accent)] hover:text-[color:var(--admin-surface)]"
        >
          + New article
        </Link>
      </header>

      <div className="border border-[color:var(--admin-rule)]">
        <div className="grid grid-cols-[60px_80px_1fr_140px_100px_120px] gap-4 border-b border-[color:var(--admin-rule)] px-4 py-3 font-[family-name:var(--font-ui)] text-[10px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
          <span>lang</span>
          <span>status</span>
          <span>title</span>
          <span>category</span>
          <span>type</span>
          <span>published</span>
        </div>
        <ul>
          {rows.map((r) => (
            <li
              key={r.translationId}
              className="border-b border-[color:var(--admin-rule)] last:border-b-0"
            >
              <Link
                href={`/admin/articles/${r.translationId}/edit`}
                className="grid grid-cols-[60px_80px_1fr_140px_100px_120px] items-center gap-4 px-4 py-3 transition-colors hover:bg-[color:var(--admin-raised)]"
              >
                <span className="font-[family-name:var(--font-mono)] text-xs uppercase text-[color:var(--admin-muted)]">
                  {r.locale}
                </span>
                <span
                  className={`font-[family-name:var(--font-mono)] text-xs uppercase ${
                    r.status === "published"
                      ? "text-[color:var(--admin-accent)]"
                      : "text-[color:var(--admin-muted)]"
                  }`}
                >
                  {r.status}
                </span>
                <span className="truncate font-[family-name:var(--font-display)] text-base text-[color:var(--admin-text)]">
                  {r.title}
                </span>
                <span className="text-sm text-[color:var(--admin-muted)]">
                  {r.category ?? "—"}
                </span>
                <span className="text-sm text-[color:var(--admin-muted)]">
                  {r.type}
                </span>
                <span className="text-sm tabular-nums text-[color:var(--admin-muted)]">
                  {fmt.format(r.publishedAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-4 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[color:var(--admin-muted)]">
        {rows.length} rows · click to edit
      </p>
    </>
  );
}
