import Link from "next/link";

/**
 * Minimal 404. Styled to match the editorial journal aesthetic.
 * Falls back to /mn if we can't detect locale from URL.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-[640px] flex-col items-center justify-center px-6 py-16 text-center">
      <span className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.2em] text-ink-muted">
        404
      </span>
      <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl italic font-medium leading-tight text-ink">
        The page you're looking for isn't here
      </h1>
      <p className="mt-4 font-[family-name:var(--font-display)] text-base text-ink-soft">
        It may have been moved, deleted, or never existed. Try the home page or
        browse the archive.
      </p>
      <div className="mt-8 flex gap-6 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-widest text-ink-muted">
        <Link href="/mn" className="transition-colors hover:text-brass">
          Монгол
        </Link>
        <Link href="/en" className="transition-colors hover:text-brass">
          English
        </Link>
      </div>
    </main>
  );
}
