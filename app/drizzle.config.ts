import { config as loadEnv } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load .env.local first so DIRECT_DATABASE_URL is available when running
// `pnpm db:push` / `pnpm db:generate` / `pnpm db:studio`.
loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

const url = process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DIRECT_DATABASE_URL (preferred) or DATABASE_URL must be set in .env.local",
  );
}

export default defineConfig({
  schema: "./src/db/schema/*.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
  casing: "snake_case",
  verbose: true,
  strict: true,
});
