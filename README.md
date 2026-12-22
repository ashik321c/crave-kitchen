# CRAVE KITCHEN

For shared billing and kitchen screens during internet outages, follow the [shop Wi-Fi installation guide](shop/README.md). Use the local HTTPS address on every staff device during normal service and outages. This installation has its own database. The existing hosted app and standalone file do not sync into it.

For a development checkout use Node 24 and a disposable PostgreSQL database. In web/ run `npm ci`, set DATABASE_URL, then run `npm run build`, `npm run lint` and `node scripts/verify/checkout.mjs`. Run the API smoke suite only against a disposable migrated and seeded database. The suite writes test data. Refresh all staff tabs after an upgrade because payments now require the reviewed amount and ticket number.

## Original project notes

# CREV KITCHEN — Restaurant ERP (ERP-20261116-7IBG)

POS · Kitchen Display · Tables · Daily Collection · Reports — in one offline file.

**Run:** double-click `restaurant-erp.html` (Chrome/Edge recommended). No install, no internet needed.
Data is saved in that browser. Export a backup daily: Settings → Export backup.

**Check data integrity of a backup:** `node scripts/verify/integrity.mjs crev-kitchen-backup-YYYY-MM-DD.json`

**Local test server (optional):** `node scripts/serve.mjs` → http://127.0.0.1:4173

`dist/crev-kitchen.html` is the build used for the shareable link (same app, page wrapper removed). On the link it syncs live across devices; the offline file keeps data on one device.

**Two-device sync test:** `node scripts/serve.mjs` then open http://127.0.0.1:4173/harness

## Live (final, 2026-11-20)
| Who | Link |
|---|---|
| Staff (owner, cashier, waiter, kitchen) | https://crev-kitchen.vercel.app/staff |
| Customers: menu + takeaway | https://crev-kitchen.vercel.app/menu |
| Customers: table ordering | QR cards printed from https://crev-kitchen.vercel.app/qr (owner login) |
| Photo credits | https://crev-kitchen.vercel.app/credits |

- Hosting: Vercel project `crev-kitchen` (functions in Singapore, sin1).
- Database: Supabase `crev-kitchen-db` (Singapore, free plan) via Vercel Marketplace → Vercel → crev-kitchen → Storage → Open in Supabase.
- Menu: 46 Arabian / Kuzhimandi-style dishes, 9 categories, Quarter/Half/Full and Small/Medium/Large sizes, 43 photos.
