// 섯다(2인) 족보 엔진. 화면과 따로, node로 시험(test/sutda-test.js)
// 기준: 나무위키 "섰다" 서울/온라인 대중 족보. 38광땡 > 13·18광땡 > 장땡 > 9땡..1땡 > 알리 > 독사 > 구삥 > 장삥 > 장사 > 세륙 > 갑오..망통
// 특수: 암행어사(4·7 열끗)는 13·18광땡만 잡음(없으면 1끗), 땡잡이(3광·7열끗)는 1~9땡만 잡음(없으면 망통)
//       구사(4·9)는 상대가 알리 이하면 재경기(아니면 3끗), 멍텅구리구사(4·9 열끗)는 상대가 9땡 이하면 재경기
(function (root) {
'use strict';
// 20장: 1~10월 2장씩. 화투 그림 번호(cards/N.webp)와 표시
var DECK = [
  { id: 0, m: 1, gw: 1 }, { id: 1, m: 1 },
  { id: 4, m: 2 }, { id: 6, m: 2 },
  { id: 8, m: 3, gw: 1 }, { id: 9, m: 3 },
  { id: 12, m: 4, yl: 1 }, { id: 14, m: 4 },
  { id: 16, m: 5 }, { id: 18, m: 5 },
  { id: 20, m: 6 }, { id: 22, m: 6 },
  { id: 24, m: 7, yl: 1 }, { id: 26, m: 7 },
  { id: 28, m: 8, gw: 1 }, { id: 30, m: 8 },
  { id: 32, m: 9, yl: 1 }, { id: 34, m: 9 },
  { id: 36, m: 10 }, { id: 38, m: 10 }
];
var BY = {}; DECK.forEach(function (c) { BY[c.id] = c; });
function has(a, b, ma, mb) { return (a.m === ma && b.m === mb) || (a.m === mb && b.m === ma); }
// 기본 족보(상대 보기 전): {rank, name, kind}
function base(ids) {
  var a = BY[ids[0]], b = BY[ids[1]];
  if (a.gw && b.gw) {
    if (has(a, b, 3, 8)) return { rank: 1000, name: '삼팔광땡', kind: 'gwang' };
    return { rank: 900, name: (has(a, b, 1, 8) ? '일팔광땡' : '일삼광땡'), kind: 'gwang' };
  }
  if (a.m === b.m) return a.m === 10 ? { rank: 810, name: '장땡', kind: 'ttaeng' } : { rank: 800 + a.m, name: a.m + '땡', kind: 'ttaeng' };
  var sp = null;
  if (a.yl && b.yl && has(a, b, 4, 7)) sp = 'amhaeng';
  else if (has(a, b, 3, 7) && ((a.m === 3 && a.gw && b.yl) || (b.m === 3 && b.gw && a.yl))) sp = 'ttaengjabi';
  else if (has(a, b, 4, 9)) sp = (a.yl && b.yl) ? 'mungsagu' : 'sagu';
  var mid = [[1, 2, 706, '알리'], [1, 4, 705, '독사'], [1, 9, 704, '구삥'], [1, 10, 703, '장삥'], [4, 10, 702, '장사'], [4, 6, 701, '세륙']];
  for (var i = 0; i < mid.length; i++) if (has(a, b, mid[i][0], mid[i][1])) return { rank: mid[i][2], name: mid[i][3], kind: 'mid' };
  var k = (a.m + b.m) % 10;
  var nm = k === 9 ? '갑오' : k === 0 ? '망통' : k + '끗';
  var r = { rank: k, name: nm, kind: 'kkeut' };
  if (sp === 'amhaeng') { r.special = sp; r.name = '암행어사'; }
  if (sp === 'ttaengjabi') { r.special = sp; r.name = '땡잡이'; }
  if (sp === 'sagu') { r.special = sp; r.name = '구사'; }
  if (sp === 'mungsagu') { r.special = sp; r.name = '멍텅구리 구사'; }
  return r;
}
// 두 사람 패 비교: 결과 {winner: 0|1|-1(재경기), names:[..], why}
function showdown(h0, h1) {
  var b = [base(h0), base(h1)];
  var r = [b[0].rank, b[1].rank], names = [b[0].name, b[1].name], note = '';
  // 잡이 패
  for (var p = 0; p < 2; p++) {
    var o = 1 - p;
    if (b[p].special === 'amhaeng') {
      if (b[o].rank === 900) { r[p] = 950; note = '암행어사가 광땡을 잡았어요'; }
      else { r[p] = 1; names[p] = '암행어사(1끗)'; }
    }
    if (b[p].special === 'ttaengjabi') {
      if (b[o].kind === 'ttaeng' && b[o].rank < 810) { r[p] = 809.5; note = '땡잡이가 땡을 잡았어요'; }
      else { r[p] = 0; names[p] = '땡잡이(망통)'; }
    }
  }
  // 구사 재경기
  for (p = 0; p < 2; p++) {
    o = 1 - p;
    if (b[p].special === 'sagu') {
      if (r[o] <= 706) return { winner: -1, names: names, why: '구사! 다시 해요', base: b };
      names[p] = '구사(3끗)'; r[p] = 3;
    }
    if (b[p].special === 'mungsagu') {
      if (r[o] <= 809) return { winner: -1, names: names, why: '멍텅구리 구사! 다시 해요', base: b };
      names[p] = '멍텅구리 구사(3끗)'; r[p] = 3;
    }
  }
  if (r[0] === r[1]) return { winner: -1, names: names, why: '비겼어요! 다시 해요', base: b };
  return { winner: r[0] > r[1] ? 0 : 1, names: names, why: note, base: b, ranks: r };
}
function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function deal(rnd) { var d = shuffle(DECK.map(function (c) { return c.id; }), rnd || Math.random); return [[d[0], d[2]], [d[1], d[3]]]; }
// 컴퓨터용 패 힘(0~1): 무작위 상대 패에 이길 확률을 미리 계산해 둔다
var STR = {};
(function () {
  var ids = DECK.map(function (c) { return c.id; });
  for (var i = 0; i < 20; i++) for (var j = i + 1; j < 20; j++) {
    var h = [ids[i], ids[j]], w = 0, n = 0;
    for (var x = 0; x < 20; x++) for (var y = x + 1; y < 20; y++) {
      if (x === i || x === j || y === i || y === j) continue;
      var s = showdown(h, [ids[x], ids[y]]); n++;
      if (s.winner === 0) w += 1; else if (s.winner === -1) w += 0.5;
    }
    STR[key(h)] = w / n;
  }
})();
function key(h) { return Math.min(h[0], h[1]) + '_' + Math.max(h[0], h[1]); }
function strength(h) { return STR[key(h)]; }
// 한 장만 보고 힘(첫 장 베팅용)
function strength1(id) {
  var s = 0, n = 0; DECK.forEach(function (c) { if (c.id !== id) { s += strength([id, c.id]); n++; } }); return s / n;
}

// 여러 사람 패 비교(살아 있는 사람만). 결과 {winner: 번호|-1(재경기), names:{번호:이름}, why, base, ranks, tied}
function showdownN(hands, alive) {
  var b = {}, r = {}, names = {}, note = '';
  alive.forEach(function (p) { b[p] = base(hands[p]); r[p] = b[p].rank; names[p] = b[p].name; });
  function others(p) { return alive.filter(function (q) { return q !== p; }); }
  alive.forEach(function (p) {
    var os = others(p);
    if (b[p].special === 'amhaeng') {
      if (os.some(function (q) { return b[q].rank === 900; })) { r[p] = 950; note = '암행어사가 광땡을 잡았어요'; }
      else { r[p] = 1; names[p] = '암행어사(1끗)'; }
    }
    if (b[p].special === 'ttaengjabi') {
      if (os.some(function (q) { return b[q].kind === 'ttaeng' && b[q].rank < 810; })) { r[p] = 809.5; note = '땡잡이가 땡을 잡았어요'; }
      else { r[p] = 0; names[p] = '땡잡이(망통)'; }
    }
  });
  for (var i = 0; i < alive.length; i++) {
    var p = alive[i], mo = Math.max.apply(null, others(p).map(function (q) { return r[q]; }));
    if (b[p].special === 'sagu') {
      if (mo <= 706) return { winner: -1, names: names, why: '구사! 다시 해요', base: b, ranks: r };
      names[p] = '구사(3끗)'; r[p] = 3;
    }
    if (b[p].special === 'mungsagu') {
      if (mo <= 809) return { winner: -1, names: names, why: '멍텅구리 구사! 다시 해요', base: b, ranks: r };
      names[p] = '멍텅구리 구사(3끗)'; r[p] = 3;
    }
  }
  var top = Math.max.apply(null, alive.map(function (q) { return r[q]; }));
  var tied = alive.filter(function (q) { return r[q] === top; });
  if (tied.length > 1) return { winner: -1, names: names, why: '비겼어요! 다시 해요', base: b, ranks: r, tied: tied };
  return { winner: tied[0], names: names, why: note, base: b, ranks: r };
}
function dealN(n, rnd) { var d = shuffle(DECK.map(function (c) { return c.id; }), rnd || Math.random), h = []; for (var i = 0; i < n; i++) h.push([d[i], d[i + n]]); return h; }
var api = { DECK: DECK, BY: BY, base: base, showdown: showdown, showdownN: showdownN, deal: deal, dealN: dealN, strength: strength, strength1: strength1 };
if (typeof module !== 'undefined') module.exports = api; else root.SD = api;
})(this);
