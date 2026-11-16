# ACTION PLAN v2 — ERP-20261116-7IBG · CREV KITCHEN online (QR self-order)

STATUS: awaiting owner approval (GATE 3: structural change)

## 1. Goal
A public website where:
- **customers** scan the table QR code, see the menu and order;
- **waiters** order from their phones;
- **POS / cashier** settles bills;
- **all orders arrive on one kitchen screen.**

## 2. Reference model (patterns only, verified 2026-11-16)
- PRIMARY: https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/restaurant.html — tables and kitchen orders
- ALT-1: https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/preparation.html — kitchen display stages
- ALT-2: https://docs.frappe.io/erpnext/user/manual/en/point-of-sale — cashier and payment modes
- QR self-order pattern: Odoo POS "self-order" (customer scans a table QR code and the order reaches the kitchen). The doc link gets verified before the build. If it can't be verified, it is dropped.

## 3. What changes for the owner
| Who | How they use it |
|---|---|
| Customer | Scans the table QR → `/t/A3` → menu → order → sees "Received / Preparing / Ready". No login. |
| Waiter | Logs in with a 4-digit PIN → Waiter page (the same one as now) |
| Kitchen | Logs in with a PIN → Kitchen screen. New customer orders flash. |
| Cashier | Logs in with a PIN → POS, Tables, Collection |
| Owner / Manager | All screens + Reports + Settings + staff PINs + QR code sheet |

**Customer orders need staff approval** (stops prank orders). A customer order arrives as **"Waiting for approval"**, and the waiter or cashier taps **Accept**. Only then does it go to the kitchen. The owner can switch this off in Settings.

## 4. Build approach
- **Stack:** Next.js 16 (App Router, TypeScript) + Prisma + PostgreSQL (free Neon database via Vercel).
- **Staff screens:** reuse the app that is already tested (Dashboard, POS, Waiter, Kitchen, Tables, Collection, Reports, Settings). Only its data layer changes, from the browser to the server API. *Deviation from the default shadcn UI, logged:* this keeps the screens the owner has already seen and tested.
- **Customer page:** a new, small, phone-first page built with Tailwind.
- **Live updates:** every screen checks for changes every 2–3 seconds (reliable on Vercel).
- **Numbering:** bill and KOT numbers are allocated inside one database transaction, so there are no duplicates.

## 5. Data model
`Settings · MenuItem · DiningTable (with a secret QR token) · Order · OrderItem · Staff (name, role, hashed PIN) · Session · AuditLog · Counter`
- Money is whole rupees (integers).
- Posted bills are locked. Cancelling only marks a status, never deletes.
- Every action is written to the AuditLog (who, when, before/after).

## 6. Permissions (enforced on the server)
| Action | Customer | Waiter | Kitchen | Cashier | Manager |
|---|---|---|---|---|---|
| Place order | own table only | ✓ | – | ✓ | ✓ |
| Accept customer order | – | ✓ | – | ✓ | ✓ |
| Bump kitchen stages | – | serve only | ✓ | – | ✓ |
| Settle bill / discount | – | – | – | ✓ | ✓ |
| Cancel order | – | – | – | – | ✓ |
| Reports, menu, prices, staff, QR sheet | – | – | – | – | ✓ |

Anything not listed is blocked. Cost prices and reports are never sent to customer pages.

## 7. Security pass items
Zod validation on every API route; bcrypt-hashed PINs; httpOnly secure session cookies; login lockout after 5 wrong PINs; customer endpoint rate-limited per table and per IP; secret QR tokens so nobody can guess other tables' links; security headers; no secrets in code (`.env.example` only).

## 8. Milestones
- M2 server + database + staff PIN login
- M3 customer QR page + approval flow + QR code sheet
- M4 existing screens connected to the server
- M5 tests + Output Review + Senior Review
- M-final deploy to Vercel. **The owner approves the deploy step first.** It uses the owner's Vercel account and a free Neon database.

## 9. Owner decisions (defaults used unless the owner says otherwise)
1. Customer orders need staff approval: **ON**
2. Customers pay at the counter (no online payment in this version): **YES**
3. Web address: free `crev-kitchen.vercel.app` (own domain can be added later)

## 10. Risks
- Needs internet at the restaurant. If the internet drops, screens show "offline" and orders wait.
- The free database tier is enough for one restaurant. A paid tier is only needed for very high volume.
- The offline single-file version stays available as a backup.
