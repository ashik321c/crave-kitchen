# SENIOR REVIEW v2 — ERP-20261116-7IBG (AGENT-5)

| Dimension | Score | Notes |
|---|---|---|
| Domain modeling | 5/5 | Pending → accept/merge → running → paid lifecycle models QR ordering cleanly; bill numbers only consumed on accept |
| Data integrity | 5/5 | Integer money, DB CHECK on totals, partial unique index, counter increment inside the transaction (gapless on rollback), conditional updates for settle/cancel/bump |
| Security posture | 4/5 | Single policy matrix + server checks on every route, zod, bcrypt PINs, httpOnly session, lockout, origin check, rate limits, secret QR tokens. Minus: staff app needs `'unsafe-inline'` scripts in CSP; in-memory rate limit is per instance |
| Performance | 4/5 | Incremental polling (`since`, config version) keeps payloads small; indexes on updatedAt/status/createdAt. Polling not push |
| Code quality | 4/5 | Clear lib split (policy, orders, money, auth). Staff UI remains a large single file |
| Maintainability | 4/5 | One staff UI source for offline, link and online modes (`sync-ui`); migrations committed; `.env.example` |
| Process hygiene | 5/5 | Plan approved, logs, test suite, reviews |
| Reference fidelity | 5/5 | Odoo restaurant/preparation display + ERPNext cashier patterns; no copied code/branding |

**Verdict: APPROVED** for deploy.

Recommendations:
1. After deploy, test on real phones over the restaurant Wi-Fi and print one receipt on the counter printer.
2. Change the Owner PIN and add real staff in Settings → Staff & PINs on day one.
3. Later: move rate limiting to the database or an edge store if traffic grows; replace polling with push when needed.
4. Later: online payment (UPI intent) on the customer page.
