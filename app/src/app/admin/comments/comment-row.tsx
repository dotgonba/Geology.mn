"use client";

import { useTransition } from "react";
import {
  approveComment,
  deleteComment,
  flagComment,
} from "@/lib/admin/comment-actions";

type Row = {
  id: number;
  body: string;
  isApproved: boolean;
  isFlagged: boolean;
  createdAt: Date;
  authorName: string | null;
  authorNameLegacy: string | null;
  articleId: number;
  articleTitle: string | null;
};

const FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function CommentRow({ comment }: { comment: Row }) {
  const [pending, startTransition] = useTransition();

  const status = comment.isFlagged
    ? { label: "flagged", className: "text-[#d69a76] border-[#8a4a2e]" }
    : comment.isApproved
      ? { label: "approved", className: "text-[#8aa85a] border-[#5a6b3a]" }
      : { label: "pending", className: "text-[#d4a547] border-[#9a7f52]" };

  return (
    <li className="border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] p-4">
      <header className="mb-2 flex flex-wrap items-baseline gap-3">
        <span
          className={`inline-flex items-center border px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider ${status.className}`}
        >
          {status.label}
        </span>
        <span className="font-[family-name:var(--font-ui)] text-sm font-semibold text-[color:var(--admin-text)]">
          {comment.authorName ?? comment.authorNameLegacy ?? "Anonymous"}
        </span>
        <span className="font-[family-name:var(--font-mono)] text-[11px] text-[color:var(--admin-muted)]">
          {FMT.format(comment.createdAt)}
        </span>
        {comment.articleTitle ? (
          <span className="ml-auto max-w-[400px] truncate text-xs text-[color:var(--admin-muted)]">
            on: {comment.articleTitle}
          </span>
        ) : null}
      </header>
      <div className="whitespace-pre-wrap font-[family-name:var(--font-display)] text-[15px] leading-relaxed text-[color:var(--admin-text)]">
        {comment.body}
      </div>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={pending || comment.isApproved}
          onClick={() => startTransition(async () => approveComment(comment.id))}
          className="border border-[#5a6b3a] px-3 py-1 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[#8aa85a] transition-colors hover:bg-[#5a6b3a] hover:text-[color:var(--admin-text)] disabled:opacity-40"
        >
          Approve
        </button>
        <button
          type="button"
          disabled={pending || comment.isFlagged}
          onClick={() => startTransition(async () => flagComment(comment.id))}
          className="border border-[#9a7f52] px-3 py-1 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[#d4a547] transition-colors hover:bg-[#9a7f52] hover:text-[color:var(--admin-text)] disabled:opacity-40"
        >
          Flag
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!confirm("Delete this comment?")) return;
            startTransition(async () => deleteComment(comment.id));
          }}
          className="ml-auto border border-[#8a4a2e] px-3 py-1 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[#d69a76] transition-colors hover:bg-[#8a4a2e] hover:text-[color:var(--admin-text)] disabled:opacity-40"
        >
          Delete
        </button>
      </div>
    </li>
  );
}
