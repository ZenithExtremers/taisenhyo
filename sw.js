// 対戦表：毎回サーバーに新しい版を確かめ、つながらないときだけ保存した版を使う
const PRE = 'ore-no-taisenhyo-', VERSION = PRE + 'v2';
const ASSETS = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// 同じ場所にある他のアプリの保存分は消さない
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  e.respondWith(fetch(q, { cache: 'no-store' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(q, c)); } return r; }).catch(() => caches.match(q, { ignoreSearch: true }).then(r => r || (q.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
