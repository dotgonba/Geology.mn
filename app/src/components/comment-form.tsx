"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { Locale } from "@/app/[locale]/dictionaries";
import { submitComment } from "@/lib/comment-actions";

type Props = {
  locale: Locale;
  articleId: number;
  articleSlug: string;
  signedIn: boolean;
};

export function CommentForm({ locale, articleId, articleSlug, signedIn }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!signedIn) {
    return (
      <div className="border-l-2 border-[color:var(--rule-soft)] pl-4 text-sm text-ink-muted">
        <Link
          href={`/${locale}/sign-in?next=/${locale}/articles/${articleSlug}`}
          className="text-ink underline underline-offset-4 hover:text-brass-deep"
        >
          {locale === "mn" ? "Нэвтэрч" : "Sign in"}
        </Link>{" "}
        {locale === "mn"
          ? "сэтгэгдэл үлдээнэ үү."
          : "to leave a comment."}
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="border-l-2 border-brass pl-4 text-sm text-ink-soft">
        {locale === "mn"
          ? "Сэтгэгдэл хүлээн авлаа. Редактор шалгасны дараа нийтлэгдэнэ."
          : "Thanks — your comment is in the moderation queue. It'll appear once an editor approves it."}
      </div>
    );
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const data = new FormData(e.currentTarget);
        const body = String(data.get("body") ?? "");
        startTransition(async () => {
          const res = await submitComment(articleId, body, articleSlug, locale);
          if (res.ok) {
            setSubmitted(true);
          } else {
            setError(res.message);
          }
        });
      }}
    >
      <textarea
        name="body"
        required
        minLength={4}
        maxLength={4000}
        rows={4}
        placeholder={
          locale === "mn"
            ? "Сэтгэгдлээ бичнэ үү…"
            : "Share your thoughts…"
        }
        className="w-full border border-[color:var(--rule-soft)] bg-parchment-soft px-3 py-2 font-[family-name:var(--font-display)] text-base text-ink outline-none focus:border-brass"
      />
      {error ? (
        <div className="border-l-2 border-copper pl-3 text-sm text-copper">
          {error}
        </div>
      ) : null}
      <div className="flex items-center justify-between">
        <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-widest text-ink-muted">
          {locale === "mn"
            ? "Редактор шалгана"
            : "Moderated before publishing"}
        </span>
        <button
          type="submit"
          disabled={pending}
          className="bg-ink px-4 py-2 font-[family-name:var(--font-ui)] text-[11px] font-semibold uppercase tracking-widest text-parchment transition-colors hover:bg-brass-deep disabled:opacity-60"
        >
          {pending
            ? locale === "mn"
              ? "Илгээж байна…"
              : "Sending…"
            : locale === "mn"
              ? "Илгээх"
              : "Post"}
        </button>
      </div>
    </form>
  );
}
