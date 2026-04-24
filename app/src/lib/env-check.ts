import "server-only";

/**
 * Fail-loud env validation. Called from the auth layer at startup so a
 * production boot that's missing a critical secret prints a useful error
 * instead of hitting a nil-pointer deep in a request handler.
 *
 * Optional vars (RESEND_API_KEY, BLOB_READ_WRITE_TOKEN) are allowed to be
 * missing — the app degrades gracefully (console-logged reset links,
 * "upload not configured" banners).
 */

const REQUIRED = ["DATABASE_URL", "AUTH_SECRET"] as const;

type Required = (typeof REQUIRED)[number];

export function checkEnv(): { ok: true } | { ok: false; missing: Required[] } {
  const missing: Required[] = [];
  for (const key of REQUIRED) {
    if (!process.env[key]) missing.push(key);
  }
  if (missing.length) return { ok: false, missing };
  return { ok: true };
}
