// Lets the fit builder open without a connection once it has been used. It only looks after /fit-builder/, never the rest of the site.
// Pages and code always come from the network first, so an update is never held back. Pictures come from the device first.
const PAGES = 'fit-pages-1', PICS = 'fit-pics-2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', ev => ev.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('fit-') && k !== PAGES && k !== PICS) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', ev => {
  const u = new URL(ev.request.url); if (ev.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/fit-builder/')) return;
  const pic = /\.(webp|woff2|png)$|\/ai1\//.test(u.pathname), key = u.origin + u.pathname;
  const keep = (name, r) => { if (r.ok && r.type === 'basic') { const copy = r.clone(); ev.waitUntil(caches.open(name).then(c => c.put(key, copy)).catch(() => {})); } return r; };
  ev.respondWith((async () => {
    if (pic) return await caches.match(key) || keep(PICS, await fetch(ev.request));
    try { return keep(PAGES, await fetch(ev.request)); } catch (e) { const old = await caches.match(key); if (old) return old; throw e; }
  })());
});
