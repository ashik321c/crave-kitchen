# LOG — ERP-20261116-7IBG
[ERP-20261116-7IBG | 00:05 | AGENT-1 | PHASE-0 | INFO] Brief compiled from owner's restaurant-erp-agent-prompt.md; owner replied "confirmed"; 4 open questions resolved with recommended defaults
[ERP-20261116-7IBG | 00:06 | AGENT-2 | PHASE-1 | INFO] Project ID issued; workspace initialised
[ERP-20261116-7IBG | 00:08 | AGENT-2 | PHASE-2 | WARN] odoo.com/.../restaurant/kitchen_display.html returned 404 — discarded
[ERP-20261116-7IBG | 00:08 | AGENT-2 | PHASE-2 | WARN] docs.frappe.io/.../pos-closing-entry is a stock-closing page — discarded
[ERP-20261116-7IBG | 00:09 | AGENT-2 | PHASE-2 | INFO] 3 references verified (Odoo restaurant, Odoo preparation display, ERPNext POS)
[ERP-20261116-7IBG | 00:10 | AGENT-2 | PHASE-3 | INFO] Owner instruction "make as you send me final link" — Gate 1/Gate 2 waived by owner; build runs straight through to delivery
[ERP-20261116-7IBG | 00:20 | AGENT-3A | PHASE-4 | ERROR] Preview pane renders file:// as data: snapshot — hash navigation not testable
[ERP-20261116-7IBG | 00:21 | AGENT-3A | PHASE-4 | FIX] LOOP-BREAK: switching from file:// preview to local static server (python http.server blocked by sandbox cwd → node scripts/serve.mjs)
[ERP-20261116-7IBG | 00:22 | AGENT-3A | PHASE-4 | ERROR] Server bound 4173 while preview assigned 4174
[ERP-20261116-7IBG | 00:23 | AGENT-3A | PHASE-4 | FIX] serve.mjs now honours PORT — resolved
[ERP-20261116-7IBG | 00:26 | AGENT-4 | PHASE-6 | WARN] Axis label rounding (₹12.5k shown as ₹13k) — fixed in fk()
[ERP-20261116-7IBG | 00:30 | AGENT-2 | PHASE-6 | FIX] Security pass: backup import could inject markup via enum fields — strict schema + refuse on failed integrity
[ERP-20261116-7IBG | 00:32 | AGENT-4 | PHASE-6 | INFO] Output review PASS WITH NOTES
[ERP-20261116-7IBG | 00:33 | AGENT-5 | PHASE-7 | INFO] Senior review APPROVED (scores in reviews/senior-review.md)
[ERP-20261116-7IBG | 07:40 | AGENT-2 | PHASE-5 | INFO] Owner request: waiter ordering page whose orders reach the kitchen on other devices — classified STRUCTURAL (data layer); owner said "yes" to the proposed approach
[ERP-20261116-7IBG | 07:47 | AGENT-4 | PHASE-6 | INFO] Two-device harness (scripts/test/harness.html): waiter→kitchen sync, ready alert, add items (K0002), concurrent orders numbered 2 and 3 uniquely, verify 7/7
[ERP-20261116-7IBG | 07:52 | AGENT-2 | PHASE-6 | INFO] Published v2 with db + user capabilities; seeded shared/config, live/stock, counters/main; rules checked: view reads menu, interact cannot write config
[ERP-20261116-7IBG | 08:05 | AGENT-2 | PHASE-3 | INFO] PLAN-v2 APPROVED by owner (Gate 3) — building hosted version in web/
[ERP-20261116-7IBG | 08:50 | AGENT-3B | PHASE-4 | WARN] Prisma `migrate diff` needs DATABASE_URL — started local PGlite test DB on :5544
[ERP-20261116-7IBG | 09:20 | AGENT-4 | PHASE-6 | INFO] api-smoke 44/44 PASS; browser QR flow PASS
[ERP-20261116-7IBG | 09:25 | AGENT-5 | PHASE-7 | INFO] Senior review v2 APPROVED

