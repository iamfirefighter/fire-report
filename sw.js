// 화재상황보고서 앱: 저장본 이름은 꼭 report- 로 시작 (출동길라잡이와 같은 주소를 쓰므로 남의 저장본은 지우지 않음)
// 새로 올릴 때: 아래 번호와 index.html 맨 끝 app.js?v= 번호를 같이 올림
const V = 62, C = 'report-v' + V;
const FILES = ['./', './index.html', './app.js?v=' + V, './jszip.min.js', './template.hwpx', './template2.hwpx', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('report-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (r.method !== 'GET') return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(x => { if (x.ok && !u.search) { const y = x.clone(); caches.open(C).then(c => c.put(r, y)); } return x; }).catch(async () => (await caches.match(r, { ignoreSearch: true })) || Response.error()));
});
