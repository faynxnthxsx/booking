# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

`equipment-booking-system` — a Next.js 16 (App Router, React 19) app for booking/borrowing equipment (cameras, lenses, mics, etc.). UI is bilingual (Thai default, English) and much of the code, comments, and UI copy is written in Thai. The app root is `booking/` (the repo top level only contains that folder, which is its own git repo).

## Commands

Run all commands from `booking/`:

```bash
npm install
npm run dev      # start dev server (http://localhost:3000)
npm run build    # production build
npm run start    # serve production build
npm run lint     # eslint (flat config, eslint-config-next core-web-vitals + typescript)
```

There is no test framework configured.

## Environment

Requires `.env` / `.env.local` with, at minimum:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase (the only data layer; see below)
- `RESEND_API_KEY` — for `lib/email.ts`, which is called from the approve/reject/return flows (see API routes below)

`.env.local` also defines `DATABASE_URL`, `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, `LINE_ACCESS_TOKEN`/`LINE_CHANNEL_ID`, `NEXTAUTH_SECRET`/`NEXTAUTH_URL`, `CRON_SECRET`, `TZ` — none of these are referenced anywhere in the current code; treat them as leftovers from an earlier or planned iteration, not as documentation of real integrations.

## Architecture

### Data layer: Supabase only
All data access — in both route handlers (`app/api/**/route.ts`) and client components — goes through `@supabase/ssr` directly against Postgres tables managed in Supabase: `equipment`, `requests`, `departments` (schema in `supabase_schema.sql`, RLS policies in `supabase_rls.sql`, a patch for columns missing from an older `requests` table in `supabase_fix_requests.sql`, and write-tightening triggers in `supabase_fix_rls_writes.sql` — these four SQL files, run in that order via the Supabase SQL Editor, are the actual source of truth for the schema; there is no ORM or migrations folder). RLS is enabled: SELECT is public on all three tables; INSERT/DELETE are gated per-table (admin-only for equipment/department writes, `auth.uid() = user_id` for creating your own request).

**UPDATE is the tricky one.** The base policies (`equipment_update_authenticated`, `requests_update_authenticated` in `supabase_rls.sql`) only check `auth.uid() is not null` — any logged-in user, not just admins or owners. That alone would let any authenticated user rewrite any column of any row directly via the browser Supabase client (self-approve their own request, edit someone else's, retitle equipment), completely bypassing the admin checks in the API routes, since those checks only protect the *routes*, not the table. `supabase_fix_rls_writes.sql` adds `BEFORE UPDATE` triggers (`requests_update_guard`, `equipment_update_guard`) on top of those policies that allow non-admins exactly one transition each — their own request `APPROVED → RETURNED`, and the matching equipment `status → AVAILABLE` — and reject every other column change or row they don't own, no matter which client makes the call. If you add a new "any logged-in user can update X" flow, update the corresponding guard trigger, not just the app-layer check.

Almost every route handler and several client components re-declare their own `createServerClient`/`createBrowserClient` inline with the cookie-forwarding boilerplate, rather than importing the shared helpers:
- `lib/supabase.ts` — browser client singleton (`supabase`)
- `lib/supabase-server.ts` — `createSupabaseServerClient()` for route handlers
- `lib/admin.ts` — `getSupabaseAndAdmin()`, a server helper that returns `{ supabase, isAdmin }` in one call; used by `app/api/admin/requests/route.ts` and the write handlers in `app/api/equipment/route.ts`

Prefer these over inlining a new client when touching this code, but don't be surprised to find copy-pasted client setup elsewhere (e.g. `app/api/requests/[id]/return/route.ts` still inlines its own client rather than using `lib/supabase-server.ts`).

**"Is this user an admin" is centralized in `lib/isAdmin.ts`** — a pure function (`isAdminUser(user)`, no server-only APIs) checking `user_metadata.role === 'ADMIN'` OR email in `['fay123nani@gmail.com', 'non0987654321nani@gmail.com']`. `lib/admin.ts` (server route handlers), `proxy.ts` (edge middleware), `Navbar.tsx` (client nav rendering), and `check-role/page.tsx` (post-login redirect) all import it — this used to be four separately-typed-out copies that could silently drift (and did: `check-role` briefly only checked `role`, not the email allowlist, which 404'd real admins — see Auth & routing). The Postgres `is_admin()` function in `supabase_rls.sql` is still a separate copy by necessity (different runtime); keep it in sync by hand if the rule ever changes.

### Auth & routing
- Auth is Supabase (email/password + Google OAuth), both handled in `app/[locale]/login/page.tsx` (component `AuthPage`, not under the `(main)` route group, so it renders without `Navbar`). There's no "remember me" / persistent-session toggle — Supabase's browser client already persists sessions by default, so every login is effectively "remembered" already.
- Password reset is real, via Supabase's own flow: the login page's "Forgot Password?" switches to an inline mode that calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: .../reset-password })`; `app/[locale]/reset-password/page.tsx` is where the emailed link lands — it waits for Supabase's client SDK to exchange the URL's recovery token for a session (`onAuthStateChange` `PASSWORD_RECOVERY`, with a 2s fallback to an "invalid/expired link" state if no session shows up), then calls `supabase.auth.updateUser({ password })`. Because the recovery token arrives in the URL **hash fragment** (never sent to the server), `/reset-password` has to be explicitly exempted from `proxy.ts`'s login gate (see below) — the server can't see it's a legitimate recovery visit.
- `proxy.ts` is the Next.js middleware (Next 16 renamed `middleware.ts` → `proxy.ts`). It runs `next-intl` locale routing and an auth/admin gate in one pass: **every route requires a logged-in user except `/login`, `/reset-password`, and `/check-role`** (`isProtectedPage = !isAuthPage && !isResetPasswordPage && !isCheckRolePage`; `/api/**` is excluded from the middleware matcher entirely, so API-level auth has to be checked in the route handler itself — see `stats/route.ts` for the pattern). Logged-in users hitting `/login` get redirected away (to `/admin/departments` if admin, `/equipment` otherwise); non-admins hitting any `/admin` path get redirected to `/equipment`. Adding a new public page means adding it to this exemption list, not just to `isAuthPage`.
- **`/check-role` must stay exempt from the login gate — this was a real, shipped bug.** Google OAuth's `redirectTo` lands on `/${locale}/check-role` as a full top-level browser navigation (not a client-side `router.push`), carrying a `?code=` the *client* SDK has to exchange for a session on mount. The very first server-side hit to that URL has no session cookie yet. When `isProtectedPage` covered `/check-role`, the middleware bounced that request straight back to `/login` before the page's own JS ever ran — so anyone signing in via Google got stuck in a login→check-role→login loop, while email/password login looked fine (its cookie is already set client-side before `router.push` fires, so it never hit the gap). If you ever tighten the auth gate again, keep `/check-role` (and any other OAuth-return destination) exempt, and test the *Google* login path specifically, not just email/password — they exercise different code paths at the middleware level.
- OAuth code exchange: `app/api/auth/callback/route.ts`. Redirects to `${origin}/${locale}/profile` afterward, reading `locale` from the `NEXT_LOCALE` cookie next-intl sets (defaults to `th` if absent) — no longer hardcoded.
- After login, users are sent to `/[locale]/check-role` (`app/[locale]/(main)/check-role/page.tsx`), which client-side computes the same admin check as everywhere else (`user_metadata.role === 'ADMIN'` OR email in the hardcoded allowlist) and routes to `/[locale]/admin/departments` (admin) or `/[locale]` (everyone else). It used to check `role === 'ADMIN'` only and redirect to bare `/[locale]/admin` — since there's no `admin/page.tsx` (only `admin/departments`, `admin/equipment`, `admin/requests` exist), any account admin *only* via the email allowlist would land on a real 404 straight after logging in, while any account admin via metadata would 404 too since bare `/admin` never had a page. Verified fixed with a real login (not just code reading) — this exact class of bug (right in code review, wrong in an actual click-through) has bitten this app twice now, see `/check-role` auth-gate note above.

