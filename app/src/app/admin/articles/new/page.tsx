import { ArticleForm } from "../article-form";

export default function NewArticlePage() {
  const now = new Date();
  const iso = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
  return (
    <>
      <header className="mb-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl italic font-medium">
          New article
        </h1>
      </header>
      <ArticleForm
        initial={{
          type: "news",
          category: "",
          status: "draft",
          locale: "mn",
          title: "",
          dek: "",
          body: "",
          publishedAtIso: iso,
          isFeatured: false,
          heroImageUrl: "",
        }}
      />
    </>
  );
}
