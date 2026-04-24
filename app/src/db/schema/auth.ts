import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * One-shot reset tokens. Issued when a user:
 *   - lands on /forgot-password and claims an email
 *   - logs in with a still-legacy account (password_hash=null)
 * Expires after 1 hour; marked `used=true` after a successful reset.
 */
export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: serial("id").primaryKey(),
    token: text("token").notNull(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    used: boolean("used").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("password_reset_tokens_token_idx").on(t.token)],
);

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
