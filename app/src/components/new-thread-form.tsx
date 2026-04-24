"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Locale } from "@/app/[locale]/dictionaries";
import { createThread } from "@/lib/forum-actions";

type Props = {
  locale: Locale;
  sectionSlug: string;
  signedIn: boolean;
};

export function NewThreadForm({ locale, sectionSlug, signedIn }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!signedIn) {
    return (
      <div className="border border-[color:var(--rule-soft)] bg-parchment-soft px-4 py-3 text-sm text-ink-muted">
        <Link
          href={`/${locale}/sign-in?next=/${locale}/forum/${sectionSlug}`}
          className="text-ink underline underline-offset-4 hover:text-brass-deep"
        >
          {locale === "mn" ? "Нэвтэрч" : "Sign in"}
        </Link>{" "}
        {locale === "mn"
          ? "шинэ сэдэв эхлүүлнэ үү."
          : "to start a new thread."}
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full border border-ink bg-transparent px-4 py-3 text-left font-[family-name:var(--font-ui)] text-sm text-ink transition-colors hover:bg-ink hover:text-parchment"
      >
        {locale === "mn" ? "+ Шинэ сэдэв эхлүүлэх" : "+ Start a new thread"}
      </button>
    );
  }

  return (
    <form
      className="space-y-3 border border-ink bg-parchment-soft p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const data = new FormData(e.currentTarget);
        const title = String(data.get("title") ?? "");
        const body = String(data.get("body") ?? "");
        startTransition(async () => {
          const res = await createThread(sectionSlug, title, body, locale);
          if (!res.ok) {
            setError(res.message);
            return;
          }
          router.push(res.redirectTo);
        });
      }}
    >
      <input
        type="text"
        name="title"
        required
        minLength={4}
        maxLength={140}
        placeholder={locale === "mn" ? "Сэдвийн гарчиг…" : "Thread title…"}
        className="w-full border-b border-ink bg-transparent py-2 font-[family-name:var(--font-display)] text-xl italic text-ink outline-none focus:border-brass"
      />
      <textarea
        name="body"
        required
        minLength={10}
        maxLength={10000}
        rows={6}
        placeholder={
          locale === "mn"
            ? "Таны анхны бичлэг…"
            : "Your opening post…"
        }
        className="w-full border border-[color:var(--rule-soft)] bg-parchment px-3 py-2 font-[family-name:var(--font-display)] text-base text-ink outline-none focus:border-brass"
      />
      {error ? (
        <div className="border-l-2 border-copper pl-3 text-sm text-copper">
          {error}
        </div>
      ) : null}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted hover:text-ink"
        >
          {locale === "mn" ? "Болих" : "Cancel"}
        </button>
        <button
          type="submit"
          disabled={pending}
          className="bg-ink px-4 py-2 font-[family-name:var(--font-ui)] text-[11px] font-semibold uppercase tracking-widest text-parchment transition-colors hover:bg-brass-deep disabled:opacity-60"
        >
          {pending
            ? locale === "mn"
              ? "Үүсгэж байна…"
              : "Creating…"
            : locale === "mn"
              ? "Сэдэв үүсгэх"
              : "Create thread"}
        </button>
      </div>
    </form>
  );
}
