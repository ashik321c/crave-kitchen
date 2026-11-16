# CREV KITCHEN — online (ERP-20261116-7IBG)

- Staff screens: `/staff` (PIN login). Customer table menu: `/t/<table-code>`. QR sheet: `/qr` (manager).
- Env: copy `.env.example` → `.env` (DATABASE_URL, OWNER_PIN for the first Owner account, APP_URL).
- First setup: `npm install && npx prisma migrate deploy && npx prisma db seed && npm run build && npm start`
- Tests (test database only): `BASE=http://localhost:4180 node scripts/verify/api-smoke.mjs`
- The staff UI comes from `../restaurant-erp.html` (`npm run sync-ui`).
