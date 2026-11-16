# OUTPUT REVIEW v2 — ERP-20261116-7IBG (AGENT-4) — online version with QR self-order

| Check | Result |
|---|---|
| `tsc --noEmit` 0 errors; `next build` clean (22 routes) | ✅ |
| API end-to-end suite `web/scripts/verify/api-smoke.mjs` | ✅ 44/44 |
| Least-privileged roles blocked server-side: waiter cannot settle/discount/start-preparing/create staff; kitchen cannot cancel; customer cannot accept | ✅ |
| Prices always from DB; ₹504 / ₹578 / ₹546 bills match calcTotals | ✅ |
| One open bill per table enforced by DB partial unique index (race test: 1×201, 1×409) | ✅ |
| Parallel orders get unique bill numbers (8 at once) | ✅ (PGlite test DB serialises connections; Postgres row lock covers production) |
| Customer flow in browser: menu → 2× Paneer Tikka + note → "Waiting for staff" → waiter Accept → customer sees "Sent to the kitchen" | ✅ |
| QR order merges into existing open bill; other tables cannot read it | ✅ |
| Double settle / double accept / stale kitchen bump refused | ✅ |
| Audit trail rows written for every action | ✅ |
| Security headers, cross-site POST blocked, PIN lockout after 5 tries | ✅ |
| QR sheet: 14 cards for manager; anonymous redirected | ✅ |
| Staff app in browser: PIN login, role-filtered menu, live sync pill, waiter order B0012 | ✅ |
| Print on real 76 mm printer; real phones on restaurant Wi-Fi | ⚠️ owner to test after deploy |

**Verdict: PASS WITH NOTES**
