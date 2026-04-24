"use client";

import { useState, useTransition } from "react";
import { issueResetLink, setUserRole } from "@/lib/admin/user-actions";

type Role = "reader" | "contributor" | "editor" | "admin";
const ROLES: Role[] = ["reader", "contributor", "editor", "admin"];

type UserLite = {
  id: number;
  email: string;
  name: string;
  role: Role;
  mustReset: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  legacyId: string | null;
};

const FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function UserRow({ user }: { user: UserLite }) {
  const [pending, startTransition] = useTransition();
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <li className="border-b border-[color:var(--admin-rule)] last:border-b-0">
      <div className="grid grid-cols-[1fr_1.2fr_110px_110px_130px_160px] items-center gap-4 px-4 py-3">
        <span className="truncate font-[family-name:var(--font-display)] text-base text-[color:var(--admin-text)]">
          {user.name}
          {user.legacyId?.startsWith("srcms_admins:") ? (
            <span className="ml-2 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[color:var(--admin-muted)]">
              legacy
            </span>
          ) : null}
        </span>
        <span className="truncate text-sm text-[color:var(--admin-muted)]">
          {user.email}
        </span>
        <select
          defaultValue={user.role}
          disabled={pending}
          onChange={(e) => {
            const newRole = e.target.value as Role;
            setError(null);
            startTransition(async () => {
              try {
                await setUserRole(user.id, newRole);
              } catch (err) {
                setError((err as Error).message);
              }
            });
          }}
          className="border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] px-2 py-1 text-xs text-[color:var(--admin-text)] outline-none focus:border-[color:var(--admin-accent)] disabled:opacity-60"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <span
          className={`font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider ${
            user.mustReset
              ? "text-[color:var(--admin-accent)]"
              : "text-[color:var(--admin-muted)]"
          }`}
        >
          {user.mustReset ? "legacy" : "active"}
        </span>
        <span className="font-[family-name:var(--font-mono)] text-xs tabular-nums text-[color:var(--admin-muted)]">
          {user.lastLoginAt ? FMT.format(user.lastLoginAt) : "—"}
        </span>
        <div className="flex justify-end">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                try {
                  const res = await issueResetLink(user.id);
                  setLink(res.link);
                } catch (err) {
                  setError((err as Error).message);
                }
              });
            }}
            className="border border-[color:var(--admin-rule)] px-3 py-1.5 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[color:var(--admin-muted)] transition-colors hover:border-[color:var(--admin-accent)] hover:text-[color:var(--admin-text)] disabled:opacity-50"
          >
            reset link
          </button>
        </div>
      </div>
      {link ? (
        <div className="border-t border-[color:var(--admin-rule)] bg-[color:var(--admin-bg)] px-4 py-2 font-[family-name:var(--font-mono)] text-xs text-[color:var(--admin-muted)]">
          <span className="text-[color:var(--admin-accent)]">link (1h):</span>{" "}
          {link}
        </div>
      ) : null}
      {error ? (
        <div className="border-t border-[color:var(--admin-rule)] bg-[color:var(--admin-bg)] px-4 py-2 text-xs text-[#d69a76]">
          {error}
        </div>
      ) : null}
    </li>
  );
}
