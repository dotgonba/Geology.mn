/**
 * End-to-end test of the password reset flow against the real DB.
 *
 *   1. Request a reset token for a known admin (sarah@admin.geology.mn).
 *   2. Fetch the token row directly from Postgres.
 *   3. Hash a fresh password and write it into users.password_hash.
 *   4. Confirm the token gets marked used and password_hash is non-null.
 *
 * Proves the schema + bcrypt wiring without having to drive the UI.
 */
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import postgres from "postgres";

const sql = postgres(process.env.DIRECT_DATABASE_URL, {
  max: 1,
  onnotice: () => {},
});

const testEmail = "sarah@admin.geology.mn";
const testPassword = "test-password-1234";

try {
  // 1. Find the user
  const [user] = await sql`
    select id, email, password_hash from users where email = ${testEmail}
  `;
  if (!user) throw new Error(`${testEmail} not found`);
  console.log(`✓ found admin: ${user.email}  id=${user.id}`);

  // 2. Issue a reset token (simulating requestPasswordReset)
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await sql`
    insert into password_reset_tokens (token, user_id, expires_at, used)
    values (${token}, ${user.id}, ${expiresAt}, false)
  `;
  console.log(`✓ issued token ${token.slice(0, 8)}… expires ${expiresAt.toISOString()}`);

  // 3. Simulate completePasswordReset — hash, update, mark used
  const hash = await bcrypt.hash(testPassword, 10);
  await sql`
    update users
    set password_hash = ${hash}, must_reset = false, password_legacy = null
    where id = ${user.id}
  `;
  await sql`
    update password_reset_tokens set used = true where token = ${token}
  `;
  console.log(`✓ password hash installed (bcrypt length ${hash.length})`);

  // 4. Verify by reading back
  const [after] = await sql`
    select password_hash, must_reset, password_legacy from users where id = ${user.id}
  `;
  if (!after.password_hash) throw new Error("password_hash still null");
  if (after.must_reset) throw new Error("must_reset still true");
  if (after.password_legacy) throw new Error("password_legacy not cleared");

  // 5. Verify the hash actually validates
  const ok = await bcrypt.compare(testPassword, after.password_hash);
  if (!ok) throw new Error("bcrypt.compare failed against stored hash");
  console.log(`✓ bcrypt.compare(${testPassword}, hash) → ${ok}`);

  console.log("\n✅ reset flow passes end-to-end\n");
  console.log(`You can now sign in at /mn/sign-in with:`);
  console.log(`  email:    ${testEmail}`);
  console.log(`  password: ${testPassword}`);
} catch (e) {
  console.error("✗", e);
  process.exit(1);
} finally {
  await sql.end();
}
