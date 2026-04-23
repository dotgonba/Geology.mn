import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

declare global {
  // eslint-disable-next-line no-var
  var __pg: ReturnType<typeof postgres> | undefined;
}

const connectionString = process.env.DATABASE_URL;

function makeClient() {
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env.local (copy from .env.example).",
    );
  }
  // Supabase pooled connection — keep the pool small in serverless/edge.
  return postgres(connectionString, { max: 1, prepare: false });
}

const pg = globalThis.__pg ?? makeClient();
if (process.env.NODE_ENV !== "production") globalThis.__pg = pg;

export const db = drizzle(pg, { schema, casing: "snake_case" });
export type DB = typeof db;
