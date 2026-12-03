// Service worker: deixa o app funcionando sem internet (fotos e sons ficam guardados no aparelho).
const CACHE = 'aero-v3';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'content.json', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);
    try {
      const data = await (await fetch('content.json', { cache: 'no-store' })).json();
      const imgs = [];
      data.categories.forEach((cat) => cat.items.forEach((it) => { if (!it.hex) imgs.push(`img/${cat.id}/${it.id}.jpg`); if (it.sound) imgs.push(it.sound); }));
      await Promise.allSettled(imgs.map((u) => c.add(u)));
    } catch (_) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/vid/') || req.headers.has('range')) return; // vídeos direto da rede
  if (url.pathname.includes('/img/') || url.pathname.includes('/snd/')) {
    // fotos e sons: primeiro do cache
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res;
    })));
    return;
  }
  // resto: rede primeiro (para pegar atualizações), cache se estiver offline
  e.respondWith(fetch(req).then((res) => {
    const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
