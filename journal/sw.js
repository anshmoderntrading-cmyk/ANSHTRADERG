// Ansh Trader G Journal service worker: makes the site installable and opens it instantly.
// Files of the app itself are served from the cache at once and refreshed in the background
// ("stale while revalidate"). When a newer version of the page arrives, open pages get a
// message so they can offer a refresh. Supabase/API calls and other sites are never cached.
const CACHE = 'atg-journal-v14';
const SHELL = ['./', './vendor/supabase-2.119.2.js', './manifest.webmanifest', './icons/icon-192.png', './icons/logo-mark-160.webp',
  './fonts/inter-latin.woff2', './fonts/inter-latin-ext.woff2', './fonts/jbmono-latin.woff2', './fonts/jbmono-latin-ext.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const tell = (msg) => self.clients.matchAll({ type: 'window' }).then((cs) => cs.forEach((c) => c.postMessage(msg)));

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // Supabase, flags of pairs: browser default
  const nav = req.mode === 'navigate';
  // one cache entry per page, whatever ?ref= or #token is in the address
  const key = nav ? new Request(url.origin + url.pathname) : req;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const cached = await c.match(key);
    const fresh = fetch(req).then(async (res) => {
      if (res.ok && res.type === 'basic') {
        if (nav && cached) {
          const a = cached.headers.get('etag') || cached.headers.get('last-modified');
          const b = res.headers.get('etag') || res.headers.get('last-modified');
          if (a && b && a !== b) { await c.put(new Request(self.location.origin + '/__atg_update'), new Response('1')); tell({ type: 'update-ready' }); }
        }
        await c.put(key, res.clone());
      }
      return res;
    });
    if (cached) { e.waitUntil(fresh.catch(() => {})); return cached; }
    return fresh.catch(() => c.match(nav ? new Request(self.location.origin + self.location.pathname.replace(/sw\.js$/, '')) : key));
  }));
});
