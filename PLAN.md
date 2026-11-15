# ACTION PLAN — ERP-20261116-7IBG · CREV KITCHEN

## 1. Master Spec summary
A single-outlet Indian restaurant (dine-in, takeaway, delivery). The ERP runs the whole day:
POS order → KOT → Kitchen Display → Settle (Cash / Card / UPI) → Daily Collection (Z-report) → Dashboard and Reports.
Delivered as **one offline HTML file** (`restaurant-erp.html`) that saves its data in the browser's localStorage, plus a shareable hosted copy.
Branding: CREV KITCHEN, light theme with dark green (there is also an automatic dark-green dark mode).
GST is 5% (split as CGST 2.5% + SGST 2.5%), added on top of prices, and calculated after the discount. Currency is ₹.

Owner choices (owner replied "confirmed", so the recommended defaults apply): single HTML file · light theme with dark green · placeholder
address/phone/GSTIN, editable in Settings · demo menu of 48 Indian dishes.

## 2. REFERENCE MODEL LINKS (all fetched and checked on 2026-11-16)
- **PRIMARY:** https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/restaurant.html
  — what we copy: the floor and table view with live occupancy, and sending orders to the kitchen by category.
- **ALT-1:** https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/preparation.html
  — what we copy: Kitchen Display stage columns, crossing off items one at a time, and the alert timer colour on each card.
- **ALT-2:** https://docs.frappe.io/erpnext/user/manual/en/point-of-sale
  — what we copy: the cashier flow with several payment modes, closed and reconciled by payment mode.
- Discarded: odoo.com/…/restaurant/kitchen_display.html (404) and docs.frappe.io/…/pos-closing-entry (this turned out to be a stock-closing page, not a POS one).

**Process Map:** Odoo's flow (table → order → kitchen → pay) becomes the CREV flow POS → KOT → KDS → Settle.
ERPNext's per-payment-mode closing becomes the Daily Collection reconciliation chips and the Z-report.

**UI Map:** the Odoo floor plan becomes table cards grouped by zone. The Odoo preparation display becomes the three KDS columns
(NEW / PREPARING / READY) with an SLA colour border.
We copy patterns only. No code, text or branding is taken from Odoo or ERPNext.

## 3. Data model
`settings · menu[] · tables[] · orders[] · counters{order,kot} · audit[]`
Each order stores its items as they were when ordered (name, price and category are copied), plus its own `gst` rate. Later menu or tax edits never change past bills.

## 4. Module map
| Module | Flow | Reference |
|---|---|---|
| M1 Dashboard | KPIs, 5 SVG charts, insights, live orders | Odoo POS dashboard |
| M2 POS | items → cart → Send to Kitchen (bill no. + KOT no.) | Odoo POS restaurant |
| M3 KDS | NEW → PREPARING → READY → SERVED | Odoo preparation display |
| M4 Tables | Available / Dining / Bill requested (worked out from the orders, never stored) | Odoo floor plan |
| M5 Daily Collection | per-method reconciliation, open bills, ledger, CSV, Z-report | ERPNext POS closing |
| M6 Reports | 7 / 30 days, growth vs the previous period | — |
| M7 Settings & Data | profile, menu, backup / restore, reset, activity log, integrity check | — |

## 5. Permissions
No staff logins at go-live (owner's brief: staff PIN roles are a stretch goal). Risk noted in section 10.

## 6. Numbering
Bills `B0001…` and KOTs `K0001…`. Two separate counters that only go up and are never reused.

## 7. Task split
AGENT-3B: data, calculations, seed data, integrity checks. AGENT-3A: views, charts, print layouts.

## 8. Milestones
M0 init · M1 complete single-file ERP (all 7 modules) · M-final reviews + delivery.

## 9. Integrity and security checklist
- All money is whole rupees (integer arithmetic).
- Discount is rounded to the nearest rupee, then tax is `round((sub − disc) × gst / 100)`.
- CGST and SGST are each half of the tax, shown to 2 decimals.
- Paid bills can never be edited or cancelled. Only running orders can be cancelled.
- No two running orders can share a table.
- Every action is written to an append-only activity log.
- All user text is escaped before it is shown on screen (no XSS).
- No secrets. No network calls.
- The integrity check runs in the app (Settings) and also as `scripts/verify/integrity.mjs` on a backup JSON file.

## 10. Risks
- localStorage keeps data in one browser on one device, so regular JSON backups are needed.
- There is no login, so anyone at the terminal can cancel orders.
- On the hosted share link, printing and file downloads are blocked by the host. The app shows a preview / copy-to-clipboard instead. Printing works in the offline file.
- Deviation: the seed data covers 13 past days instead of 6, so the 7-day growth % has a real earlier period to compare with.

STATUS: owner said "confirmed … send me final link". Gates 1 and 2 waived by the owner and recorded in LOG.md.
