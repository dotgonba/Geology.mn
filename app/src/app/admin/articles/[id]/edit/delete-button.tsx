"use client";

import { useTransition } from "react";
import { deleteArticle } from "@/lib/admin/article-actions";

export function DeleteButton({ translationId }: { translationId: number }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      onClick={() => {
        if (
          !confirm(
            "Delete this translation? If it's the only translation, the whole article is removed.",
          )
        )
          return;
        startTransition(async () => {
          await deleteArticle(translationId);
        });
      }}
      disabled={pending}
      className="border border-[#8a4a2e] px-3 py-1.5 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[#d69a76] transition-colors hover:bg-[#8a4a2e] hover:text-[color:var(--admin-text)] disabled:opacity-50"
    >
      {pending ? "…" : "Delete"}
    </button>
  );
}
