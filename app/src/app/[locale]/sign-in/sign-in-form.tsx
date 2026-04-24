"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Locale } from "@/app/[locale]/dictionaries";
import { signInWithCredentials } from "@/lib/auth-actions";

export function SignInForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [needsReset, setNeedsReset] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const email = String(data.get("email") ?? "");
        const password = String(data.get("password") ?? "");
        setError(null);
        setNeedsReset(false);
        startTransition(async () => {
          const result = await signInWithCredentials(email, password);
          if (result.ok) {
            router.push(`/${locale}`);
            router.refresh();
            return;
          }
          setError(result.message);
          if (result.kind === "needs-reset") setNeedsReset(true);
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
      <div>
        <label
          htmlFor="password"
          className="block font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-ink-muted"
        >
          {locale === "mn" ? "Нууц үг" : "Password"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-1 w-full border-b border-ink bg-transparent py-2 font-[family-name:var(--font-display)] text-base text-ink outline-none focus:border-brass"
        />
      </div>

      {error ? (
        <div className="border-l-2 border-copper pl-3 text-sm text-copper">
          {error}
          {needsReset ? (
            <>
              {" "}
              <Link
                href={`/${locale}/forgot-password`}
                className="underline underline-offset-2 hover:text-ink"
              >
                {locale === "mn" ? "Нууц үг сэргээх" : "Reset now"}
              </Link>
              .
            </>
          ) : null}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full bg-ink px-4 py-2 font-[family-name:var(--font-ui)] text-[12px] font-semibold uppercase tracking-widest text-parchment transition-colors hover:bg-brass-deep disabled:opacity-60"
      >
        {pending
          ? locale === "mn"
            ? "Нэвтэрч байна…"
            : "Signing in…"
          : locale === "mn"
            ? "Нэвтрэх"
            : "Sign in"}
      </button>
    </form>
  );
}
