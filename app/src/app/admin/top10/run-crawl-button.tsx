"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Report = {
  ok: boolean;
  fetched?: number;
  scored?: number;
  inserted?: number;
  skipped_duplicate?: number;
  skipped_low_score?: number;
  week?: string;
  error?: string;
};

export function RunCrawlButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [report, setReport] = useState<Report | null>(null);

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setReport(null);
          startTransition(async () => {
            try {
              const res = await fetch("/api/cron/top10?manual=1", {
                method: "GET",
              });
              const data = (await res.json()) as Report;
              setReport(data);
              if (data.ok) router.refresh();
            } catch (err) {
              setReport({ ok: false, error: (err as Error).message });
            }
          });
        }}
        className="border border-[color:var(--admin-accent)] px-4 py-2 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[color:var(--admin-accent)] transition-colors hover:bg-[color:var(--admin-accent)] hover:text-[color:var(--admin-surface)] disabled:opacity-50"
      >
        {pending ? "Crawling…" : "Run crawl now"}
      </button>
      {report ? (
        <div
          className={`mt-3 border-l-2 pl-3 text-sm ${
            report.ok
              ? "border-[#5a6b3a] text-[#8aa85a]"
              : "border-[#8a4a2e] text-[#d69a76]"
          }`}
        >
          {report.ok ? (
            <>
              Inserted {report.inserted} new candidates into {report.week}.
              Fetched {report.fetched}, {report.skipped_duplicate} duplicates,{" "}
              {report.skipped_low_score} below score threshold.
            </>
          ) : (
            <>Failed: {report.error}</>
          )}
        </div>
      ) : null}
    </div>
  );
}
