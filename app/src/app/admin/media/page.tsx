import { fetchAdminMedia, isBlobConfigured } from "@/lib/admin/media";
import { MediaUploader } from "./media-uploader";
import { MediaGrid } from "./media-grid";

export default async function AdminMediaPage() {
  const items = await fetchAdminMedia(200);
  const blobReady = isBlobConfigured();

  return (
    <>
      <header className="mb-8 flex items-end justify-between">
        <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium">
          Media
        </h1>
        <div className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-widest text-[color:var(--admin-muted)]">
          {items.length} uploaded
        </div>
      </header>

      {!blobReady ? (
        <div className="mb-8 border-l-2 border-[color:var(--admin-accent)] bg-[color:var(--admin-surface)] px-4 py-3 text-sm">
          <div className="font-[family-name:var(--font-ui)] font-semibold text-[color:var(--admin-text)]">
            Vercel Blob not yet connected.
          </div>
          <div className="mt-1 text-[color:var(--admin-muted)]">
            Add <code className="font-[family-name:var(--font-mono)] text-[color:var(--admin-accent)]">BLOB_READ_WRITE_TOKEN</code>{" "}
            to <code className="font-[family-name:var(--font-mono)]">.env.local</code>{" "}
            (get one from Vercel → Storage → Blob). Until then, reference
            images by pasting URLs directly into the article editor.
          </div>
        </div>
      ) : (
        <section className="mb-10 border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] p-5">
          <MediaUploader />
        </section>
      )}

      {items.length === 0 ? (
        <div className="border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] px-6 py-10 text-center text-[color:var(--admin-muted)]">
          No uploads yet. The 1750 legacy images live in{" "}
          <code className="font-[family-name:var(--font-mono)]">/public/legacy/</code>{" "}
          and are still referenced by migrated article bodies — you don't
          need to re-upload them.
        </div>
      ) : (
        <MediaGrid items={items} />
      )}
    </>
  );
}
