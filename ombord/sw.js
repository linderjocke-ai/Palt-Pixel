// Alla ombord: gör spelet installerbart och spelbart utan internet. Höj numret vid varje ändring.
const CACHE = 'ombord-v2';
const CORE = ['./', './app.js', './motor.js', './varld.js', '../pussel/inst.js', './three.module.min.js', './archivo.woff2', './manifest.webmanifest', './ikoner/ikon-192.png', './ikoner/ikon-512.png'];
const EXTRA = ['/assets/js/konfig.js', '/assets/js/konto.js?v=8'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))).then(() => Promise.allSettled(EXTRA.map(u => c.add(u))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ombord-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  // Hela spelet hämtas ur samma version i cachen, så att sida och kod alltid hör ihop.
  if (r.mode === 'navigate') return e.respondWith(caches.match('./').then(h => h || fetch(r)));
  e.respondWith(caches.match(r).then(h => h || fetch(r)));
});
