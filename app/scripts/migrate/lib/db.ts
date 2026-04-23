/**
 * Migration-time DB client. Uses the DIRECT connection (port 5432) instead
 * of the pooler so we can run long idempotent upserts without PgBouncer
 * interfering with prepared statements.
 */
import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../../src/db/schema";

const url = process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  throw new Error("DIRECT_DATABASE_URL (or DATABASE_URL) must be set");
}

export const sql = postgres(url, { max: 1, onnotice: () => {} });
export const db = drizzle(sql, { schema, casing: "snake_case" });
export { schema };

export async function closeDb() {
  await sql.end();
}
