"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { uploadMedia } from "@/lib/admin/media-actions";

export function MediaUploader() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  return (
    <form
      className="flex flex-col gap-3 md:flex-row md:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        setOk(null);
        const form = e.currentTarget;
        const formData = new FormData(form);
        startTransition(async () => {
          const res = await uploadMedia(formData);
          if (!res.ok) {
            setError(res.message);
            return;
          }
          form.reset();
          setOk(res.url);
          router.refresh();
        });
      }}
    >
      <label className="flex-1">
        <span className="block font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
          File (max 25 MB)
        </span>
        <input
          type="file"
          name="file"
          accept="image/*,application/pdf"
          required
          className="mt-1 w-full border border-[color:var(--admin-rule)] bg-[color:var(--admin-bg)] px-3 py-2 text-sm text-[color:var(--admin-text)] file:mr-3 file:border-0 file:bg-[color:var(--admin-raised)] file:px-3 file:py-1 file:text-[11px] file:uppercase file:tracking-widest file:text-[color:var(--admin-muted)]"
        />
      </label>
      <label className="flex-1">
        <span className="block font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
          Caption (optional)
        </span>
        <input
          type="text"
          name="caption"
          className="mt-1 w-full border border-[color:var(--admin-rule)] bg-[color:var(--admin-bg)] px-3 py-2 text-[color:var(--admin-text)] outline-none focus:border-[color:var(--admin-accent)]"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="bg-[color:var(--admin-accent)] px-4 py-2 font-[family-name:var(--font-ui)] text-[12px] font-semibold uppercase tracking-widest text-[color:var(--admin-surface)] transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Uploading…" : "Upload"}
      </button>
      {error ? (
        <div className="w-full border-l-2 border-[#8a4a2e] pl-3 text-sm text-[#d69a76]">
          {error}
        </div>
      ) : null}
      {ok ? (
        <div className="w-full border-l-2 border-[#5a6b3a] pl-3 text-sm text-[color:var(--admin-muted)]">
          Uploaded →{" "}
          <span className="font-[family-name:var(--font-mono)] text-[color:var(--admin-accent)]">
            {ok}
          </span>
        </div>
      ) : null}
    </form>
  );
}
