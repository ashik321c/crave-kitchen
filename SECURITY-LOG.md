# SECURITY LOG — ERP-20261116-7IBG

## Pass 1 — M1 (2026-11-16)
✅ Output encoding: every user/import string goes through esc() or textContent
✅ No eval / fetch / network calls; no secrets; no external assets
✅ CSV export guards against spreadsheet formula injection (= + - @)
✅ Settled bills immutable; only running orders can be cancelled, with confirmation
🔧 Import hardened: strict schema (enums for type/stage/status/method, integer money) and import refused if any integrity check fails — an injected `<img onerror>` in a method field is now rejected
⚠️ SKIPPED — server-side auth/RBAC, cookies, rate limiting, security headers: no server exists (owner chose offline single file)
⚠️ RISK — no staff login; anyone with the device can cancel orders or erase data (stretch goal: PIN roles)
⚠️ RISK — localStorage is per browser/device; owner must export backups
⚠️ SKIPPED — npm audit: no dependencies

## Pass 2 — fix-1 live sync (2026-11-16)
✅ Shared data access rules: menu/profile (`shared/*`) writable by owner/editors only — verified a Contributor-level write is refused
✅ Order writers need Contributor access; viewers are read-only (UI shows a view-only banner and blocks actions)
✅ Data from other devices is escaped on render like all other input
⚠️ RISK — any Contributor can cancel or settle any bill (no role split yet; PIN roles remain the next step)
⚠️ RISK — two devices settling the same bill in the same second: last write wins (rare)

## Pass 3 — v2 online (2026-11-16)
✅ RBAC in one policy layer (web/src/lib/policy.ts), enforced in every API route; default deny
✅ Input validation with zod on every write route; 64 KB body cap; JSON-only
✅ PINs hashed with bcrypt; httpOnly SameSite=Lax session cookie (Secure in production); sessions hashed in DB; 14 h expiry
✅ Lockout after 5 wrong PINs (5 min) + per-IP login rate limit
✅ Cross-site POST blocked by Origin check (tested)
✅ Customer endpoints: secret 12-char table token, per-IP and per-table rate limits, max 5 pending per table, prices from DB only, no bills/staff data exposed
✅ Injection: Prisma parameterised queries only
✅ Headers: CSP (frame-ancestors none), X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy
✅ No secrets in repo: .env gitignored, .env.example only
⚠️ CSP allows 'unsafe-inline' scripts for the staff app (single-file design); all user text is escaped
⚠️ Rate limiter is in-memory per server instance
🔧 npm audit: zod 4.3.5 had a high-severity memory issue → upgraded to 4.6.7; 0 vulnerabilities remain
