// 앱처럼 설치되게 하는 최소 서비스 워커. 새 버전이 올라오면 바로 받고, 인터넷이 끊기면 마지막 받은 판을 씀
var C='slimesplit-v1';
self.addEventListener('install',function(e){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim());});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  // 게임 페이지는 브라우저 캐시를 건너뛰고 서버에 새 버전이 있는지 매번 확인(바뀐 게 없으면 304라 다시 받지 않음)
  var q=e.request;
  if(q.mode==='navigate'){try{q=new Request(e.request,{cache:'no-cache'});}catch(x){q=e.request;}}
  e.respondWith(fetch(q).then(function(r){if(r.ok){var c=r.clone();caches.open(C).then(function(k){k.put(e.request,c);});}return r;}).catch(function(){return caches.match(e.request);}));
});
