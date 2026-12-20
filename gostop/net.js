// 같이 하기(온라인 방) 공용: 가입 없는 무료 공개 MQTT 중계(WebSocket)로 방 번호 4자리에 모여 논다.
// 방식: 방장이 판을 시작하며 섞는 씨앗(seed)을 알리고, 모두 같은 규칙 엔진을 똑같이 돌린다.
//       누가 패를 내거나 고르면 그 "행동"만 방에 알리고, 다른 사람도 같은 행동을 자기 엔진에 넣는다(컴퓨터 자리는 방장이 대신 둠).
// 중계 서버는 아래 BROKERS 순서로 붙는다(모두 같은 순서라 같은 곳에 모임). 주소 끝 ?mq=ws://... 로 시험용 서버 지정.
(function (root) {
'use strict';
var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
var q = /[?&]mq=([^&]+)/.exec(location.search); if (q) BROKERS = [decodeURIComponent(q[1])];
var PREFIX = 'hanpan-hwatu/v1/';
var VER = 5; // 같이 하기 약속 판. 바뀌면 옛 화면과 섞이지 않게 새로고침을 부탁한다
var enc = new TextEncoder(), dec = new TextDecoder();
function str(s) { var b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
function pkt(type, body) { var len = body.length, l = []; do { var d = len % 128; len = Math.floor(len / 128); if (len) d |= 128; l.push(d); } while (len); return new Uint8Array([type].concat(l, body)); }
// ---- 아주 작은 MQTT 3.1.1 손님(QoS 0만) ----
function Mq() { this.ws = null; this.subs = {}; this.on = null; this.buf = new Uint8Array(0); this.pid = 1; this.ok = false; }
Mq.prototype.open = function (url, cid) {
  var self = this;
  return new Promise(function (res, rej) {
    var ws; try { ws = new WebSocket(url, 'mqtt'); } catch (e) { rej(e); return; }
    ws.binaryType = 'arraybuffer'; self.ws = ws;
    var to = setTimeout(function () { try { ws.close(); } catch (e) {} rej(new Error('timeout')); }, 7000);
    ws.onopen = function () {
      var body = str('MQTT').concat([4, 2, 0, 60], str(cid)); // 깨끗한 연결, 60초 살아있음
      ws.send(pkt(0x10, body));
    };
    ws.onmessage = function (e) {
      var a = new Uint8Array(e.data), b = new Uint8Array(self.buf.length + a.length); b.set(self.buf); b.set(a, self.buf.length); self.buf = b;
      while (true) {
        if (self.buf.length < 2) break;
        var mul = 1, len = 0, i = 1, d;
        do { if (i >= self.buf.length) return; d = self.buf[i++]; len += (d & 127) * mul; mul *= 128; } while (d & 128);
        if (self.buf.length < i + len) break;
        var type = self.buf[0] >> 4, flags = self.buf[0] & 15, body = self.buf.subarray(i, i + len);
        self.buf = self.buf.slice(i + len);
        if (type === 2) { clearTimeout(to); if (body[1] === 0) { self.ok = true; self.ping = setInterval(function () { try { ws.send(new Uint8Array([0xc0, 0])); } catch (x) {} }, 25000); res(); } else rej(new Error('refused')); }
        else if (type === 3) {
          var tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl)), off = 2 + tl;
          if ((flags >> 1) & 3) off += 2;
          var msg = dec.decode(body.subarray(off));
          if (self.on) self.on(topic, msg, !!(flags & 1));
        }
      }
    };
    ws.onclose = function () { clearInterval(self.ping); var was = self.ok; self.ok = false; clearTimeout(to); if (was && self.onclose) self.onclose(); rej(new Error('closed')); };
    ws.onerror = function () {};
  });
};
Mq.prototype.sub = function (topic) { var id = this.pid++; this.ws.send(pkt(0x82, [id >> 8, id & 255].concat(str(topic), [0]))); };
Mq.prototype.pub = function (topic, msg, retain) { this.ws.send(pkt(0x30 | (retain ? 1 : 0), str(topic).concat(Array.from(enc.encode(msg))))); };
Mq.prototype.close = function () { try { this.ws.send(new Uint8Array([0xe0, 0])); this.ws.close(); } catch (e) {} };

// ---- 방 ----
// NET.make(game, opts) 방장, NET.join(code) 손님. 사건: onRoom(room), onAct(act), onStatus(text), onLost()
var NET = { id: Math.random().toString(36).slice(2, 10), host: false, code: null, room: null, mq: null, V: VER };
NET.connect = async function () {
  if (NET.mq && NET.mq.ok) return;
  var last = null;
  for (var i = 0; i < BROKERS.length; i++) {
    var m = new Mq();
    try { await m.open(BROKERS[i], 'hw' + NET.id + Math.random().toString(36).slice(2, 6)); NET.mq = m; NET.broker = BROKERS[i];
      m.on = onMsg; m.onclose = lost; return; }
    catch (e) { last = e; }
  }
  throw last || new Error('no broker');
};
function T(s) { return PREFIX + NET.code + '/' + s; }
function send(s, o, retain) { o.from = NET.id; NET.mq.pub(T(s), JSON.stringify(o), retain); }
function onMsg(topic, msg) {
  var o; try { o = JSON.parse(msg); } catch (e) { return; }
  var k = topic.slice(topic.lastIndexOf('/') + 1);
  if (k === 'room' && NET.peeking) { NET.peeked = o && o.game ? o : null; return; }
  if (k === 'room') { if (!o || !o.game) return; if (NET.host && o.from === NET.id) return; NET.room = o; if (NET.onRoom) NET.onRoom(o); return; }
  if (o.from === NET.id) return;
  if (k === 'hello' && NET.host && NET.room) {
    var r = NET.room, ps = r.players;
    if (o.v !== VER) { send('full', { to: o.from, old: 1 }); return; }
    if (!ps.some(function (p) { return p.id === o.from; })) {
      if (r.started || ps.length >= r.max) { send('full', { to: o.from }); return; }
      ps.push({ id: o.from, name: (o.name || '손님').slice(0, 8) });
    }
    pubRoom();
    return;
  }
  if (k === 'bye' && NET.host && NET.room) {
    if (!NET.room.started) NET.room.players = NET.room.players.filter(function (p) { return p.id !== o.from; });
    else if (NET.room.seats && NET.room.seats.indexOf(o.from) >= 0) { NET.room.seats[NET.room.seats.indexOf(o.from)] = 'AI'; NET.poke(); if (NET.onGone) NET.onGone(o.from); }
    pubRoom(); return;
  }
  if (k === 'full' && o.to === NET.id) { if (o.old && NET.onOld) NET.onOld(); else if (NET.onFull) NET.onFull(); return; }
  if (k === 'act') { got(o); return; }
  if (k === 'log') { if (o && o.acts) o.acts.forEach(function (a) { if (a) got(a); }); if (o && o.g === G) hostHave = o.acts.length; return; }
  if (k === 'chat' && NET.onChat) NET.onChat(o);
}
function pubRoom() { send('room', NET.room, true); if (NET.onRoom) NET.onRoom(NET.room); }
function subs() { (NET.host ? ['hello', 'bye', 'act', 'chat'] : ['room', 'act', 'log', 'full', 'chat']).forEach(function (s) { NET.mq.sub(T(s)); }); }
// 가족방처럼 정해진 번호의 방이 이미 열려 있는지 잠깐 엿보기(남아 있는 방 알림)
NET.peek = async function (code) {
  await NET.connect(); NET.peeking = true; NET.peeked = null; NET.code = code; NET.mq.sub(T('room'));
  await new Promise(function (r) { setTimeout(r, 1500); }); NET.peeking = false; return NET.peeked;
};
NET.make = async function (game, max, name, code) {
  await NET.connect();
  NET.host = true; NET.code = code || String(1000 + Math.floor(Math.random() * 9000));
  NET.room = { game: game, max: max, v: VER, players: [{ id: NET.id, name: name || '방장' }], started: false, t: Date.now() };
  subs();
  pubRoom();
  return NET.code;
};
NET.join = async function (code, name) {
  await NET.connect();
  NET.host = false; NET.code = code; NET.myName = name;
  subs();
  setTimeout(function () { send('hello', { name: name, v: VER }); }, 300);
  NET.helloTimer = setInterval(function () { if (NET.room && NET.room.players.some(function (p) { return p.id === NET.id; })) clearInterval(NET.helloTimer); else send('hello', { name: name, v: VER }); }, 2500);
};
NET.update = function (patch) { for (var k in patch) NET.room[k] = patch[k]; pubRoom(); };
NET.leave = function () { try { if (NET.host && NET.room) { NET.room.closed = true; send('room', NET.room, true); send('room', {}, true); send('log', {}, true); } else if (NET.code) send('bye', {}); } catch (e) {} if (NET.mq) NET.mq.close(); NET.mq = null; NET.code = null; NET.room = null; NET.host = false; };
NET.mySeat = function () { var r = NET.room; if (!r || !r.seats) return -1; return r.seats.indexOf(NET.id); };
NET.chat = function (t) { send('chat', { t: t, name: NET.myName }); };
// 행동 장부: 판(g)마다 n번째 행동을 모아 차례대로 꺼낸다. 중계가 메시지를 잃어도
// 방장은 장부 전체를 'log'로 계속 다시 알리고(남아 있는 메시지), 손님은 자기 행동이 장부에 오를 때까지 다시 보낸다
var G = 0, cur = 0, byG = {}, waiters = [], mine = {}, hostHave = 0, logT = null;
function book(g) { return byG[g] || (byG[g] = []); }
function got(a) {
  if (a == null || a.g == null || a.n == null) return;
  var b = book(a.g); if (b[a.n]) return; b[a.n] = a;
  if (NET.host && a.g === G) pubLog();
  if (a.g === G) wake();
}
function wake() { var b = book(G); while (waiters.length && b[cur]) { var a = b[cur++]; waiters.shift()(a); } }
function pubLog() { if (logT) return; logT = setTimeout(function () { logT = null; if (!NET.mq || !NET.mq.ok || !NET.code) return; var b = book(G), n = 0; while (b[n]) n++; send('log', { g: G, acts: b.slice(0, n) }, true); }, 120); }
NET.act = function (a) { a.g = G; a.n = cur++; book(G)[a.n] = a; send('act', a); if (NET.host) pubLog(); else mine[a.n] = a; };
NET.next = function () { return new Promise(function (res) { waiters.push(res); wake(); }); };
NET.poke = function () { var w = waiters.splice(0); w.forEach(function (r) { r({ a: '_re' }); }); };
NET.push = NET.poke;
NET.reset = function (g) { G = g || 0; cur = 0; waiters = []; mine = {}; hostHave = 0; for (var k in byG) if (+k < G - 1) delete byG[k]; };
// 손님: 장부에 안 오른 내 행동 다시 보내기, 방장: 장부 다시 알리기
setInterval(function () {
  if (!NET.code || !NET.mq || !NET.mq.ok || !G) return;
  if (NET.host) { var b = book(G); if (b.length) pubLog(); return; }
  for (var n in mine) { if (+n < hostHave) delete mine[n]; else send('act', mine[n]); }
}, 2000);
// 끊기면 조용히 다시 붙는다(1분 동안). 그래도 안 되면 onLost
var tries = 0;
function lost() {
  if (!NET.code) return;
  if (NET.onStatus) NET.onStatus('연결이 잠깐 끊겼어요. 다시 붙는 중...');
  var t0 = Date.now();
  (function again() {
    if (!NET.code) return;
    NET.mq = null;
    NET.connect().then(function () { subs(); if (NET.host && NET.room) { pubRoom(); pubLog(); } else send('hello', { name: NET.myName, v: VER }); if (NET.onStatus) NET.onStatus('다시 연결됐어요'); })
      .catch(function () { if (Date.now() - t0 < 60000) setTimeout(again, 2000); else if (NET.onLost) NET.onLost(); });
  })();
}
document.addEventListener('visibilitychange', function () { if (!document.hidden && NET.code && (!NET.mq || !NET.mq.ok)) lost(); });
NET.rng = function (seed) { var x = seed >>> 0 || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
root.NET = NET;
})(this);
