import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { crawlTop10 } from "@/lib/admin/crawl-top10";

/**
 * GET /api/cron/top10
 *
 * Two callers are allowed:
 *   - Vercel Cron: passes `Authorization: Bearer <CRON_SECRET>`.
 *     The env var CRON_SECRET must be set in Vercel (auto-managed
 *     from vercel.json's crons declaration once that's added).
 *   - Signed-in admin with `?manual=1` — lets an editor press a button
 *     in /admin/top10 to run the crawl on demand.
 *
 * Returns a JSON report with the same shape as CrawlReport.
 */

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const header = req.headers.get("authorization") ?? "";
  const isCron = cronSecret ? header === `Bearer ${cronSecret}` : false;

  const isManual = req.nextUrl.searchParams.get("manual") === "1";
  let isAuthorized = isCron;
  if (!isAuthorized && isManual) {
    const session = await auth();
    const role = session?.user?.role;
    if (role === "admin" || role === "editor") isAuthorized = true;
  }

  if (!isAuthorized) {
    return NextResponse.json(
      { ok: false, error: "unauthorized" },
      { status: 401 },
    );
  }

  try {
    const report = await crawlTop10();
    return NextResponse.json({ ok: true, ...report });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 },
    );
  }
}
