import { fetchAdminComments } from "@/lib/admin/comments";
import { CommentRow } from "./comment-row";

export default async function AdminCommentsPage() {
  const rows = await fetchAdminComments(200);
  const pending = rows.filter((r) => !r.isApproved && !r.isFlagged).length;
  const flagged = rows.filter((r) => r.isFlagged).length;
  const approved = rows.filter((r) => r.isApproved).length;

  return (
    <>
      <header className="mb-8 flex items-end justify-between">
        <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium">
          Comments
        </h1>
        <div className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-widest text-[color:var(--admin-muted)]">
          pending {pending} · flagged {flagged} · approved {approved}
        </div>
      </header>

      {rows.length === 0 ? (
        <div className="border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] px-6 py-10 text-center text-[color:var(--admin-muted)]">
          No comments yet. This queue fills up once readers start posting.
        </div>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <CommentRow key={r.id} comment={r} />
          ))}
        </ul>
      )}
    </>
  );
}
