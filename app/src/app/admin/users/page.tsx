import { fetchAdminUsers } from "@/lib/admin/users";
import { UserRow } from "./user-row";

export default async function AdminUsersPage() {
  const rows = await fetchAdminUsers(500);
  const counts = rows.reduce(
    (acc, u) => {
      acc[u.role] = (acc[u.role] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <>
      <header className="mb-8 flex items-end justify-between">
        <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium">
          Users
        </h1>
        <div className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-widest text-[color:var(--admin-muted)]">
          {rows.length} total · admins {counts.admin ?? 0} · editors{" "}
          {counts.editor ?? 0} · contributors {counts.contributor ?? 0} ·
          readers {counts.reader ?? 0}
        </div>
      </header>

      <div className="border border-[color:var(--admin-rule)]">
        <div className="grid grid-cols-[1fr_1.2fr_110px_110px_130px_160px] gap-4 border-b border-[color:var(--admin-rule)] px-4 py-3 font-[family-name:var(--font-ui)] text-[10px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
          <span>name</span>
          <span>email</span>
          <span>role</span>
          <span>status</span>
          <span>last login</span>
          <span className="text-right">actions</span>
        </div>
        <ul>
          {rows.map((u) => (
            <UserRow key={u.id} user={u} />
          ))}
        </ul>
      </div>
    </>
  );
}
