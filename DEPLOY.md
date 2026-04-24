# Deploying Geology.mn

Step-by-step guide to take the current local build to a live Vercel deployment.
Most steps take ~5 minutes; the whole process should be under an hour end-to-end.

## 0 · What you need

- [x] Supabase project (already done — `cchkgvgicntbenvzyjha`)
- [ ] GitHub account + new empty repo (recommended name: `geology-mn`)
- [ ] Vercel account (free tier is fine; sign in with GitHub)
- [ ] (Optional) A `RESEND_API_KEY` for live password-reset emails
- [ ] (Optional) The `geology.mn` domain if you own it; otherwise ship on
      Vercel's auto-generated `geology-mn-<hash>.vercel.app`

## 1 · Push code to GitHub

```bash
cd C:\Users\admin\Desktop\Geology.mn
# Create the repo on github.com/new first, then:
git remote add origin https://github.com/ogidudu12/geology-mn.git
git branch -M main
git push -u origin main
```

Expect a one-time "Everything up-to-date" after push completes. If git asks
to authenticate, GitHub CLI (`gh auth login`) or a personal-access-token
both work.

## 2 · Rotate the Supabase DB password

The one in the current `.env.local` was pasted into chat transcripts.
Go to Supabase dashboard → Project Settings → Database → Reset database
password. Save the new password somewhere safe; you'll paste it into
Vercel env vars next, and back into `app/.env.local` locally.

## 3 · Create the Vercel project

1. [vercel.com/new](https://vercel.com/new) → pick your GitHub repo `geology-mn`
2. **Root directory**: `app` (the Next.js app is nested)
3. **Framework preset**: Vercel auto-detects `Next.js`. Leave defaults.
4. **Environment variables** — add all of these at project-create time:
   - `DATABASE_URL` — pooled Supabase URL (port **6543**, with `?pgbouncer=true`)
   - `DIRECT_DATABASE_URL` — direct Supabase URL (port **5432**)
   - `NEXT_PUBLIC_SUPABASE_URL` — `https://cchkgvgicntbenvzyjha.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` — Supabase secret key
   - `AUTH_SECRET` — **regenerate** (don't reuse the one in .env.local that was shared). Quick: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
   - `AUTH_URL` — `https://<your-vercel-url>` (fill in after first deploy; for initial deploy leave blank, Auth.js auto-detects)
   - `RESEND_API_KEY` — optional; leave blank for now
   - `RESEND_FROM` — optional; leave at `Geology.mn <onboarding@resend.dev>` or your verified sender
   - `BLOB_READ_WRITE_TOKEN` — optional; only needed for media uploads
5. Click **Deploy**. First build takes ~3 min.

## 4 · Post-deploy smoke test

Hit these URLs on the fresh deployment:

- `/` — 307 to `/mn` (or `/en` based on Accept-Language)
- `/mn` — homepage with article list
- `/mn/articles/<any-slug>` — article renders
- `/mn/minerals` — 181 minerals listed
- `/mn/glossary` — 216 glossary terms
- `/mn/forum` — archived forum sections
- `/mn/sign-in` — login form
- `/admin` — 307 to sign-in (since you're not authed)
- `/sitemap.xml` — XML sitemap generates
- `/robots.txt` — robots.txt served

If any page 500s, check Vercel → Logs for the failing function and make
sure every env var is set.

## 5 · Create your admin account

On the live site:

1. Visit `/mn/sign-in`
2. Click "Forgot password?"
3. Enter `sarah@admin.geology.mn` (or any admin email from the migrated admins — see `/admin/users` once signed in)
4. Check Resend's dashboard (or server logs, if no RESEND_API_KEY yet) for the reset link
5. Set a password; sign in
6. Go to `/admin` → `/admin/users` → change your email + promote a real user to admin, then delete the placeholder `@admin.geology.mn` row

## 6 · (Optional) Custom domain

If you own `geology.mn`:

1. Vercel project → Settings → Domains → Add `geology.mn`
2. Add the DNS records Vercel shows (`A` for apex, `CNAME` for `www`)
3. Wait for DNS to propagate (~5 min to a few hours)
4. Update `AUTH_URL` in Vercel env to `https://geology.mn`
5. Redeploy from Vercel dashboard

## 7 · (Optional) Live email via Resend

1. [resend.com/signup](https://resend.com/signup) — free tier gives 3000 emails/month
2. Add `geology.mn` as a sending domain; copy the DNS records Vercel shows; add them to your domain registrar
3. Wait for domain verification (few minutes to an hour)
4. API Keys → create a new key → copy
5. Vercel → project → Settings → Environment Variables:
   - `RESEND_API_KEY` = the new key
   - `RESEND_FROM` = `Geology.mn <no-reply@geology.mn>` (or whatever address on your verified domain)
6. Redeploy

## 8 · (Optional) Media uploads via Vercel Blob

1. Vercel project → Storage → Create Database → Blob
2. Connect to the project; Vercel auto-populates `BLOB_READ_WRITE_TOKEN`
3. Redeploy
4. Upload via `/admin/media`

## Rollback

If a deploy goes sideways:

```
Vercel dashboard → Deployments → pick the previous green deploy → "Promote to Production"
```

Code-side rollback:

```bash
git revert <bad-commit>
git push
```

## Database migrations post-deploy

Schema changes live in `app/src/db/schema/**`. To apply them to the production DB:

```bash
# From local:
pnpm db:push
```

`drizzle-kit push` reads `DIRECT_DATABASE_URL` from `.env.local` — make
sure it points at the production DB, run, then point back to dev if you
keep them separate. (Supabase has "branching" for zero-downtime schema
changes if you later want that.)
