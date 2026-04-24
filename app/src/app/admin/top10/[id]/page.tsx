import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { top10Items } from "@/db/schema";
import { Top10EditForm } from "./edit-form";

export default async function Top10EditPage({
  params,
}: PageProps<"/admin/top10/[id]">) {
  const { id } = await params;
  const itemId = Number(id);
  if (!Number.isFinite(itemId)) notFound();
  const rows = await db
    .select()
    .from(top10Items)
    .where(eq(top10Items.id, itemId))
    .limit(1);
  const item = rows[0];
  if (!item) notFound();

  return (
    <>
      <header className="mb-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium">
          Top 10 item
        </h1>
        <p className="mt-2 font-[family-name:var(--font-mono)] text-xs uppercase tracking-widest text-[color:var(--admin-muted)]">
          {item.weekOf} · rank {item.rank}
        </p>
      </header>
      <Top10EditForm
        initial={{
          id: item.id,
          rank: item.rank,
          category: item.category ?? "",
          source: item.source,
          sourceLocation: item.sourceLocation ?? "",
          externalUrl: item.externalUrl,
          titleEn: item.titleEn,
          titleMn: item.titleMn ?? "",
          summaryEn: item.summaryEn ?? "",
          summaryMn: item.summaryMn ?? "",
          status: item.status,
        }}
      />
    </>
  );
}
