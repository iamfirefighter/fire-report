// 화재상황보고서 앱: 저장본 이름은 꼭 report- 로 시작 (출동길라잡이와 같은 주소를 쓰므로 남의 저장본은 지우지 않음)
const C = 'report-v17';
const FILES = ['./', './index.html', './app.js', './jszip.min.js', './template.hwpx', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('report-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (r.method !== 'GET') return;
  e.respondWith(fetch(r).then(x => { if (x.ok && !u.search) { const y = x.clone(); caches.open(C).then(c => c.put(r, y)); } return x; }).catch(async () => (await caches.match(r, { ignoreSearch: true })) || Response.error()));
});
