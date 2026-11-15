# OUTPUT REVIEW — ERP-20261116-7IBG (AGENT-4)

| Check | Result |
|---|---|
| Script syntax (`node --check`) clean, 0 console errors | ✅ |
| Dine-in order → appears in KDS NEW + occupies table (B0465 on A1) | ✅ |
| KDS item tick, 3 bumps → leaves board → Tables shows "Bill requested" | ✅ |
| Settle from Tables (Cash) → paid, `paidAt` + method recorded, table freed | ✅ |
| Settle path also in POS strip and Collection open-bills panel (same `openOrder` modal) | ✅ |
| Dashboard net KPI ₹387 = Σ today's settled bills ₹387 | ✅ |
| Discount → tax order: ₹410 − 10% (₹41) = ₹369 → GST ₹18 → ₹387; calc(1000, 10%) = 945 | ✅ |
| Collection reconciliation Cash+Card+UPI = net | ✅ |
| CSV: BOM, CRLF, quoting, formula-injection guard, TOTAL row 32,970 − 185 + 1,650 = 34,435 | ✅ |
| Refresh → 466 orders and the paid status persisted | ✅ |
| Cancel requires in-page confirm; cancelled excluded from totals | ✅ |
| Sold-out item greyed and untappable; delivery validation (name, 10-digit phone) | ✅ |
| 7-day chart = 6 past days + today; 30-day growth vs previous 30 days | ✅ (shows "n/a" when the previous period has no sales) |
| Responsive 375px: no horizontal page scroll | ✅ |
| Integrity checks 7/7 in app and via `scripts/verify/integrity.mjs`; tampered file caught | ✅ |
| Print receipt / KOT / Z-report | ⚠️ Not physically printed in this review. Layout uses `@media print` at 76 mm; the hosted link shows a preview instead (host blocks the print dialog) |
| No copied code/text/branding from Odoo/ERPNext | ✅ |

**Verdict: PASS WITH NOTES** — physical printer test is left to the owner at the counter.
