"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addTop10Url } from "@/lib/admin/top10-actions";

export function AddUrlForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="flex items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const data = new FormData(e.currentTarget);
        const url = String(data.get("url") ?? "");
        const form = e.currentTarget;
        startTransition(async () => {
          const res = await addTop10Url(url);
          if (!res.ok) {
            setError(res.message);
            return;
          }
          form.reset();
          router.push(`/admin/top10/${res.id}`);
        });
      }}
    >
      <label className="flex-1">
        <span className="block font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
          Paste a URL to add to this week's queue
        </span>
        <input
          type="url"
          name="url"
          placeholder="https://..."
          required
          className="mt-1 w-full border border-[color:var(--admin-rule)] bg-[color:var(--admin-bg)] px-3 py-2 text-[color:var(--admin-text)] outline-none focus:border-[color:var(--admin-accent)]"
        />
        {error ? (
          <div className="mt-2 text-xs text-[#d69a76]">{error}</div>
        ) : null}
      </label>
      <button
        type="submit"
        disabled={pending}
        className="bg-[color:var(--admin-accent)] px-4 py-2 font-[family-name:var(--font-ui)] text-[12px] font-semibold uppercase tracking-widest text-[color:var(--admin-surface)] transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Fetching…" : "Add"}
      </button>
    </form>
  );
}
