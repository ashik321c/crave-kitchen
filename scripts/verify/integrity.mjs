// Integrity check for a CREV KITCHEN backup file.
// Usage: node scripts/verify/integrity.mjs path/to/crev-kitchen-backup.json
// Uses the exact verifyData() shipped inside restaurant-erp.html (single source of truth).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '../../restaurant-erp.html'), 'utf8');
const src = html.split('/*VERIFY-START*/')[1].split('/*VERIFY-END*/')[0];
const verifyData = new Function(src + '; return verifyData;')();
const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/verify/integrity.mjs <backup.json>'); process.exit(2); }
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const res = verifyData(data); let fails = 0;
for (const r of res) { if (!r.ok) fails++; console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.label}${r.detail ? '  — ' + r.detail : ''}`); }
console.log(`\n${res.length - fails}/${res.length} checks passed`);
process.exit(fails ? 1 : 0);
