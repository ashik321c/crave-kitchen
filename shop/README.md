# CRAVE Kitchen on the shop Wi-Fi

Run the app on one always-on shop computer. Cashier, waiter and kitchen devices all use its local HTTPS address, including when the internet is working. Orders stay in the local PostgreSQL database. Nothing needs to switch over during an internet outage. The devices must remain connected to the shop LAN. App updates normally appear within about three seconds on an active screen.

## Before switching

This is a separate installation with a fresh database. It does not replicate to Supabase or accept orders from an existing Vercel site. Never run both systems for the same sales. Before going live, export and verify the existing shop data, arrange a controlled migration if history is needed, pause the old ordering links, reconcile outstanding orders and confirm the menu, staff, taxes and opening bill numbers. Keep the previous site unchanged during testing. A separate browser HTML file also has separate records.

## First setup

1. Install Docker with Compose v2 and Node.js 24 on the counter computer. Enable automatic startup for Docker and keep the computer awake. Reserve a fixed address on the router, for example 192.168.1.50. Use a private staff network with no public port forwarding. Keep the router and counter on backup power.
2. Use the internet for the first build and image downloads. In a Bash terminal at the project root, substitute the actual reserved address below. Choose a private four-digit owner PIN. The prompt hides input.

```bash
read -rs -p 'Initial owner PIN ' OWNER_PIN
export OWNER_PIN
node shop/setup.mjs 192.168.1.50
unset OWNER_PIN
cd shop
docker compose ps
docker compose cp gateway:/data/caddy/pki/authorities/local/root.crt ./shop-root.crt
openssl x509 -in shop-root.crt -noout -fingerprint -sha256
```

3. Use a trusted channel to transfer only the public shop-root.crt to managed staff devices. Verify its SHA-256 fingerprint against the counter before approving trust through device settings. Protect the certificate volume and the shop/.env file. Never distribute private keys or bypass browser warnings. If staff devices cannot trust a private certificate, use a publicly trusted hostname and local DNS with a managed certificate instead.
4. Visit https://192.168.1.50/staff with the actual host IP on every staff screen. Sign in, set up individual accounts and confirm the local Wi-Fi indicator. Leave the kitchen view in the foreground. Public customer phones cannot use these internal links without access and certificate trust. Do not ask guests to install the shop CA or connect to the staff network.
5. Complete a practice shift using test data before entering real sales. Unplug the router's internet uplink while leaving Wi-Fi enabled. Check login, new tickets, simultaneous additions, kitchen updates, cash payments and receipt printing. Restart the computer, reopen staff screens and verify the same bill totals. Reconnect the uplink and verify no duplicates. Verify UPI/card transactions independently before recording them. The app records a payment method, it does not process money.

## Operations

From the shop directory, use `docker compose up -d` to start existing services and `docker compose stop` for a planned stop. Use `docker compose logs --tail=80 app gateway` to diagnose a failure. The app and database run on an internal network. The gateway publishes only HTTPS on the selected shop address. Never delete the volumes.

If the computer or Wi-Fi fails, stop entering payments, use numbered paper tickets and reconcile before resuming. Check a bill's recorded state and the bank or terminal before retrying a payment with an unknown result. Reprint from the paid bill if a receipt is missing.

Back up after every trading day from the shop directory. Keep a second encrypted copy away from this computer. This is a manual backup.

```bash
umask 077
docker compose exec -T db pg_dump -U postgres -d kitchen -Fc > "kitchen-$(date +%Y%m%d-%H%M%S).dump"
```

Test restoration on a separate PostgreSQL installation with an empty database. Compare order counts, daily totals, last bill numbers and menu before accepting a restore. Keep the previous database intact until verified.
