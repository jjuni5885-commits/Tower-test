// 도리짓고땡(2인) 규칙 엔진. 화면과 따로, node로 시험(test/dori-test.js)
// 20장(1~10월 2장씩, 섯다와 같은 패). 다섯 장 중 세 장 합이 10 또는 20이면 "짓기" 성공,
// 남은 두 장으로 승부: 같은 달이면 땡(장땡 > 9땡 > .. > 1땡), 아니면 두 장 합의 끝자리(9끗 갑오 .. 0 망통)
// 세 장을 못 지으면 "못 지음"(가장 낮음). 같은 끗이면 비김(건 돈 돌려받음). 땡으로 이기면 2배, 장땡은 3배
(function (root) {
'use strict';
var DECK = [0, 1, 4, 6, 8, 9, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38];
function month(id) { return Math.floor(id / 4) + 1; }
// 두 장 족보
function pair(a, b) {
  var ma = month(a), mb = month(b);
  if (ma === mb) return ma === 10 ? { rank: 110, name: '장땡', mul: 3 } : { rank: 100 + ma, name: ma + '땡', mul: 2 };
  var k = (ma + mb) % 10;
  return { rank: k, name: k === 0 ? '망통' : k === 9 ? '갑오(9끗)' : k + '끗', mul: 1 };
}
// 다섯 장에서 가장 좋은 짓기: {ok, three:[..], two:[..], rank, name, mul}
function best(hand) {
  var res = null;
  for (var i = 0; i < 5; i++) for (var j = i + 1; j < 5; j++) for (var k = j + 1; k < 5; k++) {
    var s = month(hand[i]) + month(hand[j]) + month(hand[k]);
    if (s % 10) continue;
    var rest = hand.filter(function (x, n) { return n !== i && n !== j && n !== k; });
    var p = pair(rest[0], rest[1]);
    if (!res || p.rank > res.rank) res = { ok: true, three: [hand[i], hand[j], hand[k]], two: rest, rank: p.rank, name: p.name, mul: p.mul, sum: s };
  }
  return res || { ok: false, three: [], two: [], rank: -1, name: '못 지음', mul: 1 };
}
// 사람이 고른 세 장으로 평가(세 장 합이 10의 배수가 아니면 못 지음)
function judge(hand, three) {
  if (three.length !== 3) return null;
  var s = three.reduce(function (a, id) { return a + month(id); }, 0);
  if (s % 10) return { ok: false, three: three, two: [], rank: -1, name: '못 지음', mul: 1, sum: s };
  var rest = hand.filter(function (x) { return three.indexOf(x) < 0; });
  var p = pair(rest[0], rest[1]);
  return { ok: true, three: three, two: rest, rank: p.rank, name: p.name, mul: p.mul, sum: s };
}
// 승부: 0 나 이김, 1 상대 이김, -1 비김. 배수는 이긴 쪽 족보 기준
function versus(a, b) {
  if (a.rank === b.rank) return { winner: -1, mul: 0 };
  return a.rank > b.rank ? { winner: 0, mul: a.mul } : { winner: 1, mul: b.mul };
}
function dealN(n, rnd) { rnd = rnd || Math.random; var d = DECK.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = d[i]; d[i] = d[j]; d[j] = t; } var h = []; for (var k = 0; k < n; k++) h.push(d.slice(k * 5, k * 5 + 5)); return h; }
function deal(rnd) {
  rnd = rnd || Math.random; var d = DECK.slice();
  for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = d[i]; d[i] = d[j]; d[j] = t; }
  return [d.slice(0, 5), d.slice(5, 10)];
}
var api = { DECK: DECK, month: month, pair: pair, best: best, judge: judge, versus: versus, deal: deal, dealN: dealN };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DR = api;
})(this);
