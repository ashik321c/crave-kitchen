// Only a static recovery page is stored. Staff HTML, API responses, QR menus
// and writes always use the network. Never replay an order or a payment.
const PREFIX = 'crave-kitchen-staff-offline-';
const CACHE = PREFIX + 'v1';
const FALLBACK = '/pwa/offline.html';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(FALLBACK, { cache: 'reload', credentials: 'omit' });
    if (!response.ok || response.redirected || !response.headers.get('content-type')?.includes('text/html')) {
      throw new Error('Offline page unavailable');
    }
    await (await caches.open(CACHE)).put(FALLBACK, response);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !['/staff', '/staff.html', '/staff/'].includes(url.pathname)) return;
  event.respondWith(fetch(request).catch(async () => {
    const page = await caches.match(FALLBACK, { cacheName: CACHE });
    return page || Response.error();
  }));
});
