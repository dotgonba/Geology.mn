"use server";

import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { db } from "@/db/client";
import { passwordResetTokens, users } from "@/db/schema";

export type SignInResult =
  | { ok: true }
  | { ok: false; kind: "invalid"; message: string }
  | { ok: false; kind: "needs-reset"; message: string };

/**
 * Credential sign-in. If the email matches a legacy-only account (no
 * password_hash yet), return `needs-reset` so the UI can route the
 * user to the reset flow instead of showing a bare "wrong password".
 */
export async function signInWithCredentials(
  email: string,
  password: string,
): Promise<SignInResult> {
  const normalizedEmail = email.toLowerCase().trim();

  // Pre-check: is this a legacy-only account?
  const rows = await db
    .select({
      id: users.id,
      passwordHash: users.passwordHash,
      mustReset: users.mustReset,
    })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);
  const u = rows[0];
  if (u && !u.passwordHash) {
    return {
      ok: false,
      kind: "needs-reset",
      message:
        "This account still uses its legacy password. Set a new one via the reset link.",
    };
  }

  try {
    await signIn("credentials", {
      email: normalizedEmail,
      password,
      redirect: false,
    });
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthError) {
      return {
        ok: false,
        kind: "invalid",
        message: "Invalid email or password.",
      };
    }
    throw err;
  }
}

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Issue a password-reset token for the given email. Always returns success
 * even if the email is unknown — that prevents enumeration attacks. The
 * token link is emailed when RESEND is configured; logged to the server
 * console in dev.
 */
export async function requestPasswordReset(
  email: string,
): Promise<{ ok: true }> {
  const normalizedEmail = email.toLowerCase().trim();
  if (!normalizedEmail) return { ok: true };

  const rows = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);
  const u = rows[0];
  if (!u) {
    // Don't leak existence. Return success silently.
    return { ok: true };
  }

  const token = randomUUID();
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await db.insert(passwordResetTokens).values({
    token,
    userId: u.id,
    expiresAt,
  });

  const link = `${process.env.AUTH_URL ?? "http://localhost:3000"}/mn/reset-password/${token}`;
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    // Email via Resend. We don't have the `resend` package installed yet,
    // so this branch is a no-op until someone adds it in Phase 3+.
    // For now fall through to console log.
  }
  // eslint-disable-next-line no-console
  console.log(
    `[auth] password reset requested for ${normalizedEmail}\n  link: ${link}\n  expires: ${expiresAt.toISOString()}`,
  );
  return { ok: true };
}

export type ResetPasswordResult =
  | { ok: true }
  | { ok: false; message: string };

/**
 * Complete a password reset. Verifies the token is known, unused, and
 * unexpired; bcrypt-hashes the new password; marks the token used and
 * clears `must_reset`.
 */
export async function completePasswordReset(
  token: string,
  newPassword: string,
): Promise<ResetPasswordResult> {
  if (!token || newPassword.length < 8) {
    return {
      ok: false,
      message: "Password must be at least 8 characters.",
    };
  }

  const rows = await db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.token, token),
        eq(passwordResetTokens.used, false),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  const rec = rows[0];
  if (!rec) {
    return {
      ok: false,
      message: "This reset link is invalid or has expired.",
    };
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await db
    .update(users)
    .set({ passwordHash: hash, mustReset: false, passwordLegacy: null })
    .where(eq(users.id, rec.userId));
  await db
    .update(passwordResetTokens)
    .set({ used: true })
    .where(eq(passwordResetTokens.id, rec.id));

  return { ok: true };
}
