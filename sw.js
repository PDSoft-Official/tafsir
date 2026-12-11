/* Independent PDSoft Tafsir offline cache. Never touches Tehran Metro caches. */
const VERSION = 'pdsoft-tafsir-release-20261211-01';
const SCOPE = new URL(self.registration.scope);
const CACHE_NAME = VERSION + ':' + SCOPE.pathname;
const URLS = ['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./favicon-64.png'];
const resolve = rel => new URL(rel,SCOPE).href;
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE_NAME);
  for (const rel of URLS) {
    const response = await fetch(resolve(rel), {cache:'reload'});
    if (!response.ok) throw new Error('Offline asset unavailable: ' + rel);
    await cache.put(resolve(rel), response);
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('pdsoft-tafsir-release-') && k!==CACHE_NAME).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try { const fresh=await fetch(request); if(fresh.ok) return fresh; } catch (_) {}
      const cache=await caches.open(CACHE_NAME);
      return (await cache.match(resolve('./index.html'))) || Response.error();
    })());
    return;
  }
  if (!URLS.some(rel=>resolve(rel)===url.href)) return;
  event.respondWith((async () => {
    const cache=await caches.open(CACHE_NAME);
    return (await cache.match(request)) || fetch(request);
  })());
});
