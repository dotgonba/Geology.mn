import "dotenv/config";
import postgres from "postgres";
const url = process.env.DATABASE_URL;
const sql = postgres(url, { max: 1, prepare: false, connect_timeout: 15 });
try {
  const r = await sql`select 1 as ok`;
  console.log("✓ pooled connection works:", r[0]);
  await sql.end();
} catch (e) {
  console.error("✗ pooled failed:", e.message);
  process.exit(1);
}
