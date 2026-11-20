# ACTION PLAN v3 — ERP-20261116-7IBG · Photos, sizes, takeaway ordering

STATUS: APPROVED by owner 2026-11-20

## Owner choices (2026-11-20)
- Photos: demo photos for now; the owner replaces them later
- Sizes: Small / Medium / Large
- The "Our menu" QR / link: customers can place **takeaway** orders

## What customers see (table QR `/t/...` and menu link `/menu`)
- Every dish has a **photo**, its name, a veg/non-veg mark and its price
- Dishes with sizes show **"from ₹X"**. Tapping **Add** opens a size picker: Small / Medium / Large, each with its own price
- **Quantity** − / + on each line, plus a note ("less spicy")
- **Table QR:** the order goes to the table's bill, as it does today
- **Menu link (takeaway):** the customer types their name and a 10-digit phone number and sends the order. Staff must **Accept** it (always, so nobody can send fake orders). It then becomes a takeaway bill, the kitchen gets it, and the customer sees "Accepted / Preparing / Ready for pickup". Payment happens at pickup.

## What staff see
- POS and Waiter: the size picker on dishes that have sizes. The bill, the KOT and the Kitchen screen show the size, for example "Cold Coffee (Large)".
- Settings → Menu: for each dish, **change the photo** (from the phone camera or gallery), **turn sizes on or off**, and **set the Small / Medium / Large prices**.
- Customer takeaway orders appear in the same "waiting for approval" bar as table orders.

## Build approach
- **Database (migration 0002, adds only, nothing deleted):**
  - `MenuItem.photo` (picture address) and `MenuItem.sizes` (list of size + price)
  - `OrderItem.size`
  - A new `DishPhoto` table that keeps uploaded photos inside your own database. No extra service or account is needed. Photos are shrunk on the phone to about 60 KB before upload.
- **Demo photos:** free, openly licensed food photos from Wikimedia Commons. They are stored with the app, and a `/credits` page names each photographer, as their licence requires. Any dish without a matching photo gets a neat placeholder.
- **Prices:** the server always takes the price of the chosen size from your menu. A phone can never set its own price.
- **Takeaway safety:** limits per phone and per internet address, a cap on how many takeaway orders can wait at once, and staff approval always on. Customers only see the status of their own order, using a private key kept on their phone.
- **Demo sizes:** sizes start on Beverages, Biryani and Desserts. The owner can change them in Settings.
- The offline single-file version keeps working. Sizes work there; photo upload is online only.

## Milestones
- M7 database + server (sizes, photos, takeaway orders) + tests
- M8 customer pages (photos, size picker, takeaway checkout)
- M9 staff screens (size picker, KOT/bill/kitchen size, menu photo + size editor)
- M10 tests + reviews → deploy (same Vercel project, so no new accounts)

## Risks
- The demo photos are generic food pictures, not your actual dishes. Replace them with your own photos when you can.
- Every takeaway order needs staff to accept it. If nobody accepts it, it just waits; customers are never charged.
