import {
  boolean,
  index,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { userRoleEnum } from "./enums";

/**
 * Users — merged from srcms_users + srcms_admins.
 *
 * Legacy passwords are held opaquely in `password_legacy`; they never get
 * validated (Auth.js can't read the old PHP hash format). When a legacy user
 * signs in for the first time they hit the reset flow, set a fresh password,
 * and the new Argon2/bcrypt hash lands in `password_hash`.
 */
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    role: userRoleEnum("role").notNull().default("reader"),
    avatarUrl: text("avatar_url"),
    bio: text("bio"),
    location: text("location"),

    // Auth
    passwordHash: text("password_hash"),
    passwordLegacy: text("password_legacy"),
    mustReset: boolean("must_reset").notNull().default(false),

    // Timestamps — legacy rows carry over user_register / user_last_login as
    // unix integers; we promote them to proper timestamps.
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),

    // Migration bookkeeping — lets the import script run idempotently.
    legacyId: text("legacy_id"),
  },
  (t) => [
    uniqueIndex("users_email_lower_idx").on(t.email),
    uniqueIndex("users_legacy_id_idx").on(t.legacyId),
    index("users_role_idx").on(t.role),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
