/* Service worker: funciona offline depois da primeira visita */
const CACHE = 'visio-isqapave-v2.5.1';
const FILES = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'assets/logo-isqapave.jpg', 'assets/icon-32.png', 'assets/icon-192.png', 'assets/icon-512.png',
  'js/core.js', 'js/icons.js', 'js/shapes.js', 'js/electrical.js', 'js/text.js', 'js/geometry.js', 'js/render.js', 'js/editor.js', 'js/interact.js', 'js/arrange.js', 'js/sim.js', 'js/legacy.js', 'js/vsdx.js', 'js/io.js', 'js/template-isqapave.js', 'js/template-isqapave-2026.js', 'js/template-isqapave-2023.js', 'js/template-isqapave-func2026.js', 'js/templates.js', 'js/ui.js', 'js/main.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* rede primeiro, cache como reserva — atualizações aparecem logo */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
