// Tiny static server for local testing only: node scripts/serve.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/harness') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(fs.readFileSync(path.join(root, 'scripts/test/harness.html'))); }
  if (p === '/frame') { const app = fs.readFileSync(path.join(root, 'dist/crev-kitchen.html'), 'utf8');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script>window.claude=parent.makeClaude(new URLSearchParams(location.search).get("u"))</script></head><body>' + app + '</body></html>'); }
  const f = path.join(root, p === '/' ? 'restaurant-erp.html' : p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); res.end(d); });
}).listen(+(process.env.PORT || 4173), '127.0.0.1', function () { console.log('serving on ' + this.address().port); });
