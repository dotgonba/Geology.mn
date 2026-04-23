import type { ComponentProps, ReactNode } from "react";

/**
 * Small-caps editorial label. UI font, tight tracking, uppercase.
 */
export function SmallCap({
  children,
  className = "",
  ...rest
}: { children: ReactNode; className?: string } & ComponentProps<"span">) {
  return (
    <span
      className={`font-[family-name:var(--font-ui)] text-[10px] font-semibold uppercase tracking-[0.2em] ${className}`}
      {...rest}
    >
      {children}
    </span>
  );
}

/**
 * Mono metadata — for coordinates, dates, strata codes, GPS, section numbers.
 */
export function Meta({
  children,
  className = "",
  ...rest
}: { children: ReactNode; className?: string } & ComponentProps<"span">) {
  return (
    <span
      className={`font-[family-name:var(--font-mono)] text-[11px] tracking-wide text-ink-muted ${className}`}
      {...rest}
    >
      {children}
    </span>
  );
}

/**
 * Hairline rule — soft, inky.
 */
export function Rule({ className = "" }: { className?: string }) {
  return (
    <div
      className={`h-px bg-[color:var(--rule-soft)] ${className}`}
      role="separator"
      aria-hidden="true"
    />
  );
}

/**
 * Double rule — two ink hairlines stacked. Used above/below the masthead nav.
 */
export function DoubleRule({ className = "" }: { className?: string }) {
  return (
    <div className={className} role="separator" aria-hidden="true">
      <div className="h-px bg-ink" />
      <div className="h-0.5" />
      <div className="h-px bg-ink" />
    </div>
  );
}

/**
 * Drop cap — initial letter for long-form prose.
 */
export function DropCap({ children }: { children: string }) {
  return (
    <span className="float-left mr-2 mt-1 font-[family-name:var(--font-display)] text-6xl font-semibold leading-none text-ink">
      {children}
    </span>
  );
}
