# Geology.mn

Modern rebuild of Geology.mn — a bilingual (EN / MN) geology journal with
editorial, archive, forum, and a geologists directory. Built on Next.js 16
App Router + Supabase Postgres + Drizzle ORM + Tailwind v4.

## Current state

| Area | Status | Notes |
|------|--------|-------|
| Phase 0 · scaffold | ✓ | Next 16, React 19, Tailwind v4, design tokens, i18n routing, editorial primitives |
| Phase 1a · articles | ✓ | 262 articles migrated from `srcms_news` + `srcms_erdessudlal` |
| Phase 1b · reference | ✓ | 181 minerals + 216 glossary terms, list + detail pages |
| Phase 1c · users | ✓ | 62 real users (4 admins + 58 contributors); legacy passwords opaque, force reset on first login |
| Phase 1d · forum | ✓ | 26 sections · 54 threads · 120 posts, read-only archive |
| Phase 1e · redirects | ✓ | `/index.php?pid=…&id=…` and `/glossary_details.php?id=…` 301 to canonical URLs via `/api/legacy-redirect` |
| Category pages | ✓ | `/[locale]/category/{volcanism,…,hydrology}` |
| Directory (geo) | ✓ | 458 entries from legacy `geo` table at `/[locale]/directory` |
| Site search | ✓ | `/[locale]/search?q=…` across articles + minerals + glossary |
| SEO | ✓ | `/sitemap.xml`, `/robots.txt`, per-page metadata + OpenGraph |
| Phase 2 · V1 polish | — | Current homepage is an intentionally minimal typography-first feed; no pictures on cards per the "simple/modern" directive |
| Phase 3 · admin console | — | Not started; requires Auth.js wiring |
| Phase 4 · Top 10 crawler | — | Not started |
| Phase 5 · deploy | — | Not started; needs Vercel + GitHub remote |

## Repository layout

```
Geology.mn/
├── app/                # Next.js app (source of truth)
├── design/             # Claude Design bundle — reference only (gitignored)
└── wetransfer_.../     # Legacy MySQL dump + public_html assets (gitignored)
```

## Stack

- **Framework**: Next.js 16 App Router + TypeScript + React 19
- **Styling**: Tailwind v4 with CSS `@theme` tokens; EB Garamond + Inter + JetBrains Mono via `next/font`
- **Database**: Supabase Postgres 17 + Drizzle ORM
- **Planned**: Auth.js (Phase 3), Resend (emails), Vercel Blob (media uploads), Vercel Analytics

## Local development

```bash
cd app
pnpm install
# .env.local should already have DATABASE_URL / DIRECT_DATABASE_URL set
pnpm dev
```

Then open <http://localhost:3000> — the proxy redirects to your preferred locale (`/en` or `/mn`).

## Available commands

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Next dev server |
| `pnpm build` | Production build |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint |
| `pnpm db:push` | Apply schema changes to Supabase (schema-first workflow) |
| `pnpm db:studio` | Open Drizzle Studio to browse tables |
| `pnpm tsx scripts/migrate/01-categories.ts` | Seed tag catalog |
| `pnpm tsx scripts/migrate/02-media.ts` | Copy legacy media into `public/legacy/` |
| `pnpm tsx scripts/migrate/03-articles.ts` | Migrate news + long-form articles |
| `pnpm tsx scripts/migrate/04-minerals.ts` | Migrate minerals / rocks / studies |
| `pnpm tsx scripts/migrate/05-glossary.ts` | Migrate glossary |
| `pnpm tsx scripts/migrate/06-users.ts` | Migrate users + admins |
| `pnpm tsx scripts/migrate/07-forum.ts` | Migrate forum (sections + threads + posts) |
| `pnpm tsx scripts/migrate/08-people.ts` | Migrate geologists directory |

All migration scripts are idempotent — safe to re-run.

## Conventions

- **Commits**: conventional format (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`).
- **URLs**: per-language prefixes (`/en/articles/:slug`, `/mn/articles/:slug`).
- **Legacy URL preservation**: `legacy_id` columns + catch-all `/index.php` redirect.
- **Data migration**: aggressive quality filter over comprehensive import — the principle of "worth the work" applies per-table.
- **UI design**: typography-first, minimal; decorative elements get cut when they don't earn their place (no hero images on article cards, trim mode in masthead, etc).

## What's deliberately not in Phase 1

- **Login / signup**: the `users` table holds 62 accounts with legacy passwords in `password_legacy`; they activate on first login via a Phase 3 reset flow.
- **New forum posting**: threads are read-only archive. Posting requires auth.
- **Admin console**: no `/admin` yet — article editor, Top 10 review, media library are Phase 3.
- **Top 10 weekly**: no auto-crawler, no admin review queue. The `top10_items` table is empty; Phase 3–4.
- **Article hero images on cards**: legacy 2008 images didn't meet the "modern/simple" bar. Inline body figures still show on detail pages.

## Environment variables

See `app/.env.example`. Only `DATABASE_URL` and `DIRECT_DATABASE_URL` are needed for the current stage. Other vars (Auth.js secret, Resend, Vercel Blob) activate with later phases.
