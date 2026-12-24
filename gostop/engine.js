// 고스톱(맞고, 2인) 규칙 엔진. 화면과 따로 동작하고, node로도 시험한다(test/sim.js).
// 규칙 기준: 온라인 맞고 표준(7점 나기, 3고부터 배수, 피박 7장 이하(셋이서는 5장 이하), 광박, 고박, 흔들기/폭탄, 멍따, 뻑/자뻑/3뻑, 쪽, 따닥, 쓸)
(function (root) {
'use strict';
// 카드: id = (월-1)*4 + i. kind: g 광, y 열끗, t 띠, p 피
// 그림 이름은 위키미디어 공용 "Hwatu <Month> <Kind>.svg"(Spenĉjo, CC BY-SA 4.0)
var MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
var MK = '송학,매조,벚꽃,흑싸리,난초,모란,홍싸리,공산,국화,단풍,오동,비'.split(',');
var SPEC = [
  // [월, kind, 추가, 그림 이름]
  [1,'g',{},'Hikari'],[1,'t',{tt:'hong'},'Tanzaku'],[1,'p',{},'Kasu 1'],[1,'p',{},'Kasu 2'],
  [2,'y',{bird:1},'Tane'],[2,'t',{tt:'hong'},'Tanzaku'],[2,'p',{},'Kasu 1'],[2,'p',{},'Kasu 2'],
  [3,'g',{},'Hikari'],[3,'t',{tt:'hong'},'Tanzaku'],[3,'p',{},'Kasu 1'],[3,'p',{},'Kasu 2'],
  [4,'y',{bird:1},'Tane'],[4,'t',{tt:'cho'},'Tanzaku'],[4,'p',{},'Kasu 1'],[4,'p',{},'Kasu 2'],
  [5,'y',{},'Tane'],[5,'t',{tt:'cho'},'Tanzaku'],[5,'p',{},'Kasu 1'],[5,'p',{},'Kasu 2'],
  [6,'y',{},'Tane'],[6,'t',{tt:'cheong'},'Tanzaku'],[6,'p',{},'Kasu 1'],[6,'p',{},'Kasu 2'],
  [7,'y',{},'Tane'],[7,'t',{tt:'cho'},'Tanzaku'],[7,'p',{},'Kasu 1'],[7,'p',{},'Kasu 2'],
  [8,'g',{},'Hikari'],[8,'y',{bird:1},'Tane'],[8,'p',{},'Kasu 1'],[8,'p',{},'Kasu 2'],
  [9,'y',{guk:1},'Tane'],[9,'t',{tt:'cheong'},'Tanzaku'],[9,'p',{},'Kasu 1'],[9,'p',{},'Kasu 2'],
  [10,'y',{},'Tane'],[10,'t',{tt:'cheong'},'Tanzaku'],[10,'p',{},'Kasu 1'],[10,'p',{},'Kasu 2'],
  [11,'g',{},'Hikari'],[11,'p',{},'Kasu 1'],[11,'p',{},'Kasu 2'],[11,'p',{pi:2},'Kasu 3'],
  [12,'g',{rain:1},'Hikari'],[12,'y',{},'Tane'],[12,'t',{tt:'bi'},'Tanzaku'],[12,'p',{pi:2},'Kasu']
];
var CARDS = SPEC.map(function (s, id) {
  var c = { id: id, m: s[0], k: s[1], pi: s[1] === 'p' ? (s[2].pi || 1) : 0, tt: s[2].tt || '', bird: !!s[2].bird,
    rain: !!s[2].rain, guk: !!s[2].guk, file: 'Hwatu ' + MON[s[0] - 1] + ' ' + s[3] };
  return c;
});
// 보너스패(조커) 2장: 둘 다 쌍피(48, 49). 월 0이라 짝이 없다. 그림은 직접 그린 cards/48, 49(같은 그림)
CARDS.push({ id: 48, m: 0, k: 'p', pi: 2, tt: '', bird: false, rain: false, guk: false, bonus: true, file: '' });
CARDS.push({ id: 49, m: 0, k: 'p', pi: 2, tt: '', bird: false, rain: false, guk: false, bonus: true, file: '' });
// 집마다 다른 규칙(설정). 기본은 온라인 맞고 표준. st.rule에 담아 같이 하기면 방장 것을 모두 씀
var RULE = { goal2: 7, goal3: 3, bonus: 1, pibak: 7, pibak3: 5, gwangbak: 1, mung: 1, gobak: 1, shake: 1, steal: 1, ppeok3: 1, chong: 1, guk: 1, firstPpeok: 1, nagari: 1 }; // firstPpeok, nagari는 화면이 씀
function R(st) { var r = (st && st.rule) || {}, o = {}; for (var k in RULE) o[k] = r[k] == null ? RULE[k] : r[k]; return o; }
function isBonus(id) { return id !== 'X' && CARDS[id].bonus; }
var BOMB = 'X'; // 폭탄 뒤 손에 들어오는 빈 패(내면 뒤집기만 한다)

function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// 점수 계산. gukAsPi: 국진(9월 열끗)을 쌍피로 칠지(null이면 유리한 쪽 자동)
function score(caps, gukAsPi) {
  if (gukAsPi == null) {
    var a = score(caps, false), b = score(caps, true);
    var va = a.total * (a.mung ? 2 : 1), vb = b.total * (b.mung ? 2 : 1);
    return vb >= va ? b : a;
  }
  var g = 0, rain = 0, y = 0, birds = 0, t = 0, hong = 0, cheong = 0, cho = 0, pi = 0;
  caps.forEach(function (id) {
    var c = CARDS[id];
    if (c.k === 'g') { g++; if (c.rain) rain = 1; }
    else if (c.k === 'y') { if (c.guk && gukAsPi) pi += 2; else { y++; if (c.bird) birds++; } }
    else if (c.k === 't') { t++; if (c.tt === 'hong') hong++; if (c.tt === 'cheong') cheong++; if (c.tt === 'cho') cho++; }
    else pi += c.pi;
  });
  var r = { gCount: g, yCount: y, tCount: t, piCount: pi, gukAsPi: !!gukAsPi, items: [] };
  var gs = g === 5 ? 15 : g === 4 ? 4 : g === 3 ? (rain ? 2 : 3) : 0;
  r.gwang = gs; if (gs) r.items.push([g === 5 ? '오광' : g === 4 ? '사광' : (rain ? '비삼광' : '삼광'), gs]);
  r.godori = birds === 3 ? 5 : 0; if (r.godori) r.items.push(['고도리', 5]);
  r.yul = y >= 5 ? y - 4 : 0; if (r.yul) r.items.push(['열끗 ' + y + '장', r.yul]);
  r.hong = hong === 3 ? 3 : 0; if (r.hong) r.items.push(['홍단', 3]);
  r.cheong = cheong === 3 ? 3 : 0; if (r.cheong) r.items.push(['청단', 3]);
  r.cho = cho === 3 ? 3 : 0; if (r.cho) r.items.push(['초단', 3]);
  r.tti = t >= 5 ? t - 4 : 0; if (r.tti) r.items.push(['띠 ' + t + '장', r.tti]);
  r.pi = pi >= 10 ? pi - 9 : 0; if (r.pi) r.items.push(['피 ' + pi + '장', r.pi]);
  r.mung = y >= 7; // 멍따(열끗 7장 이상) 2배
  r.total = gs + r.godori + r.yul + r.hong + r.cheong + r.cho + r.tti + r.pi;
  return r;
}
// 국진(9월 열끗): 처음엔 열끗 자리. 쌍피로 치는 쪽이 더 높아지면 turn()이 물어 보고 st.guk[p]를 바꾼다(st.guk가 없으면 늘 유리한 쪽)
function sc(st, p) { return score(st.caps[p], st.gukFix ? false : st.guk ? st.guk[p] : null); }
// 지는 쪽 장수. 국진은 열끗으로 둘 수도 쌍피로 칠 수도 있어 피 장수를 둘 다 잰다(규칙에서 국진을 열끗으로 묶었으면 하나뿐)
function loserCounts(caps, fixed) {
  var a = score(caps, false), b = fixed ? a : score(caps, true);
  return { gCount: a.gCount, yCount: a.yCount, pis: [a.piCount, b.piCount] };
}
// 피박: 피가 limit장 이하일 때. 한 장도 없으면 면제. 국진은 지는 쪽에 유리하게 봐서, 어느 쪽으로 쳐도 피박일 때만 피박이다
// (피 0장에 국진만 있으면 국진을 열끗으로 두면 되니 피박 아님)
function isPibak(lc, limit) { return limit > 0 && lc.pis.every(function (n) { return n > 0 && n <= limit; }); }
// 고 점수: 1고 +1, 2고 +2, 3고부터 +고 수 그리고 2배씩
function withGo(base, go) { var t = base + go; if (go >= 3) t *= Math.pow(2, go - 2); return t; }

// 최종 정산(이긴 사람 w)
function settleOne(st, w, l) {
  var s = sc(st, w), lc = loserCounts(st.caps[l], st.gukFix), ru = R(st);
  var go = st.go[w], mul = [], pts = withGo(s.total, go), m = 1;
  if (go >= 3) mul.push([go + '고', Math.pow(2, go - 2)]);
  if (st.shakes[w] && ru.shake) { m *= Math.pow(2, st.shakes[w]); mul.push(['흔들기/폭탄', Math.pow(2, st.shakes[w])]); }
  if (s.mung && ru.mung) { m *= 2; mul.push(['멍따', 2]); }
  var pb = (st.n || 2) === 3 ? ru.pibak3 : ru.pibak; // 피박: 맞고는 피 7장 이하, 셋이서는 5장 이하가 표준
  if (s.pi > 0 && isPibak(lc, pb)) { m *= 2; mul.push(['피박', 2, '피 ' + sc(st, l).piCount + '장']); } // 셋째 칸: 결과 창에 보여 줄 까닭
  if (ru.gwangbak && s.gwang > 0 && lc.gCount === 0) { m *= 2; mul.push(['광박', 2]); }
  if (ru.gobak && st.go[l] > 0) { m *= 2; mul.push(['고박', 2]); }
  if (st.nagariMul > 1) { m *= st.nagariMul; mul.push(['나가리', st.nagariMul]); }
  if (st.month && monthHave(st.caps[w], st.month) === 4) { m *= 2; mul.push([st.month + '월 4장', 2]); } // 열두 달 판: 그 판의 달 4장을 다 먹으면 2배
  return { winner: w, base: s.total, go: go, items: s.items, mul: mul, points: pts * m, score: s };
}
// 최종 정산(이긴 사람 w). 3인이면 진 사람마다 따로 셈(pay[진 사람] = 낼 점수). 고박은 고 한 사람이 다른 사람 몫까지
function settle(st, w) {
  var n = st.n || 2;
  if (n === 2) { var r2 = settleOne(st, w, 1 - w); r2.pay = {}; r2.pay[1 - w] = r2.points; return r2; }
  var res = null, pay = {}, per = {};
  for (var l = 0; l < n; l++) if (l !== w) { per[l] = settleOne(st, w, l); if (!res || per[l].points > res.points) res = per[l]; }
  var goer = -1; if (R(st).gobak) for (l = 0; l < n; l++) if (l !== w && st.go[l] > 0) goer = l;
  for (l = 0; l < n; l++) if (l !== w) pay[l] = per[l].points;
  if (goer >= 0) { for (l = 0; l < n; l++) if (l !== w && l !== goer) { pay[goer] += pay[l]; pay[l] = 0; } }
  var out = { winner: w, base: res.base, go: res.go, items: res.items, mul: per[firstLoser(st, w)].mul, points: 0, score: res.score, pay: pay, per: per, goBak: goer };
  for (l in pay) out.points += pay[l];
  return out;
}
function firstLoser(st, w) { var n = st.n || 2; for (var k = 1; k < n; k++) { var l = (w + k) % n; return l; } }
function others(st, p) { var n = st.n || 2, r = []; for (var k = 1; k < n; k++) r.push((p + k) % n); return r; }
function goal(st) { var r = R(st); return (st.n || 2) === 3 ? r.goal3 : r.goal2; }

function newGame(opts) {
  opts = opts || {};
  var rnd = opts.rnd || Math.random;
  for (var tries = 0; tries < 100; tries++) {
    var deck = shuffle(CARDS.filter(function (c) { return !c.bonus || R(opts).bonus; }).map(function (c) { return c.id; }), rnd);
    var n = opts.n || 2, z = function () { var a = []; for (var q = 0; q < n; q++) a.push(0); return a; }, e = function () { var a = []; for (var q = 0; q < n; q++) a.push([]); return a; };
    var st = { n: n, hands: e(), floor: [], caps: e(), piles: {}, go: z(), goScore: z(), shakes: z(), ppeok: z(), guk: z().map(function () { return false; }), gukNo: z(),
      first: opts.first || 0, turn: opts.first || 0, nagariMul: opts.nagariMul || 1, over: false, result: null, turns: 0, log: [], rule: opts.rule || null, month: opts.month || 0 };
    if (!R(st).guk) st.guk = null, st.gukFix = true; // 국진은 늘 열끗
    // 맞고 패 돌리기: 손 10장씩, 바닥 8장, 더미 22장(보너스패 2장 포함)
    // 3인: 손 7장씩, 바닥 6장, 더미 23장
    var hn = n === 3 ? 7 : 10, fn = n === 3 ? 6 : 8;
    for (var q = 0; q < n; q++) st.hands[q] = deck.slice(q * hn, q * hn + hn);
    st.floor = deck.slice(n * hn, n * hn + fn); st.deck = deck.slice(n * hn + fn);
    // 바닥에 깔린 보너스패는 선이 가져가고 더미에서 한 장 채움
    st.dealBonus = [];
    for (var bi = 0; bi < st.floor.length; bi++) {
      while (isBonus(st.floor[bi])) { st.caps[st.first].push(st.floor[bi]); st.dealBonus.push(st.floor[bi]); st.floor[bi] = st.deck.shift(); }
    }
    var fm = monthCount(st.floor), bad = false;
    for (var m in fm) if (fm[m] === 4) bad = true; // 바닥 같은 월 4장이면 다시 돌림
    if (bad) continue;
    for (m in fm) if (fm[m] === 3) st.piles[m] = -1; // 처음부터 3장 깔리면 남은 1장이 다 먹음
    // 총통(손에 같은 월 4장): 바로 승리 7점
    for (var p = 0; p < n; p++) {
      var hm = monthCount(st.hands[p]);
      for (m in hm) if (hm[m] === 4 && R(st).chong) {
        st.over = true;
        st.result = { winner: p, chongtong: +m, base: 7, go: 0, items: [['총통', 7]], mul: st.nagariMul > 1 ? [['나가리', st.nagariMul]] : [], points: 7 * st.nagariMul };
        return st;
      }
    }
    return st;
  }
  throw new Error('deal failed');
}
function monthHave(ids, m) { return ids.filter(function (id) { return id !== BOMB && CARDS[id] && !CARDS[id].bonus && CARDS[id].m === m; }).length; }
function monthCount(ids) { var r = {}; ids.forEach(function (id) { if (id !== BOMB && !CARDS[id].bonus) { var m = CARDS[id].m; r[m] = (r[m] || 0) + 1; } }); return r; }
function ofMonth(ids, m) { return ids.filter(function (id) { return id !== BOMB && !CARDS[id].bonus && CARDS[id].m === m; }); }
function remove(arr, id) { var i = arr.indexOf(id); if (i < 0) throw new Error('remove missing ' + id); arr.splice(i, 1); }

// 손패 정보: 낼 수 있는 패마다 바닥에서 먹을 수 있는지, 폭탄/흔들기 가능한지
function handInfo(st, p) {
  var h = st.hands[p], hm = monthCount(h);
  return h.map(function (id) {
    if (id === BOMB) return { id: id, bomb: false, dummy: true, match: 0 };
    if (CARDS[id].bonus) return { id: id, bonus: true, match: 0 };
    var m = CARDS[id].m, fl = ofMonth(st.floor, m).length;
    return { id: id, match: fl, bomb: hm[m] === 3 && fl === 1, shake: hm[m] === 3 && fl === 0 };
  });
}

// 피 뺏기: 1장짜리 피 먼저, 없으면 쌍피
function stealPi(st, from, to) {
  var c = st.caps[from], best = -1;
  for (var i = 0; i < c.length; i++) { var k = CARDS[c[i]]; if (k.k === 'p' && k.pi === 1) { best = i; break; } }
  if (best < 0) { var bp = 99; for (i = 0; i < c.length; i++) { k = CARDS[c[i]]; if (k.k === 'p' && k.pi < bp) { bp = k.pi; best = i; } } }
  if (best < 0) return null;
  var id = c.splice(best, 1)[0]; st.caps[to].push(id); return id;
}

// 한 차례 진행(제너레이터). yield {ev:{...}} 는 화면 연출용 사건, yield {choose:[id,id], why} 는 고르기(다음 next(id)로 답)
// 끝나면 {needGo:true}를 돌려주면 고/스톱을 물어야 한다(decideGo로 답)
function* turn(st, cardId, shakeOK) {
  if (st.over) throw new Error('game over');
  var p = st.turn, os = others(st, p), o = os[0], hand = st.hands[p];
  if (hand.indexOf(cardId) < 0) throw new Error('not in hand');
  var last = st.deck.length === 1; // 이 판 마지막 뒤집기(보너스패가 나오면 아래에서 다시 잼)
  var ru = R(st), taken = [], why = [], playedMonth = 0, floorMatchesH = 0, Hpend = null, Hmatch = null;
  var before = sc(st, p);
  // 피를 받는 일(까닭 w, n장). 마지막 차례에는 쪽, 따닥, 쓸, 뻑 먹기로 피를 못 받음. 화면 사건에는 받을 장수를 pi로 적어 줌
  var pi = function (w, n, always) { n = ru.steal && (always || !last) ? n || 1 : 0; for (var z = 0; z < n; z++) why.push(w); return n; };
  if (CARDS[cardId] && CARDS[cardId].bonus) {
    // 손의 보너스패: 바로 먹고 상대 피 1장, 더미에서 한 장 손으로. 차례는 계속
    remove(hand, cardId); st.caps[p].push(cardId);
    var drawn = st.deck.length ? st.deck.shift() : null;
    if (drawn != null) hand.push(drawn);
    yield { ev: { t: 'bonus', p: p, card: cardId, drawn: drawn, pi: 1 } };
    for (var oi = 0; oi < os.length; oi++) { var sb = stealPi(st, os[oi], p);
      if (sb != null) yield { ev: { t: 'steal', from: os[oi], to: p, card: sb, why: '보너스패' } }; }
    if (hand.length === 0) { st.turn = o; return { next: true }; }
    return { again: true };
  }
  st.turns++;
  if (cardId === BOMB) {
    remove(hand, BOMB);
    yield { ev: { t: 'dummy', p: p } };
  } else {
    var c = CARDS[cardId], m = c.m, fl = ofMonth(st.floor, m), hm = ofMonth(hand, m);
    playedMonth = m; floorMatchesH = fl.length;
    if (hm.length === 3 && fl.length === 1) {
      // 폭탄: 손의 3장을 한꺼번에 내고 바닥 1장까지 4장을 먹는다. 피 1장 뺏고 2배, 빈 패 2장
      hm.forEach(function (id) { remove(hand, id); });
      yield { ev: { t: 'bomb', p: p, cards: hm, target: fl[0], pi: pi('폭탄', 1, true) } };
      remove(st.floor, fl[0]); taken.push.apply(taken, hm); taken.push(fl[0]);
      delete st.piles[m];
      st.shakes[p]++;
      hand.push(BOMB, BOMB);
      playedMonth = -1; // 뒤집은 패와 짝 맞출 일 없음
    } else {
      if (hm.length === 3 && fl.length === 0 && shakeOK) {
        st.shakes[p]++;
        yield { ev: { t: 'shake', p: p, cards: hm } };
      }
      remove(hand, cardId);
      if (fl.length === 0) {
        st.floor.push(cardId); Hpend = null;
        yield { ev: { t: 'play', p: p, card: cardId, target: null } };
      } else if (fl.length === 3) {
        // 뻑(또는 처음 깔린 3장) 먹기
        yield { ev: { t: 'play', p: p, card: cardId, target: fl[0] } };
        var owner = st.piles[m];
        fl.forEach(function (id) { remove(st.floor, id); }); taken.push(cardId); taken.push.apply(taken, fl);
        delete st.piles[m];
        if (owner === p) yield { ev: { t: 'jappeok', p: p, pi: pi('자뻑', 2) } };
        else if (owner >= 0 && owner !== p) yield { ev: { t: 'eatppeok', p: p, pi: pi('뻑 먹기') } };
        playedMonth = -1;
      } else {
        var tgt = fl[0];
        if (fl.length === 2 && !sameKind(fl[0], fl[1])) { tgt = yield { choose: fl.slice(), why: 'hand' }; if (fl.indexOf(tgt) < 0) tgt = fl[0]; }
        st.floor.push(cardId); // 일단 바닥 위(짝 위)에 놓인다
        Hpend = cardId; Hmatch = tgt;
        yield { ev: { t: 'play', p: p, card: cardId, target: tgt } };
      }
    }
  }
  // 더미 뒤집기
  var d = st.deck.shift();
  yield { ev: { t: 'flip', p: p, card: d } };
  while (CARDS[d].bonus && st.deck.length) {
    // 뒤집은 보너스패: 가져가고 상대 피 1장, 한 장 더 뒤집기
    st.caps[p].push(d);
    yield { ev: { t: 'flipbonus', p: p, card: d, pi: pi('보너스패', 1, true), more: true } };
    last = st.deck.length === 1;
    d = st.deck.shift();
    yield { ev: { t: 'flip', p: p, card: d } };
  }
  if (CARDS[d].bonus) { st.caps[p].push(d); yield { ev: { t: 'flipbonus', p: p, card: d, pi: pi('보너스패', 1, true) } }; d = null; }
  var dm = d == null ? -2 : CARDS[d].m;
  if (dm === playedMonth) {
    if (floorMatchesH === 0) {
      // 쪽
      remove(st.floor, cardId); taken.push(cardId, d);
      yield { ev: { t: 'jjok', p: p, card: d, target: cardId, pi: pi('쪽') } };
    } else if (floorMatchesH === 1) {
      // 뻑: 3장이 바닥에 남는다(마지막 차례면 뒤집은 패만 남기고 2장 먹음)
      if (last) {
        remove(st.floor, Hpend); remove(st.floor, Hmatch); taken.push(Hpend, Hmatch); st.floor.push(d);
        yield { ev: { t: 'place', p: p, card: d, target: null } };
      } else {
        st.floor.push(d); st.piles[dm] = p; st.ppeok[p]++;
        yield { ev: { t: 'ppeok', p: p, card: d, target: Hpend, month: dm, count: st.ppeok[p], first: st.turns <= (st.n || 2) } };
      }
      Hpend = null;
    } else {
      // 따닥: 4장 모두
      var all = ofMonth(st.floor, dm);
      all.forEach(function (id) { remove(st.floor, id); }); taken.push(d); taken.push.apply(taken, all);
      Hpend = null;
      yield { ev: { t: 'ttadak', p: p, card: d, target: cardId, pi: pi('따닥') } };
    }
  } else {
    // 손패 짝 먼저 확정
    if (Hpend != null) { remove(st.floor, Hpend); remove(st.floor, Hmatch); taken.push(Hpend, Hmatch); Hpend = null; }
    var fd = ofMonth(st.floor, dm);
    if (d == null) { /* 마지막 뒤집기가 보너스패 */ }
    else if (fd.length === 0) { st.floor.push(d); yield { ev: { t: 'place', p: p, card: d, target: null } }; }
    else if (fd.length === 3) {
      var ow = st.piles[dm];
      fd.forEach(function (id) { remove(st.floor, id); }); taken.push(d); taken.push.apply(taken, fd);
      delete st.piles[dm];
      yield { ev: { t: 'place', p: p, card: d, target: fd[0] } };
      if (ow === p) yield { ev: { t: 'jappeok', p: p, pi: pi('자뻑', 2) } };
      else if (ow >= 0 && ow !== p) yield { ev: { t: 'eatppeok', p: p, pi: pi('뻑 먹기') } };
    } else {
      var t2 = fd[0];
      if (fd.length === 2 && !sameKind(fd[0], fd[1])) { t2 = yield { choose: fd.slice(), why: 'flip', card: d }; if (fd.indexOf(t2) < 0) t2 = fd[0]; }
      remove(st.floor, t2); taken.push(d, t2);
      yield { ev: { t: 'place', p: p, card: d, target: t2 } };
    }
  }
  // 먹은 패 가져오기
  if (taken.length) {
    taken.forEach(function (id) { st.caps[p].push(id); });
    yield { ev: { t: 'take', p: p, cards: taken.slice() } };
  }
  // 쓸
  if (taken.length && st.floor.length === 0 && !last) yield { ev: { t: 'sseul', p: p, pi: pi('싹쓸이') } };
  for (var i = 0; i < why.length; i++) for (var oj = 0; oj < os.length; oj++) {
    var sid = stealPi(st, os[oj], p);
    if (sid != null) yield { ev: { t: 'steal', from: os[oj], to: p, card: sid, why: why[i] } };
  }
  // 새로 생긴 족보 알림
  // 국진을 쌍피로 옮기면 점수가 더 높아질 때만 묻는다(싫다고 하면 차이가 더 벌어질 때 다시 물음)
  if (st.guk && st.guk[p] === false && st.caps[p].some(function (id) { return CARDS[id].guk; })) {
    var ga = score(st.caps[p], false), gb = score(st.caps[p], true);
    var gd = gb.total * (gb.mung ? 2 : 1) - ga.total * (ga.mung ? 2 : 1);
    if (gd > (st.gukNo[p] || 0)) {
      var yes = yield { choose: [true, false], why: 'guk', p: p, from: ga.total, to: gb.total };
      if (yes !== false) { st.guk[p] = true; yield { ev: { t: 'guk', p: p } }; } else st.gukNo[p] = gd;
    }
  }
  var after = sc(st, p);
  var names = [];
  if (after.godori && !before.godori) names.push('고도리');
  if (after.hong && !before.hong) names.push('홍단');
  if (after.cheong && !before.cheong) names.push('청단');
  if (after.cho && !before.cho) names.push('초단');
  if (after.gwang && after.gCount > before.gCount) names.push(after.items[0][0]);
  if (names.length) yield { ev: { t: 'combo', p: p, names: names } };
  // 상대 점수가 뺏겨서 줄었을 수도 있음(고 기준 점수는 그대로)
  // 3뻑: 바로 승리
  if (st.ppeok[p] >= 3 && ru.ppeok3) {
    st.over = true;
    st.result = { winner: p, threePpeok: true, base: 7, go: 0, items: [['3뻑', 7]], mul: st.nagariMul > 1 ? [['나가리', st.nagariMul]] : [], points: 7 * st.nagariMul };
    return { over: true };
  }
  // 손패가 다 떨어졌는데 더미에 보너스패만 남으면 마지막 사람이 가져감
  if (st.hands.every(function (h) { return h.length === 0; }) && st.deck.length && st.deck.every(isBonus)) {
    while (st.deck.length) { var lb = st.deck.shift(); st.caps[p].push(lb); yield { ev: { t: 'flipbonus', p: p, card: lb } }; }
    after = sc(st, p);
  }
  var noCards = st.deck.length === 0 && st.hands.every(function (h) { return h.length === 0; });
  var s = after.total;
  if (s >= goal(st) && (st.go[p] === 0 || s > st.goScore[p])) {
    // 더 칠 패가 없거나, 내 손패가 떨어졌거나, 다른 사람 손패가 모두 떨어졌으면 고를 묻지 않고 자동 스톱
    var othersEmpty = st.hands.every(function (h, q) { return q === p || h.length === 0; });
    if (st.deck.length === 0 || st.hands[p].length === 0 || othersEmpty) { endGame(st, p); return { over: true }; }
    return { needGo: true };
  }
  if (noCards) { nagari(st); return { over: true }; }
  st.turn = o;
  return { next: true };
}
function sameKind(a, b) { var x = CARDS[a], y = CARDS[b]; return x.k === y.k && x.pi === y.pi && x.tt === y.tt && x.bird === y.bird && x.guk === y.guk; }
function endGame(st, w) { st.over = true; st.result = settle(st, w); }
function nagari(st) { st.over = true; st.result = { nagari: true, points: 0 }; }
// 고(true)/스톱(false)
function decideGo(st, go) {
  var p = st.turn;
  if (!go) { endGame(st, p); return; }
  st.go[p]++; st.goScore[p] = sc(st, p).total;
  if (st.deck.length === 0) { endGame(st, p); return; }
  st.turn = (p + 1) % (st.n || 2);
}

// 끝까지 자동 진행(시험용, 컴퓨터용)
function runTurn(st, cardId, chooser) {
  var g = turn(st, cardId, true), r = g.next(), evs = [];
  while (!r.done) {
    if (r.value.choose) r = g.next(r.value.why === 'guk' ? true : chooser ? chooser(r.value) : r.value.choose[0]);
    else { evs.push(r.value.ev); r = g.next(); }
  }
  return { res: r.value, evs: evs };
}

// 컴퓨터: 먹는 패 값어치로 고른다
var VAL = function (id) { var c = CARDS[id]; if (c.k === 'g') return c.rain ? 5 : 8; if (c.bird) return 6; if (c.k === 'y') return c.guk ? 5 : 3; if (c.k === 't') return c.tt === 'bi' ? 2 : 4; return c.pi === 2 ? 4 : 2; };
function aiPick(st, level) {
  var p = st.turn, info = handInfo(st, p), best = null, bv = -1e9;
  info.forEach(function (h) {
    var v;
    if (h.bonus) v = 50;
    else if (h.dummy) v = 0.5;
    else if (h.bomb) v = 30;
    else {
      var c = CARDS[h.id], fl = ofMonth(st.floor, c.m);
      if (fl.length === 3) v = 20 + fl.reduce(function (s, x) { return s + VAL(x); }, 0);
      else if (fl.length) v = VAL(h.id) + Math.max.apply(null, fl.map(VAL)) + 3;
      else {
        // 버리는 패: 값이 낮을수록, 상대가 쉽게 못 먹을수록 좋다
        var seen = ofMonth([].concat.apply([], st.caps), c.m).length + ofMonth(st.hands[p], c.m).length;
        v = -VAL(h.id) + (seen >= 3 ? 2 : 0) - (h.shake ? 3 : 0);
      }
    }
    v += (level ? 0 : (Math.random() * 2));
    if (v > bv) { bv = v; best = h.id; }
  });
  return best;
}
function aiChoose(opts) { var b = opts[0]; opts.forEach(function (id) { if (VAL(id) > VAL(b)) b = id; }); return b; }
function aiGo(st) {
  var p = st.turn, os = Math.max.apply(null, others(st, p).map(function (q) { return sc(st, q).total; }));
  if (st.hands[p].length <= 2) return false;
  if (os >= (st.n === 3 ? 2 : 4)) return false;
  if (st.go[p] >= 2) return st.deck.length >= 10 && os <= 1;
  return st.deck.length >= 6;
}

// 같이 하기: 내 자리(k)가 0번이 되도록 판을 돌려 놓는다(처음 돌린 직후에만 부름)
function rotate(st, k) {
  var n = st.n || 2; if (!k) return st;
  var R = function (a) { return a.slice(k).concat(a.slice(0, k)); }, L = function (g) { return (g - k + n) % n; };
  ['hands', 'caps', 'go', 'goScore', 'shakes', 'ppeok', 'guk', 'gukNo'].forEach(function (f) { if (st[f]) st[f] = R(st[f]); });
  st.first = L(st.first); st.turn = L(st.turn);
  for (var m in st.piles) if (st.piles[m] >= 0) st.piles[m] = L(st.piles[m]);
  if (st.result && st.result.winner != null) st.result.winner = L(st.result.winner);
  return st;
}
var api = { RULE: RULE, rule: R, sc: sc, rotate: rotate, goal: goal, others: others, isBonus: isBonus, CARDS: CARDS, MK: MK, BOMB: BOMB, rng: rng, score: score, settle: settle, withGo: withGo, newGame: newGame, handInfo: handInfo,
  turn: turn, decideGo: decideGo, runTurn: runTurn, aiPick: aiPick, aiChoose: aiChoose, aiGo: aiGo, ofMonth: ofMonth, monthCount: monthCount, monthHave: monthHave, loserCounts: loserCounts, isPibak: isPibak };
if (typeof module !== 'undefined') module.exports = api; else root.GS = api;
})(this);
