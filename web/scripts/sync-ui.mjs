// Copies the tested staff app (../restaurant-erp.html) into public/staff.html and switches it to server (API) mode.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(here, '../../restaurant-erp.html');
const out = path.resolve(here, '../public/staff.html');
if (!fs.existsSync(src)) {
  // Deployed from web/ only: use the copy synced before upload.
  if (fs.existsSync(out) && fs.readFileSync(out, 'utf8').includes('name="ck-api"')) { console.log('staff app already synced'); process.exit(0); }
  throw new Error('staff app source not found: ' + src);
}
let html = fs.readFileSync(src, 'utf8');
if (!html.includes('<meta charset="utf-8">')) throw new Error('unexpected staff app source');
html = html.replace('<meta charset="utf-8">', `<meta charset="utf-8">
<meta name="ck-api" content="1">
<link rel="manifest" href="/staff.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="/pwa/icon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/pwa/apple-touch-icon.png">
<meta name="theme-color" content="#163f2a">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Crave Kitchen">`);
fs.writeFileSync(out, html);
console.log('staff app synced →', path.relative(process.cwd(), out));
