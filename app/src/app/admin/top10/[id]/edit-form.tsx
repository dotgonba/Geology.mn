"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  deleteTop10Item,
  saveTop10Item,
  setTop10Status,
} from "@/lib/admin/top10-actions";

type Status = "pending" | "approved" | "rejected";

type Initial = {
  id: number;
  rank: number;
  category: string;
  source: string;
  sourceLocation: string;
  externalUrl: string;
  titleEn: string;
  titleMn: string;
  summaryEn: string;
  summaryMn: string;
  status: Status;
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
];

export function Top10EditForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [approving, startApprove] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const data = new FormData(e.currentTarget);
        const payload: Initial = {
          id: initial.id,
          rank: Number(data.get("rank") ?? 1),
          category: String(data.get("category") ?? ""),
          source: String(data.get("source") ?? ""),
          sourceLocation: String(data.get("sourceLocation") ?? ""),
          externalUrl: String(data.get("externalUrl") ?? ""),
          titleEn: String(data.get("titleEn") ?? ""),
          titleMn: String(data.get("titleMn") ?? ""),
          summaryEn: String(data.get("summaryEn") ?? ""),
          summaryMn: String(data.get("summaryMn") ?? ""),
          status: data.get("status") as Status,
        };
        startTransition(async () => {
          const res = await saveTop10Item(payload);
          if (!res.ok) {
            setError(res.message);
            return;
          }
          router.push("/admin/top10");
          router.refresh();
        });
      }}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <FieldNumber
          label="Rank"
          name="rank"
          defaultValue={initial.rank}
          min={1}
          max={50}
        />
        <FieldSelect
          label="Category"
          name="category"
          value={initial.category}
          options={CATEGORIES.map((c) => ({ value: c, label: c || "—" }))}
        />
        <Field
          label="Source"
          name="source"
          defaultValue={initial.source}
          required
        />
        <Field
          label="Source location"
          name="sourceLocation"
          defaultValue={initial.sourceLocation}
        />
      </div>

      <Field
        label="External URL"
        name="externalUrl"
        defaultValue={initial.externalUrl}
        type="url"
        required
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field
          label="Title (EN)"
          name="titleEn"
          defaultValue={initial.titleEn}
          required
        />
        <Field
          label="Title (MN)"
          name="titleMn"
          defaultValue={initial.titleMn}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field
          label="Summary (EN)"
          name="summaryEn"
          defaultValue={initial.summaryEn}
          textarea
        />
        <Field
          label="Summary (MN)"
          name="summaryMn"
          defaultValue={initial.summaryMn}
          textarea
        />
      </div>

      <FieldSelect
        label="Status"
        name="status"
        value={initial.status}
        options={[
          { value: "pending", label: "pending" },
          { value: "approved", label: "approved · goes live" },
          { value: "rejected", label: "rejected · hidden" },
        ]}
      />

      {error ? (
        <div className="border-l-2 border-[#8a4a2e] pl-3 text-sm text-[#d69a76]">
          {error}
        </div>
      ) : null}

      <div className="flex items-center gap-3 border-t border-[color:var(--admin-rule)] pt-6">
        <button
          type="submit"
          disabled={pending}
          className="bg-[color:var(--admin-accent)] px-5 py-2 font-[family-name:var(--font-ui)] text-[12px] font-semibold uppercase tracking-widest text-[color:var(--admin-surface)] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          disabled={approving}
          onClick={() =>
            startApprove(async () => {
              await setTop10Status(initial.id, "approved");
              router.push("/admin/top10");
              router.refresh();
            })
          }
          className="border border-[#5a6b3a] px-4 py-2 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[#8aa85a] hover:bg-[#5a6b3a] hover:text-[color:var(--admin-text)] disabled:opacity-50"
        >
          {approving ? "…" : "Approve now"}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!confirm("Delete this Top 10 item?")) return;
            startTransition(async () => {
              await deleteTop10Item(initial.id);
              router.push("/admin/top10");
            });
          }}
          className="ml-auto border border-[#8a4a2e] px-3 py-1.5 font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-widest text-[#d69a76] hover:bg-[#8a4a2e] hover:text-[color:var(--admin-text)]"
        >
          Delete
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
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  type?: string;
  textarea?: boolean;
}) {
  const cls =
    "mt-1 w-full border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] px-3 py-2 text-[color:var(--admin-text)] outline-none focus:border-[color:var(--admin-accent)]";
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
          rows={3}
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

function FieldNumber({
  label,
  name,
  defaultValue,
  min,
  max,
}: {
  label: string;
  name: string;
  defaultValue: number;
  min: number;
  max: number;
}) {
  return (
    <label className="block">
      <span className="font-[family-name:var(--font-ui)] text-[11px] uppercase tracking-[0.15em] text-[color:var(--admin-muted)]">
        {label}
      </span>
      <input
        type="number"
        name={name}
        defaultValue={defaultValue}
        min={min}
        max={max}
        className="mt-1 w-full border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)] px-3 py-2 text-[color:var(--admin-text)] outline-none focus:border-[color:var(--admin-accent)]"
      />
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
