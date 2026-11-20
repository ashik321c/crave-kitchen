# Reviews v3 — photos, sizes, takeaway, Arabian menu (ERP-20261116-7IBG)

## AGENT-4 Output Review — PASS WITH NOTES
Checked against PLAN-v3 (approved 2026-11-20) and the owner's later changes (Arabian/Kuzhimandi menu, Quarter/Half/Full).
- Customer page (table QR + /menu): photos, "from ₹X", size picker, quantity, notes, takeaway checkout with name + mobile, live status (pending → confirmed → preparing → ready for pickup). Verified in browser at 375 px.
- Staff app: size picker in POS and Waiter, size shown on cart, KOT, kitchen ticket, bill modal, receipt and pending list; Settings → Menu has Photo (upload/remove) and Sizes (two groups) per dish. Verified at 375 px.
- Menu replaced: 46 Arabian dishes (ids m101–m146), 9 categories, 43 photos (3 placeholders).
- Offline single-file mode: same menu and sizes; 464 demo bills pass all 7 integrity checks; no console errors.
- Automated: `scripts/verify/api-smoke.mjs` 69/69 PASS on a fresh database.
Notes: (1) demo photos are illustrations, not the owner's dishes; (2) the artifact link (v2) still has the old menu and is not updated.

## AGENT-5 Senior Review — APPROVED
- Prices: server takes the size price from the menu (`buildLines`); a size on a one-price dish, a missing size, duplicate or mixed size groups are refused (400). Totals use the shared `calcTotals`.
- Takeaway abuse: per-IP (4/10 min) and per-phone (3/30 min) limits, max 15 waiting takeaway orders, max 2 per phone, staff approval always required. Status needs a 144-bit random key; only its sha256 is stored and compared in constant time; never sent to staff screens (test asserts).
- Photos: manager only; JPEG/PNG/WebP checked by magic bytes; SVG refused; 400 KB cap after on-device shrink; served with nosniff + correct type; stored in Postgres (no new service).
- Migration 0002 adds only; 0003 replaces menu rows by owner request — bills keep their own name/size/price copies, so history is unchanged.
- Data portability: connection prefers SUPABASE_* vars, so the planned Neon → Supabase move needs no code change.
