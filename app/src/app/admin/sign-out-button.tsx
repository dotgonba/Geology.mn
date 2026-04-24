"use client";

import { useTransition } from "react";
import { doSignOut } from "./sign-out-action";

export function SignOutButton() {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      onClick={() =>
        startTransition(async () => {
          await doSignOut();
        })
      }
      disabled={pending}
      className="border border-[color:var(--admin-rule)] px-3 py-1.5 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[color:var(--admin-muted)] transition-colors hover:border-[color:var(--admin-accent)] hover:text-[color:var(--admin-text)] disabled:opacity-50"
    >
      {pending ? "…" : "Sign out"}
    </button>
  );
}
