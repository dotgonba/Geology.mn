"use client";

import { useState, useTransition } from "react";
import type { Locale } from "@/app/[locale]/dictionaries";
import { requestPasswordReset } from "@/lib/auth-actions";

export function ForgotPasswordForm({ locale }: { locale: Locale }) {
  const [pending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="border-l-2 border-brass pl-3 text-sm text-ink-soft">
        {locale === "mn"
          ? "Хэрэв энэ имэйл манай бүртгэлд байвал сэргээх холбоос илгээгдлээ. Спам хавтсаа шалгана уу."
          : "If that email is in our records, a reset link has been sent. Check your spam folder too. (In dev mode the link prints to the server console.)"}
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const email = String(data.get("email") ?? "");
        startTransition(async () => {
          await requestPasswordReset(email);
          setSubmitted(true);
        });
      }}
    >
      <div>
        <label
          htmlFor="email"
          className="block font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-ink-muted"
        >
          {locale === "mn" ? "И-мэйл" : "Email"}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="mt-1 w-full border-b border-ink bg-transparent py-2 font-[family-name:var(--font-display)] text-base text-ink outline-none focus:border-brass"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full bg-ink px-4 py-2 font-[family-name:var(--font-ui)] text-[12px] font-semibold uppercase tracking-widest text-parchment transition-colors hover:bg-brass-deep disabled:opacity-60"
      >
        {pending
          ? locale === "mn"
            ? "Илгээж байна…"
            : "Sending…"
          : locale === "mn"
            ? "Сэргээх холбоос илгээх"
            : "Send reset link"}
      </button>
    </form>
  );
}
