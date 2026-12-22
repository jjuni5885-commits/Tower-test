// 앱처럼 설치되게 하는 서비스 워커. 페이지와 스크립트는 매번 서버에 새 판을 확인하고, 연결이 끊겼을 때만 저장해 둔 것을 쓴다
var C = 'crochet-v1';
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return;   // 글꼴 같은 바깥 주소는 건드리지 않는다
  var q = e.request;
  if (q.mode === 'navigate') { try { q = new Request(e.request, { cache: 'no-cache' }); } catch (x) { q = e.request; } }
  e.respondWith(fetch(q).then(function (r) {
    if (r.ok) { var c = r.clone(); caches.open(C).then(function (k) { k.put(e.request, c); }); }
    return r;
  }).catch(function () { return caches.match(e.request); }));
});
