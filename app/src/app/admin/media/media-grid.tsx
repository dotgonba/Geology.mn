"use client";

import { useTransition } from "react";
import { deleteMedia } from "@/lib/admin/media-actions";

type Item = {
  id: number;
  source: string;
  url: string;
  captionEn: string | null;
  captionMn: string | null;
  createdAt: Date;
};

const FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function MediaGrid({ items }: { items: Item[] }) {
  const [pending, startTransition] = useTransition();

  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {items.map((it) => (
        <li
          key={it.id}
          className="group relative overflow-hidden border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)]"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[color:var(--admin-raised)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={it.url}
              alt={it.captionEn ?? ""}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="p-3">
            <div className="truncate font-[family-name:var(--font-mono)] text-[11px] text-[color:var(--admin-muted)]">
              {it.captionEn ?? it.captionMn ?? it.url.split("/").pop()}
            </div>
            <div className="mt-1 flex items-center justify-between font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[color:var(--admin-muted)]">
              <span>{it.source}</span>
              <span>{FMT.format(it.createdAt)}</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(it.url);
                }}
                className="border border-[color:var(--admin-rule)] px-2 py-0.5 text-[10px] uppercase tracking-widest text-[color:var(--admin-muted)] hover:border-[color:var(--admin-accent)] hover:text-[color:var(--admin-text)]"
              >
                copy url
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!confirm("Delete this file?")) return;
                  startTransition(async () => deleteMedia(it.id));
                }}
                className="ml-auto border border-[#8a4a2e] px-2 py-0.5 text-[10px] uppercase tracking-widest text-[#d69a76] hover:bg-[#8a4a2e] hover:text-[color:var(--admin-text)]"
              >
                delete
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
