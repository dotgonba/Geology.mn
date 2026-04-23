import "dotenv/config";
import postgres from "postgres";
const url = process.env.DIRECT_DATABASE_URL;
if (!url) { console.error("no DIRECT_DATABASE_URL"); process.exit(1); }
const sql = postgres(url, { max: 1, connect_timeout: 15 });
try {
  const r = await sql`select version() as v, current_database() as db, now() as now`;
  console.log("✓ connected");
  console.log("  db:", r[0].db);
  console.log("  v :", r[0].v.split(" ").slice(0,2).join(" "));
  console.log("  t :", r[0].now);
  await sql.end();
  process.exit(0);
} catch (e) {
  console.error("✗ failed:", e.message);
  process.exit(1);
}
