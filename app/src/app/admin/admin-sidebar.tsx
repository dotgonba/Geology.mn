"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { User } from "@/db/schema";

type Role = User["role"];

const NAV: Array<{
  href: string;
  label: string;
  requires?: Role[];
}> = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/articles", label: "Articles" },
  { href: "/admin/top10", label: "Top 10" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/comments", label: "Comments" },
  { href: "/admin/users", label: "Users", requires: ["admin"] },
];

export function AdminSidebar({ role }: { role: Role }) {
  const pathname = usePathname() ?? "";

  return (
    <aside className="hidden w-[200px] shrink-0 border-r border-[color:var(--admin-rule)] px-5 py-8 md:block">
      <Link
        href="/admin"
        className="mb-10 block font-[family-name:var(--font-display)] text-xl italic font-medium tracking-[-0.01em]"
      >
        Geology<span className="text-[color:var(--admin-accent)]">.mn</span>
      </Link>

      <nav aria-label="Admin sections">
        <ul className="space-y-1">
          {NAV.filter(
            (item) => !item.requires || item.requires.includes(role),
          ).map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(item.href));
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`block border-l-2 border-transparent pl-3 py-1.5 font-[family-name:var(--font-ui)] text-[13px] text-[color:var(--admin-muted)] transition-colors hover:text-[color:var(--admin-text)] ${
                    active ? "admin-sidebar-link--active" : ""
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-12 border-t border-[color:var(--admin-rule)] pt-4">
        <Link
          href="/mn"
          className="block font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[color:var(--admin-muted)] transition-colors hover:text-[color:var(--admin-text)]"
        >
          ← public site
        </Link>
      </div>
    </aside>
  );
}
