const STYLES: Record<"pending" | "approved" | "rejected", string> = {
  pending: "border-[#9a7f52] text-[#d4a547]",
  approved: "border-[#5a6b3a] text-[#8aa85a] bg-[color:var(--admin-bg)]",
  rejected: "border-[#8a4a2e] text-[#d69a76]",
};

export function StatusBadge({
  status,
}: {
  status: "pending" | "approved" | "rejected";
}) {
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider ${STYLES[status]}`}
    >
      {status}
    </span>
  );
}
