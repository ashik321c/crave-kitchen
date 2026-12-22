// Run after sync-ui. No network, credentials, or running database required.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read = path => fs.readFileSync(new URL('../../public' + path, import.meta.url));
const staff = read('/staff.html').toString();
assert.match(staff, /rel="manifest" href="\/staff.webmanifest"/);
assert.match(staff, /rel="apple-touch-icon"/);
const manifest = JSON.parse(read('/staff.webmanifest'));
assert.equal(manifest.start_url, '/staff');
assert.equal(manifest.scope, '/staff');
assert.equal(manifest.display, 'standalone');
for (const purpose of ['maskable', 'any']) assert(manifest.icons.some(i => i.purpose === purpose));
for (const icon of [...manifest.icons, {src:'/pwa/apple-touch-icon.png', sizes:'180x180'}]) {
  const png = read(icon.src);
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), icon.sizes);
}

const events = {};
const origin = 'https://shop.test';
let offline = false;
const cache = new Map();
vm.runInNewContext(read('/staff-sw.js').toString(), {
  self: {location:{origin}, addEventListener:(name,fn)=>events[name]=fn,skipWaiting:async()=>{}},
  URL, Response,
  caches: {open:async()=>cache,match:async path=>cache.get(path)},
  fetch: async request=>{
    if (offline) throw Error('offline');
    return new Response(typeof request === 'string' ? read(request) : 'fresh', {headers:{'content-type':'text/html'}});
  },
});
cache.put = cache.set;
let installed;
events.install({waitUntil:p=>installed=p});
await installed;
assert.deepEqual([...cache.keys()], ['/pwa/offline.html']);
function intercept(path,method='GET',mode='navigate'){
  let result;
  events.fetch({request:{url:new URL(path,origin).href,method,mode},respondWith:p=>result=p});
  return result;
}
assert.equal(await (await intercept('/staff')).text(),'fresh');
offline = true;
assert.match(await (await intercept('/staff?test')).text(),/Try again/);
for (const path of ['/api/state','/api/orders','/menu','/t/abc','/staff.webmanifest','https://other.test/staff']) {
  assert.equal(intercept(path),undefined);
}
assert.equal(intercept('/staff','POST'),undefined);
assert.equal(intercept('/staff','GET','cors'),undefined);
assert.deepEqual([...cache.keys()], ['/pwa/offline.html']);
console.log('Staff manifest, icons, network-only data and offline recovery passed');
