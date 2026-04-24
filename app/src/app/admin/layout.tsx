import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminSidebar } from "./admin-sidebar";
import { AdminTopbar } from "./admin-topbar";
import "./admin.css";

/**
 * Admin shell — protects everything under /admin. Non-admins get bounced
 * to the sign-in page with a `?next=` hint. The dark "editorial console"
 * palette lives in admin.css; we add the `admin-scope` class on <body> via
 * a div wrapper (we can't reach <body> from a nested layout).
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/mn/sign-in?next=/admin");
  }
  if (session.user.role !== "admin" && session.user.role !== "editor") {
    redirect("/mn?error=unauthorized");
  }

  return (
    <div className="admin-scope min-h-screen bg-[color:var(--admin-bg)] text-[color:var(--admin-text)]">
      <div className="mx-auto flex min-h-screen max-w-[1400px]">
        <AdminSidebar role={session.user.role} />
        <div className="flex min-h-screen flex-1 flex-col">
          <AdminTopbar
            name={session.user.name ?? session.user.email ?? "—"}
            email={session.user.email ?? null}
            role={session.user.role}
          />
          <main className="flex-1 px-10 py-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
