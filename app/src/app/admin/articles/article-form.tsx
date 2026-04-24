"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveArticle } from "@/lib/admin/article-actions";
import { TipTapEditor } from "@/components/admin/tiptap-editor";

type Initial = {
  translationId?: number;
  articleId?: number;
  type: "news" | "longform" | "gallery" | "paper" | "field_report";
  category: string;
  status: "draft" | "published" | "archived";
  locale: "en" | "mn";
  title: string;
  dek: string;
  body: string;
  publishedAtIso: string; // yyyy-MM-ddTHH:mm (for datetime-local input)
  isFeatured: boolean;
  heroImageUrl: string;
};

const CATEGORIES = [
  "",
  "volcanism",
  "seismology",
  "paleontology",
  "mineralogy",
  "climate",
  "tectonics",
  "hydrology",
] as const;

const TYPES = ["news", "longform", "gallery", "paper", "field_report"] as const;
const STATUSES = ["draft", "published", "archived"] as const;

export function ArticleForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const form = e.currentTarget;
        const data = new FormData(form);
        const payload = {
          translationId: initial.translationId,
          articleId: initial.articleId,
          type: data.get("type") as Initial["type"],
          category: data.get("category") as string,
          status: data.get("status") as Initial["status"],
          locale: data.get("locale") as Initial["locale"],
          title: String(data.get("title") ?? "").trim(),
          dek: String(data.get("dek") ?? ""),
          body: String(data.get("body") ?? ""),
          publishedAt: String(data.get("publishedAt") ?? ""),
          isFeatured: data.get("isFeatured") === "on",
          heroImageUrl: String(data.get("heroImageUrl") ?? "").trim(),
        };
        startTransition(async () => {
          const res = await saveArticle(payload);
          if (!res.ok) {
            setError(res.message);
            return;
          }
          router.push("/admin/articles");
          router.refresh();
        });
      }}
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        <FieldSelect
          label="Type"
          name="type"
          value={initial.type}
          options={TYPES.map((t) => ({ value: t, label: t }))}
        />
        <FieldSelect
          label="Category"
          name="category"
          value={initial.category}
          options={CATEGORIES.map((c) => ({
            value: c,
            label: c || "— none —",
          }))}
        />
        <FieldSelect
          label="Status"
          name="status"
          value={initial.status}
          options={STATUSES.map((s) => ({ value: s, label: s }))}
        />
        <FieldSelect
          label="Locale"
          name="locale"
          value={initial.locale}
          options={[
            { value: "en", label: "English" },
            { value: "mn", label: "Монгол" },
          ]}
        />
      </div>

      <Field label="Title" name="title" defaultValue={initial.title} required />
      <Field
        label="Dek (short description)"
        name="dek"
        defaultValue={initial.dek}
        textarea
        rows={2}
      />

      <div>
        <span className="block font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
          Body
        </span>
        <div className="mt-1">
          <TipTapEditor
            name="body"
            initialHtml={initial.body}
            placeholder="Start writing…"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Field
          label="Publish date"
          name="publishedAt"
          type="datetime-local"
          defaultValue={initial.publishedAtIso}
          required
        />
        <Field
          label="Hero image URL"
          name="heroImageUrl"
          defaultValue={initial.heroImageUrl}
        />
        <div className="flex items-end">
          <label className="flex items-center gap-3 font-[family-name:var(--font-ui)] text-sm text-[color:var(--admin-text)]">
            <input
              type="checkbox"
              name="isFeatured"
              defaultChecked={initial.isFeatured}
              className="h-4 w-4 accent-[color:var(--admin-accent)]"
            />
            Featured on homepage
          </label>
        </div>
      </div>

      {error ? (
        <div className="border-l-2 border-[#b8612e] pl-3 text-sm text-[#d69a76]">
          {error}
        </div>
      ) : null}

      <div className="flex items-center gap-4 border-t border-[color:var(--admin-rule)] pt-6">
        <button
          type="submit"
          disabled={pending}
          className="bg-[color:var(--admin-accent)] px-5 py-2 font-[family-name:var(--font-ui)] text-[12px] font-semibold uppercase tracking-widest text-[color:var(--admin-surface)] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="font-[family-name:var(--font-ui)] text-[12px] uppercase tracking-widest text-[color:var(--admin-muted)] hover:text-[color:var(--admin-text)]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue = "",
  required = false,
  type = "text",
  textarea = false,
  rows = 3,
  mono = false,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  type?: string;
  textarea?: boolean;
  rows?: number;
  mono?: boolean;
}) {
  const cls = `mt-1 w-full border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] px-3 py-2 text-[color:var(--admin-text)] outline-none focus:border-[color:var(--admin-accent)] ${
    mono ? "font-[family-name:var(--font-mono)] text-sm" : ""
  }`;
  return (
    <label className="block">
      <span className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
        {label}
        {required ? " *" : ""}
      </span>
      {textarea ? (
        <textarea
          name={name}
          defaultValue={defaultValue}
          required={required}
          rows={rows}
          className={cls}
        />
      ) : (
        <input
          type={type}
          name={name}
          defaultValue={defaultValue}
          required={required}
          className={cls}
        />
      )}
    </label>
  );
}

function FieldSelect({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block">
      <span className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
        {label}
      </span>
      <select
        name={name}
        defaultValue={value}
        className="mt-1 w-full border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] px-3 py-2 text-[color:var(--admin-text)] outline-none focus:border-[color:var(--admin-accent)]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
