/**
 * Diagonal-stripe earth-tone placeholder for articles that don't have a
 * hero image yet. Mirrors the prototype's GeoPlaceholder.
 */
export function HeroPlaceholder({
  label,
  ratio = "16/9",
  tone = "warm",
  className = "",
}: {
  label?: string;
  ratio?: string;
  tone?: "warm" | "cool" | "earth" | "dark";
  className?: string;
}) {
  const tones: Record<string, [string, string]> = {
    warm: ["#d4c6a8", "#b8a880"],
    cool: ["#8a9ba8", "#6a7b88"],
    earth: ["#9a7f5a", "#7a5f3a"],
    dark: ["#3a2f24", "#26201a"],
  };
  const [a, b] = tones[tone] ?? tones.warm!;

  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{
        aspectRatio: ratio,
        background: `repeating-linear-gradient(135deg, ${a} 0 10px, ${b} 10px 20px)`,
      }}
    >
      {label ? (
        <span
          className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-widest text-ink/60"
          style={{
            background: a,
            padding: "3px 8px",
            border: "1px solid rgba(26,20,16,0.25)",
          }}
        >
          ◦ {label}
        </span>
      ) : null}
    </div>
  );
}
