// Copies the tested staff app (../restaurant-erp.html) into public/staff.html and switches it to server (API) mode.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(here, '../../restaurant-erp.html');
const out = path.resolve(here, '../public/staff.html');
let html = fs.readFileSync(src, 'utf8');
if (!html.includes('<meta charset="utf-8">')) throw new Error('unexpected staff app source');
html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="ck-api" content="1">');
fs.writeFileSync(out, html);
console.log('staff app synced →', path.relative(process.cwd(), out));
