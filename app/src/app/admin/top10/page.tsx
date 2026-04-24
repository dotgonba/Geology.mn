import Link from "next/link";
import { fetchTop10AllWeeks, isoWeek } from "@/lib/admin/top10";
import { AddUrlForm } from "./add-url-form";
import { RunCrawlButton } from "./run-crawl-button";
import { StatusBadge } from "./status-badge";

export default async function AdminTop10Page() {
  const items = await fetchTop10AllWeeks(60);
  const thisWeek = isoWeek();

  // Group by week
  const byWeek = new Map<string, typeof items>();
  for (const it of items) {
    const arr = byWeek.get(it.weekOf) ?? [];
    arr.push(it);
    byWeek.set(it.weekOf, arr);
  }
  const weeks = [...byWeek.keys()].sort().reverse();

  return (
    <>
      <header className="mb-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium">
          Top 10 · this week
        </h1>
        <p className="mt-2 font-[family-name:var(--font-mono)] text-xs uppercase tracking-widest text-[color:var(--admin-muted)]">
          {thisWeek}
        </p>
      </header>

      <section className="mb-6 border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] p-5">
        <AddUrlForm />
      </section>

      <section className="mb-12 border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] p-5">
        <div className="mb-3 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
          Auto-crawler — pulls 18 sources (USGS, NASA, NOAA, ESA, Smithsonian,
          BGS, Nature, AGU Eos, Geol. Soc. London, Phys.org, ScienceDaily,
          LiveScience, New Scientist, plus Google News aggregators). Scores
          each entry by keyword relevance + freshness, then seeds this week's
          queue with up to 15 new candidates.
        </div>
        <RunCrawlButton />
      </section>

      {weeks.length === 0 ? (
        <p className="text-[color:var(--admin-muted)]">
          No Top 10 items yet. Paste a URL above to create the first one.
        </p>
      ) : (
        weeks.map((week) => {
          const rows = byWeek.get(week)!;
          const approved = rows.filter((r) => r.status === "approved").length;
          const pending = rows.filter((r) => r.status === "pending").length;
          return (
            <section key={week} className="mb-10">
              <div className="mb-3 flex items-baseline justify-between border-b border-[color:var(--admin-rule)] pb-2">
                <h2 className="font-[family-name:var(--font-display)] text-xl italic text-[color:var(--admin-text)]">
                  {week}
                  {week === thisWeek ? (
                    <span className="ml-3 font-[family-name:var(--font-mono)] text-xs uppercase text-[color:var(--admin-accent)]">
                      current
                    </span>
                  ) : null}
                </h2>
                <span className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-widest text-[color:var(--admin-muted)]">
                  {approved} approved · {pending} pending · {rows.length} total
                </span>
              </div>
              <ul>
                {rows.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center gap-4 border-b border-[color:var(--admin-rule)] px-2 py-3 last:border-b-0"
                  >
                    <span className="w-8 shrink-0 text-right font-[family-name:var(--font-mono)] text-sm tabular-nums text-[color:var(--admin-muted)]">
                      {String(r.rank).padStart(2, "0")}
                    </span>
                    <StatusBadge status={r.status} />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/top10/${r.id}`}
                        className="block truncate font-[family-name:var(--font-display)] text-base text-[color:var(--admin-text)] transition-colors hover:text-[color:var(--admin-accent)]"
                      >
                        {r.titleEn}
                      </Link>
                      <div className="text-xs text-[color:var(--admin-muted)]">
                        {r.source}
                        {r.sourceLocation ? ` · ${r.sourceLocation}` : ""}
                        {r.category ? ` · ${r.category}` : ""}
                      </div>
                    </div>
                    <a
                      href={r.externalUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="shrink-0 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-widest text-[color:var(--admin-muted)] hover:text-[color:var(--admin-accent)]"
                    >
                      source ↗
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </>
  );
}
