import { SignOutButton } from "./sign-out-button";
import type { User } from "@/db/schema";

export function AdminTopbar({
  name,
  email,
  role,
}: {
  name: string;
  email: string | null;
  role: User["role"];
}) {
  return (
    <header className="flex items-center justify-between border-b border-[color:var(--admin-rule)] px-10 py-4">
      <div className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[color:var(--admin-muted)]">
        Editorial console
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="font-[family-name:var(--font-ui)] text-[13px] text-[color:var(--admin-text)]">
            {name}
          </div>
          <div className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[color:var(--admin-muted)]">
            {role}
            {email ? ` · ${email}` : ""}
          </div>
        </div>
        <SignOutButton />
      </div>
    </header>
  );
}
