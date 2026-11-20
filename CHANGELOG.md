# CHANGELOG — ERP-20261116-7IBG

## M1 — complete single-file ERP (2026-11-16)
- Dashboard, POS, Kitchen Display, Tables, Daily Collection, Reports, Settings & Data
- Hand-drawn SVG charts, 76 mm receipt / KOT / Z-report print layouts
- Seeded demo data (48 dishes, 14 tables, 14 days of bills, live tickets)
- In-app integrity check + scripts/verify/integrity.mjs
- Light dark-green theme by default, optional dark mode
- Hosted link: print preview and copy-to-clipboard instead of print/download

## fix-1 — Waiter ordering + live multi-device sync (2026-11-16)
- New **Waiter** page (phone-first): pick table → tap dishes → review with kitchen notes → send; "My orders" with ready-to-serve alerts, Mark served, Add items
- **Add items to a running bill** (new KOT, items tagged "added" on the kitchen ticket, totals recalculated) — also from the bill window
- Share link now syncs live across devices (shared database): orders, kitchen board, tables, sold-out dishes, menu/profile
- Bill/KOT numbers allocated under a short lease so two devices never get the same number
- Each order records who took it and an action history (activity log shows staff names)
- Access: staff with Contributor access take orders and mark dishes sold out; only owner/editors change prices, profile and erase data
- Offline file unchanged in behaviour (this device only)

## M2–M5 — Online version with customer QR self-order (2026-11-16)
- Next.js 16 + Prisma 7 + PostgreSQL app in `web/`
- Customer page `/t/<table-code>`: menu, notes, order, live status; orders need staff Accept (switchable)
- Staff PIN login with roles (waiter, kitchen, cashier, manager); role-filtered screens
- Accepting a QR order joins the table's open bill (new KOT) or opens a new bill
- Printable QR code sheet `/qr`; staff management in Settings
- 44-check API test suite; Output Review PASS WITH NOTES; Senior Review APPROVED

## M-final · 2026-11-18
- Online at https://crev-kitchen.vercel.app (staff: /staff, QR cards: /qr, customers: /t/<table-code>).

## 2026-11-20 · Public menu page
- New view-only menu at /menu (search, categories, veg-only filter, sold-out shown, GST note). Sends only dish name, price, category, veg, availability.
- QR sheet (/qr) now has a "Our menu" QR card with the shareable link.

## v3 · 2026-11-20
- Food photos on customer and staff screens; owner can upload/remove photos (Settings → Menu → Photo).
- Sizes: Quarter / Half / Full (mandi, grills) and Small / Medium / Large (drinks); size shown on bills, KOT and kitchen screen.
- Takeaway ordering from the menu link / door QR (name + mobile, staff accept, status for the customer).
- Menu replaced with an Arabian / Kuzhimandi-style menu (46 dishes, 9 categories). Photo credits at /credits.
