"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Locale } from "@/app/[locale]/dictionaries";
import { completePasswordReset } from "@/lib/auth-actions";

export function ResetPasswordForm({
  locale,
  token,
}: {
  locale: Locale;
  token: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="border-l-2 border-brass pl-3 text-sm text-ink-soft">
        {locale === "mn"
          ? "Нууц үг шинэчлэгдлээ. Одоо нэвтэрч болно."
          : "Password updated. You can sign in now."}
        <div className="mt-3">
          <button
            onClick={() => router.push(`/${locale}/sign-in`)}
            className="font-[family-name:var(--font-ui)] text-[12px] font-semibold uppercase tracking-widest text-ink underline underline-offset-2 hover:text-brass-deep"
          >
            {locale === "mn" ? "Нэвтрэх →" : "Sign in →"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const pw = String(data.get("password") ?? "");
        const pw2 = String(data.get("confirm") ?? "");
        setError(null);
        if (pw !== pw2) {
          setError(locale === "mn" ? "Нууц үг таарахгүй байна." : "Passwords don't match.");
          return;
        }
        startTransition(async () => {
          const res = await completePasswordReset(token, pw);
          if (res.ok) setDone(true);
          else setError(res.message);
        });
      }}
    >
      <div>
        <label
          htmlFor="password"
          className="block font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-ink-muted"
        >
          {locale === "mn" ? "Шинэ нууц үг (8+ тэмдэгт)" : "New password (8+ chars)"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          minLength={8}
          autoComplete="new-password"
          required
          className="mt-1 w-full border-b border-ink bg-transparent py-2 font-[family-name:var(--font-display)] text-base text-ink outline-none focus:border-brass"
        />
      </div>
      <div>
        <label
          htmlFor="confirm"
          className="block font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-ink-muted"
        >
          {locale === "mn" ? "Дахин оруулах" : "Confirm"}
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          minLength={8}
          autoComplete="new-password"
          required
          className="mt-1 w-full border-b border-ink bg-transparent py-2 font-[family-name:var(--font-display)] text-base text-ink outline-none focus:border-brass"
        />
      </div>

      {error ? (
        <div className="border-l-2 border-copper pl-3 text-sm text-copper">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full bg-ink px-4 py-2 font-[family-name:var(--font-ui)] text-[12px] font-semibold uppercase tracking-widest text-parchment transition-colors hover:bg-brass-deep disabled:opacity-60"
      >
        {pending
          ? locale === "mn"
            ? "Хадгалж байна…"
            : "Saving…"
          : locale === "mn"
            ? "Нууц үг шинэчлэх"
            : "Set password"}
      </button>
    </form>
  );
}