### Internationalization
- `next-intl` with locales `['en','th']`, default `th`, `localePrefix: 'always'` — every route is under `/[locale]/...`.
- Config: `i18n/request.ts` (loads `messages/{locale}.json`), wired via `next.config.ts`. Translations live in `messages/en.json` and `messages/th.json`.
- All pages live under `app/[locale]/`. The `(main)` route group holds pages that share `Navbar` via `(main)/layout.tsx`: dashboard (`page.tsx`), `equipment`, `request`, `return`, `track`, `profile`, `check-role`, `admin/equipment`, `admin/departments`, `admin/requests`. `(main)/calendar/CalendarClient.tsx` exists but has no `page.tsx` next to it — `/calendar` is not currently a live route despite the component being fully built (uses `react-big-calendar`); treat it as dead/unwired UI, not a route to rely on.

### API routes (`app/api/`) vs. direct client-side Supabase writes
Some flows go through a route handler; others write straight to Supabase from the client component. Don't assume every mutation has a corresponding API route — check the page first.

- `equipment/route.ts` — GET (public), POST/PATCH/DELETE (admin-only via `lib/admin.ts`) against the `equipment` table. This one is actually used by the admin equipment UI.
- There is no `app/api/requests` collection route (POST/GET) — it existed at one point but was dead code (`app/[locale]/(main)/request/page.tsx` always inserted into `requests` directly via the browser Supabase client instead, and Track shows "my own requests" via a direct query too), so it was deleted. Don't recreate it without first checking whether anything actually needs it.
- `admin/requests/route.ts` — PATCH only. The real approve/reject workflow: admin-gated via `getSupabaseAndAdmin()`, flips `requests.status` to `APPROVED`/`REJECTED`, sets `equipment.status = 'BORROWED'` on approval, and calls `sendApprovalEmail`/`sendRejectionEmail` from `lib/email.ts`. Driven by `app/[locale]/(main)/admin/requests/page.tsx`.
- `requests/[id]/return/route.ts` — POST. Marks a request `RETURNED`, flips the equipment back to `AVAILABLE`, computes days-late, and calls `sendPenaltyEmail` if late. Requires the caller to be the request's own `user_id` or an admin (checked via `getSupabaseAndAdmin()`) — otherwise 403.
- `stats/route.ts` — GET, aggregates dashboard stats (top-borrowed equipment, pending/approved counts, total equipment, 6-month borrow/return trend) by reading straight from `requests`/`equipment`. Requires a logged-in user (401 otherwise) — this is the pattern to copy for any other route that should reject anonymous callers, since the page-level middleware doesn't cover `/api/**`. Powers the dashboard (`app/[locale]/(main)/page.tsx`), which calls this instead of querying Supabase directly.
- `auth/callback/route.ts` — exchanges the Supabase OAuth code for a session, then redirects to `/${locale}/profile` (see Auth & routing above).
- There is no `app/api/departments` route — `admin/departments/page.tsx` reads/writes the `departments` table directly via the browser Supabase client.

