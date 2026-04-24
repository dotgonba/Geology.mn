# Geology.mn

Modern rebuild of Geology.mn — a bilingual (EN / MN) geology journal with
editorial, archive, forum, admin console, and a geologists directory. Built
on Next.js 16 App Router + Supabase Postgres + Drizzle ORM + Tailwind v4 +
Auth.js v5.

## Current state

| Area | Status | Notes |
|------|--------|-------|
| Phase 0 · scaffold | ✓ | Next 16, React 19, Tailwind v4, design tokens, i18n routing, editorial primitives |
| Phase 1a · articles | ✓ | 262 articles migrated + homepage feed |
| Phase 1b · reference | ✓ | 181 minerals + 216 glossary terms |
| Phase 1c · users | ✓ | 62 users (4 admins + 58 contributors) |
| Phase 1d · forum | ✓ | 26 sections · 54 threads · 120 posts, read-only archive |
| Phase 1e · legacy redirects | ✓ | `/index.php?id=…` 301s to canonical new URLs |
| Bonus Phase 1 | ✓ | Category pages, directory (458 geologists), search, SEO |
| **Phase 3a · auth** | ✓ | Auth.js v5 + credentials + bcrypt + password reset flow |
| **Phase 3b · admin shell** | ✓ | Dark editorial console at `/admin`; admin/editor only |
| **Phase 3c · article editor** | ✓ | List / new / edit / delete with bilingual translation siblings |
| **Phase 3d · Top 10 review** | ✓ | URL-paste → metadata fetch → approve; homepage surfaces approved items for current ISO week |
| **Phase 3e · media library** | ✓ | Vercel Blob uploads (when `BLOB_READ_WRITE_TOKEN` is set) |
| **Phase 3f · comments** | ✓ | Moderation queue (empty until public form lands) |
| **Phase 3 · user management** | ✓ | Role changes, reset-link issuance |
| Phase 4 · Top 10 auto-crawler | — | RSS ingest feeding same review queue |
| Phase 4 · public commenting form | — | Needs CSRF + rate limit |
| Phase 4 · forum posting | — | Same as commenting |
| Phase 5 · deploy | — | Needs GitHub remote + Vercel wiring |

## Repository layout

```
Geology.mn/
├── app/                # Next.js app (source of truth)
├── design/             # Claude Design bundle (gitignored)
└── wetransfer_.../     # Legacy MySQL dump + public_html (gitignored)
```

## Stack

- **Framework**: Next.js 16 App Router + TypeScript + React 19
- **Styling**: Tailwind v4 with CSS `@theme` tokens. Two scopes: parchment (public site) + admin dark (`.admin-scope`)
- **Fonts**: EB Garamond + Inter + JetBrains Mono via `next/font`
- **Database**: Supabase Postgres 17 + Drizzle ORM (schema-first via `drizzle-kit push`)
- **Auth**: Auth.js v5 beta, Credentials provider, JWT sessions, bcryptjs
- **Media**: Vercel Blob (new uploads) + `/public/legacy/` (1,750 migrated files, ~72 MB)
- **Search**: Postgres ILIKE across titles + article deks
- **Emails**: Resend stub (dev logs links to server console; wire `RESEND_API_KEY` to send for real)

## Local development

```bash
cd app
pnpm install
# .env.local needs DATABASE_URL, DIRECT_DATABASE_URL, AUTH_SECRET
pnpm dev
```

Open <http://localhost:3000> — the proxy redirects to your preferred locale.

### Admin credentials for local testing

`scripts/test-auth-flow.mjs` already created `sarah@admin.geology.mn` with
password `test-password-1234`. Sign in at <http://localhost:3000/mn/sign-in>
and you'll land on `/admin`.

To activate any other migrated user, go to `/admin/users` → "reset link" →
paste the displayed URL into a browser to set a password.

## Available commands

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Next dev server |
| `pnpm build` | Production build (29 routes) |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm db:push` | Apply schema to Supabase |
| `pnpm db:studio` | Drizzle Studio |
| Migration scripts | `pnpm tsx scripts/migrate/0{1..8}-*.ts` — each is idempotent |

## Conventions

- **Commits**: conventional format (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`)
- **URLs**: `/en/…` and `/mn/…` with hreflang
- **Admin guard**: `/admin/*` requires `role ∈ {admin, editor}`; enforced in `app/admin/layout.tsx`
- **Migrations**: quality-over-quantity — aggressive filters, idempotent, dry-run-friendly

## What's NOT in yet (next priorities)

1. **Production deploy**: needs a GitHub remote + Vercel project + env-var set.
2. **Public commenting form + new forum posting**: schema exists; UI + auth gating + rate limiting still to wire.
3. **TipTap rich editor**: article body is HTML textarea today.
4. **Top 10 auto-crawler**: manual URL-paste works; RSS cron is Phase 4.
5. **Resend email delivery**: reset links are logged to console; flip to live email by setting `RESEND_API_KEY`.

## Environment variables

See `app/.env.example`. Required now: `DATABASE_URL`, `DIRECT_DATABASE_URL`, `AUTH_SECRET`. Enable on demand: `BLOB_READ_WRITE_TOKEN` (media uploads), `RESEND_API_KEY` (live email).
