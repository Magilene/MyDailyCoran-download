// My Daily Coran — offline support for the installed web app (iPhone "Add to Home Screen").
// The app page is network-first (a new version shows right away when online, the saved copy when offline);
// icons and the manifest are cache-first. CACHE is stamped with the release number by the build.
const CACHE = 'mdc-1.0.14';
const CORE = ['./', './index.html', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return; // recitation, photos, adhan: network
  const isPage = e.request.mode === 'navigate' || /\/$|\.html$/.test(url.pathname);
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = (await cache.match(e.request, { ignoreSearch: true })) || (isPage ? await cache.match('./index.html') : null);
    const fresh = fetch(e.request, isPage ? { cache: 'no-store' } : {}).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; });
    if (!isPage) return cached || fresh.catch(() => cached);
    // Page: wait up to 4 s for the network, otherwise use the saved copy.
    const timeout = new Promise(r => setTimeout(() => r(null), 4000));
    const net = await Promise.race([fresh.catch(() => null), timeout]);
    return net || cached || fresh;
  }));
});