## 2026-11-18 · M-final deploy (owner approved "YES, deploy")
- Vercel project `crev-kitchen` (team ashyyyy); Neon Postgres `crev-kitchen-db`, region sin1 (owner accepted Neon terms in browser); functions region sin1.
- Env: Neon vars (auto), OWNER_PIN (sensitive, production), DB_POOL_MAX=3, APP_URL. Owner PIN kept in local gitignored OWNER-PIN.txt, never printed.
- Build fixes: sync-ui falls back to pre-synced public/staff.html when deploying web/ alone; migrations use DATABASE_URL_UNPOOLED; `.vercelignore`; `vercel.json` framework=nextjs (first deploy 404'd as preset "Other").
- Build log: migration 0001_init applied; seeded 48 dishes, 14 tables, Owner account.
- Live checks 8/8 PASS: owner login, state, QR sheet, customer menu via QR, customer order pending → seen by staff → rejected (no bill number used), anonymous blocked; security headers present.
- Live URL: https://crev-kitchen.vercel.app

## 2026-11-20 · fix-3: staff login on desktop
- Login box was squeezed into the hidden sidebar column on wide screens; login-mode now uses one column (centered).
- Keyboard PIN entry on login (0–9, Backspace, Enter). Verified live: 1400px window, box centered, keys fill dots.

## 2026-11-20 · Owner support + /menu
- OWNER-PIN.txt PIN line found erased; on owner's explicit request Owner PIN reset to 0000 in prod DB (bcrypt hash, lockout cleared); login verified; stale file deleted. Owner advised to change it.
- Added public /menu page + menu QR card on /qr. tsc OK; local check (48 dishes, veg filter 34 veg / 0 non-veg, no private fields); deployed; live /menu 200.

## 2026-11-20 · M7–M10 (PLAN-v3)
- Owner approved PLAN-v3; mid-build owner asked for (a) Supabase database (own account) and (b) Kuzhimandi-style menu with Quarter/Half/Full — both confirmed via questions.
- Migrations 0002 (photos/sizes/takeaway, add-only) and 0003 (menu replacement). Tests 69/69; browser checks at 375 px; offline integrity 7/7.

## 2026-11-20 · Supabase move (in progress)
- Team forces production env vars to Secret → can't read SUPABASE_DATABASE_URL locally. Added one-time `web/scripts/move-to-supabase.mjs` run inside the Vercel build (guarded by MOVE_FROM_NEON=1 + empty Supabase; verifies counts/totals/counters; any error fails the build so the live site stays on Neon). Tested locally: copy, re-run skip, bytea/jsonb/timestamps identical.
- prisma.config + move script switch Supabase pooler 6543 → 5432 (session mode) for migrations/copy.
- Deploys 1–2 failed safely before any data change: saved address is the example from the instructions (`postgres.abcdefgh`), not the owner's real Supabase address. Live site unchanged on Neon.
- 2026-11-20 later: owner could not save a working address (team forces Secret; example address kept). Switched to Supabase via Vercel Marketplace (owner accepted terms): `crev-kitchen-db-supabase`, region sin1, free plan, env prefix SB_.
- Migrations applied to Supabase; data copied from Neon with verification (Setting 1, Counter 1, Staff 1, Session 2, MenuItem 46, DishPhoto 0, DiningTable 14, Order 4, OrderItem 7, AuditLog 14; totals and counters match).
- Deployed: runtime uses SB_POSTGRES_URL (transaction pooler) with strict TLS pinned to Supabase Root 2021 CA. Live test: order written to Supabase, absent from Neon. Neon kept as backup (owner decides removal).
- Leftover Secret vars SUPABASE_DATABASE_URL (example value) and MOVE_FROM_NEON need human approval to delete; code ignores them (SB_ vars take priority; move script skips when Supabase has staff).
- 2026-11-20 M-final (v3): owner chose to keep the Vercel-made Supabase. Final live checks all pass (health, staff, menu, credits, photos, QR sheet guarded, HSTS + frame DENY). Production deployment crev-kitchen-i2h4rxsgc → crev-kitchen.vercel.app.

## 2026-11-26 · Handover pack (selling to CREV KITCHEN only)
- Owner confirmed bills B0001–B0011 (Nov 20–21) were tests. Private backup saved to backups/ (gitignored, PIN hashes removed), then erased via the app's "Erase sales data" (14 orders removed, counters 0, audit entry written). Menu 46, tables 14, staff unchanged.
- Added customer privacy notice (/privacy) + links on the customer menu and checkout.
- Owner guide: handover/owner-guide.html → handover/CREV-KITCHEN-Owner-Guide.pdf (5 pages, A4). Button names checked against the app.
- 2026-11-26: owner decided to keep hosting on the developer's Vercel account (no transfer); CREV KITCHEN pays hosting via the developer. Guide updated. Developer to upgrade own Vercel account to Pro (commercial use).
- 2026-11-26: owner confirmed permanent deletion of Neon `crev-kitchen-db` (old pre-move copy). Deleted with --disconnect-all (Neon env vars removed). Redeployed: build on Supabase, all live pages 200, data intact (0 orders, next bill B0001). Only database now: Supabase `crev-kitchen-db-supabase`.

## 2026-11-26 · Customer menu redesign
- Owner asked for a green, hand-drawn tea-shop style (inspired by Kerala chayakada menus; own artwork, no copying), then "simple, standard". Result: green chalkboard background, Caveat/Kalam handwriting (self-hosted via next/font), original SVG doodles (Doodles.tsx) per category, House specials strip, framed photos with a richer colour filter, paper-style order sheets.
- Photo upgrade attempt via Openverse (commercial-use licences): no clearly better images for these dishes; kept current photos. Recommended owner's own photos for a premium look.
- Checked at 375 px locally and live; no console errors.

## 2026-12-19 · Database paused
- Live /menu, /privacy, /credits returned 500: Supabase free project paused after inactivity (pooler: "tenant/user … not found"). Data intact; needs "Restore project" in Supabase (owner action).
- Added daily keep-awake: /api/health?db=1 runs `select 1`; Vercel cron 01:30 UTC (07:00 IST). To deploy after the restore (build runs migrations against Supabase).
- 2026-12-19 fix: could not restore the paused project without the owner's dashboard login, and disconnecting it needs the owner's approval. Created a fresh free Supabase resource `crev-kitchen-db` (sin1) via Vercel, connected as SB2_ (app prefers SB2_ over SB_), ran migrations, restored config from the 26 Nov backup (46 dishes, 14 tables with the same QR tokens, Owner PIN 0000 re-hashed, audit log), deployed with the daily keep-awake cron.
- Live test 21/21 PASS incl. full order flow (QR order → accept → kitchen → served → UPI), test orders erased; next bill B0001.
- Old suspended resource `crev-kitchen-db-supabase` still connected (SB_ vars, unused); owner can disconnect/delete it. Docs updated; added handover/CREV-KITCHEN-Go-Live-Checklist.pdf.

## 2026-12-20 · Production cost report
- handover/production-cost-report.html (artifact https://claude.ai/artifact/6rn7AuoszuNX9te8voHtV8). Prices read 20 Dec 2026 (Vercel pricing/docs/ToS, Supabase pricing, Vercel CLI domain price US$11.90). Per-request CPU/memory/transfer measured from crev-kitchen Vercel usage 20 Nov–20 Dec. Totals: ₹3,412/mo as quoted, ₹5,689/mo with Supabase Pro (₹88/US$). Vercel team still on Hobby: upgrade to Pro before go-live.
