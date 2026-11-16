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
