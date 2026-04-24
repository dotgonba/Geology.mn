"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { Locale } from "@/app/[locale]/dictionaries";
import { replyToThread } from "@/lib/forum-actions";

type Props = {
  locale: Locale;
  sectionSlug: string;
  threadSlug: string;
  signedIn: boolean;
};

export function ReplyForm({
  locale,
  sectionSlug,
  threadSlug,
  signedIn,
}: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!signedIn) {
    return (
      <div className="mt-8 border-l-2 border-[color:var(--rule-soft)] pl-4 text-sm text-ink-muted">
        <Link
          href={`/${locale}/sign-in?next=/${locale}/forum/${sectionSlug}/${threadSlug}`}
          className="text-ink underline underline-offset-4 hover:text-brass-deep"
        >
          {locale === "mn" ? "Нэвтэрч" : "Sign in"}
        </Link>{" "}
        {locale === "mn" ? "хариу бичнэ үү." : "to reply."}
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      className="mt-10 space-y-3 border-t border-[color:var(--rule-soft)] pt-8"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const data = new FormData(e.currentTarget);
        const body = String(data.get("body") ?? "");
        startTransition(async () => {
          const res = await replyToThread(
            sectionSlug,
            threadSlug,
            body,
            locale,
          );
          if (!res.ok) {
            setError(res.message);
            return;
          }
          formRef.current?.reset();
          router.refresh();
        });
      }}
    >
      <h3 className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-ink-muted">
        {locale === "mn" ? "Хариу үлдээх" : "Leave a reply"}
      </h3>
      <textarea
        name="body"
        required
        minLength={10}
        maxLength={10000}
        rows={5}
        placeholder={locale === "mn" ? "Таны хариу…" : "Your reply…"}
        className="w-full border border-[color:var(--rule-soft)] bg-parchment-soft px-3 py-2 font-[family-name:var(--font-display)] text-base text-ink outline-none focus:border-brass"
      />
      {error ? (
        <div className="border-l-2 border-copper pl-3 text-sm text-copper">
          {error}
        </div>
      ) : null}
      <div className="flex items-center justify-end">
        <button
          type="submit"
          disabled={pending}
          className="bg-ink px-4 py-2 font-[family-name:var(--font-ui)] text-[11px] font-semibold uppercase tracking-widest text-parchment transition-colors hover:bg-brass-deep disabled:opacity-60"
        >
          {pending
            ? locale === "mn"
              ? "Илгээж байна…"
              : "Posting…"
            : locale === "mn"
              ? "Хариулах"
              : "Reply"}
        </button>
      </div>
    </form>
  );
}
