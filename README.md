# CREV KITCHEN — Restaurant ERP (ERP-20261116-7IBG)

POS · Kitchen Display · Tables · Daily Collection · Reports — in one offline file.

**Run:** double-click `restaurant-erp.html` (Chrome/Edge recommended). No install, no internet needed.
Data is saved in that browser. Export a backup daily: Settings → Export backup.

**Check data integrity of a backup:** `node scripts/verify/integrity.mjs crev-kitchen-backup-YYYY-MM-DD.json`

**Local test server (optional):** `node scripts/serve.mjs` → http://127.0.0.1:4173

`dist/crev-kitchen.html` is the build used for the shareable link (same app, page wrapper removed). On the link it syncs live across devices; the offline file keeps data on one device.

**Two-device sync test:** `node scripts/serve.mjs` then open http://127.0.0.1:4173/harness
