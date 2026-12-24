// 같이 하기(온라인 방) 공용: 가입 없는 무료 공개 MQTT 중계(WebSocket)로 방 번호 4자리에 모여 논다.
// 방식: 방장이 판을 시작하며 섞는 씨앗(seed)을 알리고, 모두 같은 규칙 엔진을 똑같이 돌린다.
//       누가 패를 내거나 고르면 그 "행동"만 방에 알리고, 다른 사람도 같은 행동을 자기 엔진에 넣는다(컴퓨터 자리는 방장이 대신 둠).
// 중계 서버는 아래 BROKERS 순서로 붙는다(모두 같은 순서라 같은 곳에 모임). 주소 끝 ?mq=ws://... 로 시험용 서버 지정.
// v6(끊김 대비)
//   - 방이 살아 있는지: 방 글(room)은 중계에 남아 있어서 방장이 사라져도 보인다. 그래서 방장이 대답(pong)하거나 소식(hb)을 보내야 살아 있는 방으로 친다
//   - 소식(hb)을 4초마다 보낸다. 방장은 소식이 끊긴 사람 자리를 컴퓨터에게 맡기고(room.seats[i] = 'AI'), 돌아오면 돌려준다(room.own = 원래 자리 주인)
//   - 다시 들어오기: 같은 번호(NET.id)로 hello를 보내면 치는 중이어도 받아 준다. 들어온 쪽은 방장 장부(log)를 처음부터 다시 돌려 판을 맞춘다
//   - 늦게 온 사람: 치는 중이어도 나간 사람 자리나 컴퓨터 자리가 있으면 거기 앉는다(같은 방법으로 판을 맞춤)
//   - 장부(log)가 정답: 손님 판에 이미 들어간 행동이 장부와 다르면 onDesync(방 화면이 새로고침해서 다시 맞춤)
(function (root) {
'use strict';
var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
var q = /[?&]mq=([^&]+)/.exec(location.search); if (q) BROKERS = [decodeURIComponent(q[1])];
var PREFIX = 'hanpan-hwatu/v1/';
var VER = 7; // 같이 하기 약속 판. 바뀌면 옛 화면과 섞이지 않게 새로고침을 부탁한다
var HB = 4000, QUIET = 32000, HOSTQUIET = 26000; // 소식 간격, 이만큼 소식이 없으면 자리를 컴퓨터에게, 방장이 이만큼 조용하면 손님에게 알림
var enc = new TextEncoder(), dec = new TextDecoder();
function now() { return Date.now(); }
function str(s) { var b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
function pkt(type, body) { var len = body.length, l = []; do { var d = len % 128; len = Math.floor(len / 128); if (len) d |= 128; l.push(d); } while (len); return new Uint8Array([type].concat(l, body)); }
// ---- 아주 작은 MQTT 3.1.1 손님(QoS 0만) ----
function Mq() { this.ws = null; this.on = null; this.buf = new Uint8Array(0); this.pid = 1; this.ok = false; this.lastRx = 0; }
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
      self.lastRx = now();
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
          if (self.on) { try { self.on(topic, msg, !!(flags & 1)); } catch (x) { if (root.console) console.error(x); } } // 셋째 값: 중계에 남아 있던 글인가(retained)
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
// 줄이 살아 있는지 찔러 보기: ms 안에 아무 답이 없으면 죽은 줄
Mq.prototype.probe = function (ms, dead) { var self = this, t0 = now(); try { this.ws.send(new Uint8Array([0xc0, 0])); } catch (e) { dead(); return; } setTimeout(function () { if (self.ok && self.lastRx < t0) dead(); }, ms); };

// ---- 방 ----
// NET.make(game, max, name, code) 방장, NET.join(code, name) 손님, NET.rehost(code, room) 방장이 새로고침 뒤 다시 엶
// 사건: onRoom(room|null), onStatus(text), onLost(), onFull(), onOld(), onChat(o), onHost(조용한가), onAhead(), onDesync()
var NET = { id: Math.random().toString(36).slice(2, 10), host: false, code: null, room: null, mq: null, V: VER, live: false, fresh: false };
var seen = {}, gone = {}, hostSeen = 0, hostAway = false, lastTick = now();
var connP = null;
NET.connect = function (same) {
  if (NET.mq && NET.mq.ok) return Promise.resolve();
  if (connP) return connP; // 붙는 중에 또 부르면 같은 줄을 기다림(줄이 두 개 생기지 않게)
  connP = (async function () {
    var list = same && NET.broker ? [NET.broker] : BROKERS, last = null; // 다시 붙을 때는 방이 있는 그 서버로만
    for (var i = 0; i < list.length; i++) {
      var m = new Mq();
      try { await m.open(list[i], 'hw' + NET.id + Math.random().toString(36).slice(2, 6)); NET.mq = m; NET.broker = list[i];
        m.on = onMsg; m.onclose = lost; return; }
      catch (e) { last = e; }
    }
    throw last || new Error('no broker');
  })();
  var done = function () { connP = null; }; connP.then(done, done);
  return connP;
};
// 공개 중계라 누구나 글을 올릴 수 있다. 방 글의 이름은 화면에 그대로 쓰이니 꺾쇠, 따옴표 같은 글자를 빼고, 숫자 칸은 숫자로 맞춘다
function cleanName(s) { return String(s == null ? '' : s).replace(/[<>&"'`\\\u0000-\u001f\u007f]/g, '').trim().slice(0, 8) || '손님'; }
NET.cleanName = cleanName;
var NUMS = ['n', 'max', 'v', 't', 'seed', 'first', 'gameNo', 'big', 'rate', 'month', 'mid'], IDS = ['seats', 'own', 'left'];
function cleanRoom(o) {
  if (!o || typeof o !== 'object' || !o.game) return o;
  o.game = String(o.game).replace(/[^a-z0-9]/gi, '').slice(0, 12);
  o.players = (Array.isArray(o.players) ? o.players : []).filter(function (p) { return p && typeof p.id === 'string' && p.id; }).map(function (p) { return { id: p.id.slice(0, 24), name: cleanName(p.name) }; });
  NUMS.forEach(function (k) { if (o[k] != null) o[k] = +o[k] || 0; });
  IDS.forEach(function (k) { if (o[k] != null) o[k] = (Array.isArray(o[k]) ? o[k] : []).map(function (x) { return String(x).slice(0, 24); }); });
  if (o.mode != null) o.mode = o.mode === 'm12' ? 'm12' : 'one';
  if (o.rule != null) { var ru = {}; if (typeof o.rule === 'object') for (var k in o.rule) if (/^[a-zA-Z0-9]{1,14}$/.test(k) && typeof o.rule[k] === 'number') ru[k] = o.rule[k]; o.rule = ru; }
  o.started = !!o.started; if (o.closed != null) o.closed = !!o.closed;
  return o;
}
function T(s) { return PREFIX + NET.code + '/' + s; }
function send(s, o, retain) { if (!NET.mq || !NET.mq.ok || !NET.code) return false; o.from = NET.id; try { NET.mq.pub(T(s), JSON.stringify(o), retain); return true; } catch (e) { return false; } }
function hostOf(r) { return r && r.players && r.players[0] ? r.players[0].id : null; }
function hostId() { return hostOf(NET.room); }
// 손님: 방장이 살아 있다는 표시(pong, hb, 방금 보낸 방 글)를 받음
function hostHere() { hostSeen = now(); if (hostAway) { hostAway = false; if (NET.onHost) NET.onHost(false); } }
function alive() {
  hostHere();
  if (!NET.live) { NET.live = true; if (NET.room && NET.onRoom) NET.onRoom(NET.room); }
}
// 방장: 이 사람에게서 소식이 옴. 컴퓨터가 대신 두던 자리면 돌려줌(스스로 나간 사람은 빼고)
function back(id) {
  seen[id] = now();
  var r = NET.room; if (!NET.host || !r || !r.started || !r.own || gone[id]) return;
  var i = r.own.indexOf(id); if (i < 0 || r.seats[i] === id) return;
  r.seats[i] = id; pubRoom(); NET.poke();
}
// 방장: i번 자리를 컴퓨터에게 맡김(원래 주인은 room.own에 남아 돌아오면 돌려줌)
function away(i) {
  var r = NET.room, id = r.seats[i]; if (id === 'AI' || id === NET.id) return;
  r.seats[i] = 'AI'; pubRoom(); NET.poke();
}
function onMsg(topic, msg, retained) {
  var o; try { o = JSON.parse(msg); } catch (e) { return; }
  if (!o) return;
  var k = topic.slice(topic.lastIndexOf('/') + 1);
  if (k === 'room') cleanRoom(o);
  if (NET.peeking) { if (k === 'room') NET.peeked = o.game ? o : null; else if (k === 'pong' && o.to === NET.id) NET.alive = true; return; }
  if (!NET.code) return;
  if (k === 'room') {
    if (!o.game) return;
    if (NET.host) { // 다른 사람이 같은 번호로 방을 새로 열었으면 내 방은 조용히 접는다(중계에 남은 새 방 글은 건드리지 않음)
      if (!retained && !o.closed && hostOf(o) && hostOf(o) !== NET.id) { NET.drop(); if (NET.onRoom) NET.onRoom(null); }
      return;
    }
    if (NET.room && hostOf(o) !== hostId()) NET.live = false; // 방장이 바뀜(새 방): 살아 있는지부터 다시 확인
    NET.room = o;
    if (!retained && o.from === hostOf(o)) { NET.live = true; hostHere(); } // 방장이 방금 보낸 글
    if (NET.live && NET.onRoom) NET.onRoom(o); // 남아 있던 옛 방 글일 수 있으니, 방장이 살아 있는 걸 확인한 뒤에만 화면에 알림
    return;
  }
  if (k === 'log') {
    if (!o.acts || (NET.host && !NET.rehosting)) return;
    logSeen[o.g] = 1; o.acts.forEach(function (a) { if (a) got(a, true); }); if (o.g === G) hostHave = o.acts.length;
    logW = logW.filter(function (f) { return !f(o.g); });
    return;
  }
  if (o.from === NET.id) return;
  if (!NET.host && NET.live && !retained && o.from === hostId()) hostHere(); // 방장이 보낸 것은 무엇이든 살아 있다는 표시
  if (k === 'pong') { if (o.to === NET.id && !NET.host) alive(); return; }
  if (k === 'ping') { if (NET.host && NET.room) send('pong', { to: o.from }); return; }
  if (k === 'hb') {
    if (NET.host) { if (o.away) { var ai = NET.room && NET.room.started && NET.room.seats ? NET.room.seats.indexOf(o.from) : -1; if (ai >= 0) away(ai); } else back(o.from); }
    else if (o.from === hostId()) { if (o.away) { hostAway = true; if (NET.onHost) NET.onHost(true); } else alive(); }
    return;
  }
  if (k === 'hello' && NET.host && NET.room) {
    var r = NET.room, ps = r.players;
    if (o.v !== VER) { send('full', { to: o.from, old: 1 }); return; }
    if (r.started) { // 치는 중: 원래 자리 주인은 다시 들어옴(새로고침, 끊겼다 돌아옴). 새로 온 사람은 나간 사람 자리나 컴퓨터 자리에 앉음
      var own = r.own || (r.own = r.seats.slice()), left = r.left || [], hi = own.indexOf(o.from);
      if (hi < 0) {
        for (var i = 0; i < own.length && hi < 0; i++) if (own[i] !== 'AI' && left.indexOf(own[i]) >= 0) hi = i;
        if (hi < 0) hi = own.indexOf('AI');
        if (hi < 0) { send('full', { to: o.from }); return; }
        var oldId = own[hi]; if (oldId !== 'AI') r.players = ps.filter(function (p) { return p.id !== oldId; });
        own[hi] = o.from; r.players.push({ id: o.from, name: cleanName(o.name) });
      }
      delete gone[o.from]; seen[o.from] = now(); r.left = left.filter(function (x) { return x !== o.from && own.indexOf(x) >= 0; });
      r.seats[hi] = o.from; pubRoom(); pubLog(); NET.poke(); return;
    }
    seen[o.from] = now();
    if (!ps.some(function (p) { return p.id === o.from; })) {
      if (ps.length >= r.max) { send('full', { to: o.from }); return; }
      ps.push({ id: o.from, name: cleanName(o.name) });
    }
    pubRoom();
    return;
  }
  if (k === 'bye' && NET.host && NET.room) {
    var rb = NET.room;
    if (!rb.started) { rb.players = rb.players.filter(function (p) { return p.id !== o.from; }); delete seen[o.from]; pubRoom(); }
    else if (rb.own && rb.own.indexOf(o.from) >= 0) { // 치다가 스스로 나감: 그 자리는 끝까지 컴퓨터가(다시 들어오면 돌려줌)
      gone[o.from] = 1; rb.left = (rb.left || []).filter(function (x) { return x !== o.from; }).concat([o.from]);
      var bi = rb.seats.indexOf(o.from); if (bi >= 0) away(bi); else pubRoom();
    }
    return;
  }
  if (k === 'full' && o.to === NET.id) { if (o.old && NET.onOld) NET.onOld(); else if (NET.onFull) NET.onFull(); return; }
  if (k === 'act') {
    var ra = NET.room, own = ra && ra.own;
    if (NET.host) { // 그 자리 주인이 보낸 것만, 그리고 지금 그 사람이 두는 자리일 때만 받음
      if (!own || own[o.s] !== o.from) return;
      back(o.from); if (ra.seats[o.s] !== o.from) return;
    } else if (own && o.from !== hostId() && own[o.s] !== o.from) return;
    got(o); return;
  }
  if (k === 'chat') { if (NET.host) back(o.from); if (NET.onChat) NET.onChat(o); }
}
function pubRoom() { send('room', NET.room, true); if (NET.onRoom) NET.onRoom(NET.room); }
function subs() { (NET.host ? ['hello', 'bye', 'act', 'chat', 'ping', 'hb', 'room'] : ['room', 'act', 'log', 'full', 'chat', 'pong', 'hb']).forEach(function (s) { NET.mq.sub(T(s)); }); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
// 정해진 번호의 방이 지금 열려 있는지 엿보기. 방 글이 남아 있어도 방장이 대답(pong)하지 않으면 죽은 방
// raw면 { room, alive }를 그대로 돌려줌(내가 방장이던 방을 다시 여는지 볼 때)
NET.peek = async function (code, raw) {
  await NET.connect(); NET.peeking = true; NET.peeked = null; NET.alive = false; NET.code = code;
  try {
    NET.mq.sub(T('room')); NET.mq.sub(T('pong'));
    for (var i = 0; i < 12 && !NET.peeked; i++) await sleep(100);
    if (NET.peeked && !NET.peeked.closed) for (var j = 0; j < 18 && !NET.alive; j++) { if (j % 6 === 0) send('ping', {}); await sleep(100); }
  } finally { NET.peeking = false; NET.code = null; }
  var room = NET.peeked && !NET.peeked.closed ? NET.peeked : null;
  return raw ? { room: room, alive: NET.alive } : (NET.alive ? room : null);
};
NET.make = async function (game, max, name, code) {
  await NET.connect();
  NET.host = true; NET.live = true; NET.code = code || String(1000 + Math.floor(Math.random() * 9000));
  NET.room = { game: game, max: max, v: VER, players: [{ id: NET.id, name: name || '방장' }], started: false, t: now() };
  seen = {}; gone = {};
  subs();
  pubRoom();
  return NET.code;
};
// 방장이 새로고침한 뒤: 중계에 남아 있던 내 방 글과 장부로 방을 다시 연다(장부를 다 받으면 rehosting을 끈다)
NET.rehost = async function (code, room) {
  await NET.connect();
  NET.host = true; NET.live = true; NET.code = code; NET.room = room; NET.rehosting = true;
  seen = {}; gone = {}; (room.left || []).forEach(function (id) { gone[id] = 1; });
  subs(); NET.mq.sub(T('log'));
  send('room', room, true);
};
NET.join = async function (code, name) {
  await NET.connect();
  NET.host = false; NET.code = code; NET.myName = name; NET.live = false; NET.room = null; NET.fresh = true; hostAway = false;
  subs();
  var hi = function () { send('hello', { name: name, v: VER }); send('ping', {}); };
  setTimeout(hi, 250);
  clearInterval(NET.helloTimer);
  NET.helloTimer = setInterval(function () { // 방장이 살아 있고 내가 명단에 오를 때까지(명단에서 빠지면 다시) 인사
    if (!NET.code || NET.host) { clearInterval(NET.helloTimer); return; }
    var r = NET.room;
    if (!NET.live || !r || !r.players || !r.players.some(function (p) { return p.id === NET.id; })) hi();
  }, 2500);
};
NET.update = function (patch) { for (var k in patch) NET.room[k] = patch[k]; pubRoom(); };
// 아무 글도 남기지 않고 줄만 끊음
NET.drop = function () { clearInterval(NET.helloTimer); if (NET.mq) { NET.mq.onclose = null; NET.mq.close(); } NET.mq = null; NET.code = null; NET.room = null; NET.host = false; NET.live = false; NET.rehosting = false; seen = {}; gone = {}; };
NET.leave = function () {
  try { if (NET.host && NET.room) { NET.room.closed = true; send('room', NET.room, true); send('room', {}, true); send('log', {}, true); } else if (NET.code) send('bye', {}); } catch (e) {}
  NET.drop();
};
// 화면을 닫거나 새로고침할 때: 자리는 지킨 채 잠깐 비운다고만 알림(방장이 바로 컴퓨터에게 맡김, 방장이면 손님에게 알림이 뜸)
NET.away = function () { send('hb', { away: 1 }); };
NET.mySeat = function () { var r = NET.room; if (!r || !r.seats) return -1; return (r.own || r.seats).indexOf(NET.id); };
NET.chat = function (t) { send('chat', { t: t, name: NET.myName }); };
// 행동 장부: 판(g)마다 n번째 행동을 모아 차례대로 꺼낸다. 중계가 메시지를 잃어도
// 방장은 장부 전체를 'log'로 계속 다시 알리고(남아 있는 메시지), 손님은 자기 행동이 장부에 오를 때까지 다시 보낸다
var G = 0, cur = 0, byG = {}, waiters = [], watchers = [], mine = {}, hostHave = 0, logT = null, logSeen = {}, logW = [];
function book(g) { return byG[g] || (byG[g] = []); }
function sameAct(x, y) { return x.a === y.a && x.s === y.s && JSON.stringify(x.v) === JSON.stringify(y.v); }
// auth: 방장 장부에서 온 것(정답). 손님 판에 이미 다른 행동이 들어가 있으면 어긋난 것
function got(a, auth) {
  if (a == null || a.g == null || a.n == null) return;
  var b = book(a.g);
  if (b[a.n]) {
    if (auth && !NET.host && !sameAct(b[a.n], a)) {
      if (a.g === G && a.n < cur) { if (NET.onDesync) NET.onDesync(); } // 이미 내 판에 넣어 버림: 처음부터 다시 맞춰야 함
      else { b[a.n] = a; delete mine[a.n]; }
    }
    return;
  }
  b[a.n] = a;
  if (NET.host && a.g === G) pubLog();
  if (a.g === G) wake();
}
function wake() {
  var b = book(G);
  while (waiters.length && b[cur]) { var a = b[cur++]; waiters.shift()(a); }
  if (!b[cur]) return;
  if (watchers.length) { var w = watchers.splice(0); w.forEach(function (r) { r(); }); }
  else if (!waiters.length && NET.onAhead) setTimeout(NET.onAhead, 0); // 기다리는 곳이 없는데 다음 행동이 와 있음(내 자리를 컴퓨터가 대신 둠)
}
function pubLog() { if (logT) return; logT = setTimeout(function () { logT = null; if (!NET.host || !NET.mq || !NET.mq.ok || !NET.code) return; var b = book(G), n = 0; while (b[n]) n++; send('log', { g: G, acts: b.slice(0, n) }, true); }, 120); }
NET.act = function (a) { a.g = G; a.n = cur++; book(G)[a.n] = a; send('act', a); if (NET.host) pubLog(); else mine[a.n] = a; };
NET.next = function () { return new Promise(function (res) { waiters.push(res); wake(); }); };
NET.has = function () { return !!book(G)[cur]; }; // 다음 행동이 이미 장부에 있나(다시 들어와 따라잡는 중이거나, 컴퓨터가 대신 둠)
NET.take = function () { return book(G)[cur++]; };
NET.lag = function () { var b = book(G), n = cur; while (b[n]) n++; return n - cur; }; // 장부에 밀려 있는 행동 수
NET.wait = function () { return new Promise(function (res) { if (book(G)[cur]) res(); else watchers.push(res); }); }; // 다음 행동이 장부에 오를 때까지(꺼내지는 않음)
NET.unwait = function () { watchers = []; };
// 방장: 방금 꺼낸 행동이 지금 차례와 안 맞음(어긋난 손님이 보낸 것). 그 뒤로는 버리고 장부를 다시 알림
NET.bad = function () { var b = book(G); cur--; b.length = cur; if (NET.host) pubLog(); };
// g판 장부를 한 번이라도 받을 때까지 기다림(길어야 ms)
NET.waitLog = function (g, ms) { return new Promise(function (res) { if (logSeen[g]) { res(true); return; } var done = false; logW.push(function (gg) { if (done) return true; if (gg !== g) return false; done = true; res(true); return true; }); setTimeout(function () { if (!done) { done = true; res(false); } }, ms); }); };
NET.poke = function () { var w = waiters.splice(0); w.forEach(function (r) { r({ a: '_re' }); }); };
NET.push = NET.poke;
NET.reset = function (g) { G = g || 0; cur = 0; waiters = []; watchers = []; mine = {}; hostHave = 0; for (var k in byG) if (+k < G - 1) delete byG[k]; };
// 손님: 장부에 안 오른 내 행동 다시 보내기, 방장: 장부 다시 알리기
setInterval(function () {
  if (!NET.code || !NET.mq || !NET.mq.ok || !G) return;
  if (NET.host) { var b = book(G); if (b.length) pubLog(); return; }
  for (var n in mine) { if (+n < hostHave) delete mine[n]; else send('act', mine[n]); }
}, 2000);
// 살아 있다는 소식 보내기. 방장: 소식 끊긴 사람 자리는 컴퓨터에게. 손님: 방장이 조용하면 알림
setInterval(function () {
  var t = now(), gap = t - lastTick; lastTick = t;
  if (!NET.code || NET.peeking || !NET.mq || !NET.mq.ok) return;
  send('hb', {});
  var r = NET.room; if (!r) return;
  if (gap > HB * 3) { for (var k in seen) seen[k] = t; hostSeen = t; return; } // 내 화면이 잠들었다 깸: 처음부터 다시 셈
  if (NET.host) {
    if (r.started && r.seats) r.seats.forEach(function (id, i) { if (id === 'AI' || id === NET.id) return; if (!seen[id]) seen[id] = t; if (t - seen[id] > QUIET) away(i); });
    else if (!r.started) { // 기다리는 방: 오래 소식 없는 사람은 명단에서 뺌(돌아오면 다시 인사해서 들어옴)
      var keep = r.players.filter(function (p) { if (p.id === NET.id) return true; if (!seen[p.id]) seen[p.id] = t; return t - seen[p.id] < QUIET + 8000; });
      if (keep.length !== r.players.length) { r.players = keep; pubRoom(); }
    }
  } else if (NET.live && NET.onHost) NET.onHost(hostAway || t - hostSeen > HOSTQUIET);
}, HB);
// 끊기면 조용히 다시 붙는다(1분 동안, 방이 있는 그 서버로). 그래도 안 되면 onLost
var relink = false;
function lost() {
  if (!NET.code || relink) return;
  relink = true;
  if (NET.onStatus) NET.onStatus('연결이 잠깐 끊겼어요. 다시 붙는 중...');
  var t0 = now();
  (function again() {
    if (!NET.code) { relink = false; return; }
    NET.mq = null;
    NET.connect(true).then(function () {
      relink = false; if (!NET.code) return;
      subs(); var t = now(); for (var k in seen) seen[k] = t; hostSeen = t;
      if (NET.host && NET.room) { send('room', NET.room, true); pubLog(); } else { send('hello', { name: NET.myName, v: VER }); send('ping', {}); }
      if (NET.onStatus) NET.onStatus('다시 연결됐어요');
    }).catch(function () { if (now() - t0 < 60000) setTimeout(again, 2000); else { relink = false; if (NET.onLost) NET.onLost(); } });
  })();
}
// 다른 앱에 다녀오거나 화면이 꺼졌다 켜지면 줄이 죽어 있을 수 있다: 찔러 보고 답이 없으면 바로 새로 붙음
var hiddenAt = 0;
document.addEventListener('visibilitychange', function () {
  if (document.hidden) { hiddenAt = now(); return; }
  var was = hiddenAt ? now() - hiddenAt : 0; hiddenAt = 0;
  if (!NET.code || NET.peeking) return;
  if (!NET.mq || !NET.mq.ok) { lost(); return; }
  if (was > 3000) { var m = NET.mq; m.probe(2500, function () { if (NET.mq !== m) return; m.onclose = null; m.ok = false; try { m.ws.close(); } catch (e) {} lost(); }); }
  send('hb', {});
});
NET.rng = function (seed) { var x = seed >>> 0 || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
// 시험용 손잡이: 장부와 연결 상태 들여다보기
NET._dbg = function () { return { G: G, cur: cur, book: book(G).length, mine: Object.keys(mine).length, hostHave: hostHave, seen: seen, live: NET.live, acts: book(G).slice() }; };
root.NET = NET;
})(this);
