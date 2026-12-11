// 離線支援：先走網路（永遠拿到最新版），失敗才用快取（含 Google Fonts）。外觀大圖 skins/ 相反：手機有就直接用，換圖時網址的 ?v= 會變。
const C = 'abyss-loot';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'apple-touch-icon.png']))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const net = () => fetch(e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); }
    return r;
  });
  e.respondWith(new URL(e.request.url).pathname.includes('/skins/')
    ? caches.match(e.request).then(r => r || net())
    : net().catch(() => caches.match(e.request, { ignoreSearch: true })));
});
