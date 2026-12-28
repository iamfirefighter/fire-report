// 화재상황보고서 앱: 저장본 이름은 꼭 report- 로 시작 (출동길라잡이와 같은 주소를 쓰므로 남의 저장본은 지우지 않음)
const C = 'report-v6', SHARE = 'report-share';
const FILES = ['./', './index.html', './app.js', './jszip.min.js', './template.hwpx', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('report-') && n !== C && n !== SHARE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (u.origin !== location.origin) return;
  // 카톡 공유로 들어온 파일: 휴대폰 안에만 잠깐 두고, 앱이 읽으면 바로 지움
  if (r.method === 'POST' && u.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try {
        const f = (await r.formData()).getAll('files').filter(x => x && x.size), c = await caches.open(SHARE);
        for (const k of await c.keys()) await c.delete(k);
        await Promise.all(f.map((x, i) => c.put('./shared-' + i, new Response(x, { headers: { 'Content-Type': x.type || 'text/plain', 'X-Name': encodeURIComponent(x.name || '') } }))));
      } catch (err) {}
      return Response.redirect('./?shared=1', 303);
    })());
    return;
  }
  if (r.method !== 'GET') return;
  e.respondWith(fetch(r).then(x => { if (x.ok && !u.search) { const y = x.clone(); caches.open(C).then(c => c.put(r, y)); } return x; }).catch(async () => (await caches.match(r, { ignoreSearch: true })) || Response.error()));
});
