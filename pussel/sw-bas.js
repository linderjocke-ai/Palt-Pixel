// Gör pusselspelen installerbara och spelbara utan internet. Varje spels sw.js anger SPEL och FIL och laddar den här.
// Höj VERSION vid varje ändring i /pussel/ eller i ett spels egen mapp.
const VERSION = 2, CACHE = SPEL + '-v' + VERSION;
const CORE = ['./', './manifest.webmanifest', './ikoner/ikon-192.png', './ikoner/ikon-512.png', ...['skal.js', 'skal.css', 'inst.js', FIL, 'three.module.min.js', 'archivo.woff2'].map(f => '/pussel/' + f)];
const EXTRA = ['/assets/js/konfig.js', '/assets/js/konto.js?v=8'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))).then(() => Promise.allSettled(EXTRA.map(u => c.add(u))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(SPEL + '-v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  // Allt hämtas ur spelets egen cache, så att sida och kod alltid är samma version.
  e.respondWith(caches.open(CACHE).then(c => c.match(r.mode === 'navigate' ? './' : r)).then(h => h || fetch(r)));
});
