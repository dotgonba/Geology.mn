import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";

export async function fetchAdminUsers(limit = 500) {
  return db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      mustReset: users.mustReset,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      legacyId: users.legacyId,
    })
    .from(users)
    .orderBy(desc(users.role), asc(users.name))
    .limit(limit);
}

export async function fetchUserById(id: number) {
  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ?? null;
}
