/* Guarda la app en el teléfono para usarla sin internet.
   Al publicar una versión nueva, cambia el número de VERSION. */
const VERSION = 'iglesia-gh1';
const ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const PDF_LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(async c => {
    await c.addAll(ARCHIVOS);
    for (const u of PDF_LIBS) { try { await c.add(new Request(u, { mode: 'cors' })); } catch (x) {} }
  }));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  /* la app: primero internet (para recibir cambios), si no hay, la copia guardada */
  if (r.mode === 'navigate' || url.origin === location.origin) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r.mode === 'navigate' ? './index.html' : r, cp)); }
      return res;
    }).catch(() => caches.match(r).then(x => x || caches.match('./index.html'))));
    return;
  }
  /* herramientas de PDF: la copia guardada primero */
  if (PDF_LIBS.includes(r.url)) {
    e.respondWith(caches.match(r.url).then(x => x || fetch(r).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r.url, cp)); return res; })));
  }
});
