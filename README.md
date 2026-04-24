# Geology.mn

Modern rebuild of Geology.mn — a bilingual (EN / MN) geology journal with
editorial, archive, forum, admin console, geologists directory, and an
auto-crawled weekly Top 10. Built on Next.js 16 App Router + Supabase
Postgres + Drizzle ORM + Tailwind v4 + Auth.js v5.

## Current state

| Area | Status | Notes |
|------|--------|-------|
| Phase 0 · scaffold | ✓ | Next 16, React 19, Tailwind v4, design tokens, i18n routing, editorial primitives |
| Phase 1a · articles | ✓ | 262 articles migrated + homepage feed |
| Phase 1b · reference | ✓ | 181 minerals + 216 glossary terms |
| Phase 1c · users | ✓ | 62 users (4 admins + 58 contributors) |
| Phase 1d · forum | ✓ | 26 sections · 54 threads · 120 posts |
| Phase 1e · legacy redirects | ✓ | `/index.php?id=…` 301s to canonical new URLs |
| Phase 1 bonus | ✓ | Category pages, directory (458 geologists), search, SEO |
| Phase 3a · auth | ✓ | Auth.js v5 + credentials + bcrypt + password reset flow |
| Phase 3b · admin shell | ✓ | Dark editorial console at `/admin`; admin/editor only |
| Phase 3c · article editor | ✓ | List / new / edit / delete with bilingual siblings |
| Phase 3d · Top 10 review | ✓ | URL-paste → metadata fetch → approve |
| Phase 3e · media library | ✓ | Vercel Blob uploads |
| Phase 3f · comments moderation | ✓ | Queue with approve/flag/delete |
| Phase 3 · user management | ✓ | Role changes, reset-link issuance |
| **Phase 4a · live email** | ✓ | Resend SDK; falls back to console in dev |
| **Phase 4b · public comments** | ✓ | Auth-gated form under articles + rate-limit |
| **Phase 4c · forum posting** | ✓ | New threads + replies with auth-gating |
| **Phase 4d · TipTap editor** | ✓ | Rich editor for admin article body |
| **Phase 4e · Top 10 auto-crawler** | ✓ | RSS ingest + Vercel Cron + manual trigger |
| **Phase 5a · deploy prep** | ✓ | vercel.json + DEPLOY.md runbook |
| Phase 5b · deploy | — | User drives: GitHub repo + Vercel project |
| Phase 6 · design polish | — | Revisit per user preference |

## Repository layout

```
Geology.mn/
├── README.md
├── DEPLOY.md            # end-to-end deploy runbook
├── app/                 # Next.js app (source of truth)
├── design/              # Claude Design bundle (gitignored)
└── wetransfer_.../      # Legacy MySQL dump + public_html (gitignored)
```

## Stack

- **Framework**: Next.js 16 App Router + TypeScript + React 19
- **Styling**: Tailwind v4 `@theme` tokens. Two palettes: parchment (public) + dark (admin scope)
- **Fonts**: EB Garamond + Inter + JetBrains Mono via `next/font`
- **Database**: Supabase Postgres 17 + Drizzle ORM
- **Auth**: Auth.js v5 beta, Credentials + bcrypt, JWT sessions
- **Rich editor**: TipTap with StarterKit + Link + Image + Placeholder
- **Media**: Vercel Blob (new uploads) + `/public/legacy/` (1,750 migrated files)
- **Email**: Resend SDK (dev fallback: server-console log)
- **Crawler**: RSS 2.0 + Atom via fast-xml-parser; Vercel Cron @ Mon 06:00 UTC
- **Search**: Postgres ILIKE across titles + article deks

## Local development

```bash
cd app
pnpm install
# .env.local needs: DATABASE_URL, DIRECT_DATABASE_URL, AUTH_SECRET
pnpm dev
```

Open <http://localhost:3000> — the proxy redirects to your preferred locale.

### Admin credentials for local testing

`scripts/test-auth-flow.mjs` created `sarah@admin.geology.mn` with password
`test-password-1234`. Sign in at <http://localhost:3000/mn/sign-in> to land
on `/admin`. To activate any migrated user, go to `/admin/users` → "reset
link" → paste the link into a browser.

## Available commands

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Next dev server |
| `pnpm build` | Production build (30 routes) |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm db:push` | Apply schema changes to Supabase |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm tsx scripts/migrate/0{1..8}-*.ts` | Idempotent data migrations |

## Conventions

- **Commits**: conventional format (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`)
- **URLs**: `/en/…` + `/mn/…` for public, `/admin/…` no-locale for editorial
- **Admin guard**: `app/admin/layout.tsx` checks `role ∈ {admin, editor}`
- **Writes from the public**: all rate-limited + spam-filtered; comments moderation-gated

## What's left

1. **Production deploy** — see `DEPLOY.md`. You drive GitHub repo creation + Vercel project setup; env vars list is complete in the runbook.
2. **Design polish** — the V1 design has richer details we intentionally simplified; revisit once the content is flowing.
3. **Schema improvements** as need arises (comment threading, article tags UI, etc.)

## Environment variables

See `app/.env.example`. Required now: `DATABASE_URL`, `DIRECT_DATABASE_URL`, `AUTH_SECRET`. Optional (enable features on demand): `BLOB_READ_WRITE_TOKEN` (media uploads), `RESEND_API_KEY` (live email), `CRON_SECRET` (secure the weekly crawler).