### QR codes
`react-qr-code` is used to render QR codes (equipment page, track page — encodes a request's id as its ticket QR). There's no QR *scanner* — `html5-qrcode` and the old scanner page it powered were both removed since nothing referenced them after the Supabase migration.

### Other pieces
- `lib/email.ts` — Resend helpers (`sendApprovalEmail`, `sendRejectionEmail`, `sendPenaltyEmail`), called from `admin/requests/route.ts` and `requests/[id]/return/route.ts` respectively (see API routes above).
- `skills-lock.json` — Claude Code skills (`pbakaus/impeccable`: adapt, arrange, audit, colorize, frontend-design, normalize, polish) available for frontend/design work in this repo.

## Known issues / gotchas (this is an early-stage project; git history shows a recent full migration off Prisma/NextAuth onto Supabase — expect rough edges from that transition)

- `/calendar` has a fully-built `CalendarClient.tsx` but no `page.tsx`, so the route doesn't exist — don't assume it's reachable. Undecided whether this should be wired up (add a `page.tsx`) or deleted; ask before doing either.
- Setting up a fresh Supabase project for this app requires running all four `supabase_*.sql` files, in order, via the Supabase SQL Editor: `supabase_schema.sql` → `supabase_rls.sql` → `supabase_fix_requests.sql` → `supabase_fix_rls_writes.sql`. None of this happens automatically — there's no migration runner.
- In dev, switching locale on the profile page (or any navigation that changes the `[locale]` segment) reliably logs a benign React 19 console warning — `Encountered a script tag while rendering React component` — coming from `next-themes`'s internal FOUC-prevention script remounting. It only shows as a small non-blocking "N Issue" dev-overlay badge (verified with Playwright: no blocking overlay, page stays fully interactive) and doesn't exist in production builds. Don't chase this as a functional bug; it's next-themes + React 19 interaction noise, not something in this app's own code.
- Editing `proxy.ts` (middleware) mid-session and relying on Turbopack's hot reload to pick it up has been unreliable in practice — if auth/redirect behavior looks stale or inconsistent with the current file content after editing it, do a full dev-server restart (kill the process, `rm -rf .next`, `npm run dev` again) before debugging further, not just a browser refresh.
- Before declaring an auth-flow change safe, test **both** email/password *and* Google login, not just one. They exercise different code paths at the middleware level (email/password's session cookie is set client-side before the redirect fires; Google's OAuth return is a full top-level navigation that arrives with no session cookie yet) — a change can look completely fine on one and break the other silently, as happened with `/check-role`'s auth-gate exemption above.
