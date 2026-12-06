// Service worker: cache do app shell, sem dependências externas.
const CACHE_PREFIX = 'brilho-auto-shell-';
const CACHE_NAME = CACHE_PREFIX + 'v4-ifsc-documentos'; // Incremente a versão ao atualizar arquivos.
const APP_SHELL = [
  './', './index.html', './css/style.css', './js/script.js', './js/storage.js',
  './vendor/bootstrap.min.css', './vendor/bootstrap.bundle.min.js', './js/api.js', './js/views.js', './js/backup.js', './js/spa.js', './js/auth.js', './js/pwa.js', './data/lavacao-full.json', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(async cache => { await cache.addAll(APP_SHELL); try { await cache.add('./vendor/axios.min.js'); } catch (_) { /* opcional */ } }));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const url = new URL(req.url);
  if (!url.href.startsWith(self.registration.scope) || url.pathname.includes('/api/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (req.mode === 'navigate') {
      return (await cache.match('./index.html')) || fetch(req);
    }
    return (await cache.match(req)) || fetch(req);
  })());
});
