# Geology.mn

Modern rebuild of Geology.mn — a bilingual (EN / MN) geology journal with an
editorial admin console, curated weekly world Top 10, rock/mineral database,
glossary, and a modern-lite forum.

## Repository layout

```
Geology.mn/
├── app/                # Next.js 16 application (source of truth)
├── design/             # HTML/CSS/JS design bundle from claude.ai/design (gitignored)
└── wetransfer_.../     # Legacy MySQL dump + public_html assets (gitignored, local only)
```

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind v4
- Supabase Postgres + Drizzle ORM
- Auth.js (Phase 3) + Resend (password resets)
- Vercel hosting + Vercel Blob (media) + Vercel Analytics
- TipTap (Phase 3 — rich editor: tables, math, code, figures, embeds)

## Phases

- [x] **Phase 0** — scaffold, design tokens, bilingual routing, editorial primitives
- [ ] **Phase 1** — Drizzle schema + MySQL → Postgres migration (users, articles, forum, minerals, glossary, media, redirects)
- [ ] **Phase 2** — public site (V1 literary-journal homepage, article reader, Top 10, minerals, glossary, forum threads)
- [ ] **Phase 3** — operable admin console (login, article editor, Top 10 review, media library, users, comments)
- [ ] **Phase 4** — auto-crawler for Top 10 (RSS, scoring, queue)
- [ ] **Phase 5** — SEO polish, sitemap, RSS, accessibility, Lighthouse, deploy

## Local development

```bash
cd app
pnpm install
cp .env.example .env.local   # fill in Supabase / Resend / Vercel Blob
pnpm dev
```

Then open <http://localhost:3000> — the proxy redirects to your preferred
locale (`/en` or `/mn`).

## Conventions

- Commits: conventional format (`feat:`, `fix:`, `chore:`, `docs:` …)
- URLs: per-language prefixes (`/en/articles/slug`, `/mn/нийтлэл/slug`)
- Legacy URL preservation: `legacy_id` columns + catch-all `/index.php` redirect
