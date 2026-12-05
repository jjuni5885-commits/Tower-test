// 앱처럼 설치되게 하는 서비스 워커. 페이지는 매번 서버에 새 판을 확인(no-cache), 끊기면 저장본으로 열림
var C='brickshot-v1';
self.addEventListener('install',function(e){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim());});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  var q=e.request;
  if(q.mode==='navigate'){try{q=new Request(e.request,{cache:'no-cache'});}catch(x){q=e.request;}}
  e.respondWith(fetch(q).then(function(r){if(r.ok){var c=r.clone();caches.open(C).then(function(k){k.put(e.request,c);});}return r;}).catch(function(){return caches.match(e.request);}));
});
