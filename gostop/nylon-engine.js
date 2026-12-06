// 나이롱뽕(2인) 규칙 엔진. 화면과 따로, node로 시험(test/nylon-test.js)
// 기준: 흔한 동네 규칙(다음 카페 정리, BGA Nylon-ppong 안내)을 2인용으로 맞춤
// - 48장(보너스패 없음), 모두 5장씩. 선부터 더미에서 한 장 받고 한 장 버림
// - 차례: 더미에서 한 장 받고(6장) 한 장 버림. 6장일 때 "여섯 장 완성"이면 바로 끝낼 수 있음
//   또이또이(세 쌍, 또는 세 장 둘) 0점, 포카+한 쌍 -50, 6달 연속 -(합), 합 10 이하 -100, 합 66(고르면 60) 이상 -100
// - 뽕: 상대가 버린 패와 같은 달 두 장이 있으면 순서 없이 뽕. 세 장을 내려놓고 한 장 더 버려 손에 두 장
//   두 장이 같은 달일 때 상대가 그 달을 버리면 뽕으로 다 털고 끝(버린 사람 바가지 +30)
// - 스톱: 뽕을 한 뒤 손 두 장 합이 10 이하면 내 차례 처음에 스톱. 상대 합이 같거나 작으면 스톱바가지 +30
// - 더미가 떨어지면 버린 패(맨 위 한 장 빼고)를 섞어 한 바퀴 더(모두 두 바퀴). 두 번째도 떨어지면 끝. 손에 남은 패의 달 숫자 합이 점수(낮을수록 이김), 점 차이만큼 돈이 오감
(function (root) {
'use strict';
function month(id) { return Math.floor(id / 4) + 1; }
function sum(h) { return h.reduce(function (a, id) { return a + month(id); }, 0); }
function counts(h) { var c = {}; h.forEach(function (id) { var m = month(id); c[m] = (c[m] || 0) + 1; }); return c; }
// 여섯 장 완성: {name, val} 또는 null
function combo(h, big) {
  big = big || 66;
  if (h.length !== 6) return null;
  var s = sum(h), c = counts(h), v = Object.keys(c).map(function (k) { return c[k]; }).sort();
  if (s <= 10) return { name: '열 부족', val: -100 };
  if (s >= big) return { name: big + ' 넘김', val: -100 };
  if (v.join() === '2,4') return { name: '포카', val: -50 };
  var ms = Object.keys(c).map(Number).sort(function (a, b) { return a - b; });
  if (ms.length === 6 && ms[5] - ms[0] === 5) return { name: '여섯 연속', val: -s };
  if (v.join() === '2,2,2' || v.join() === '3,3') return { name: '또이또이', val: 0 };
  return null;
}
// 이 패를 버리면 뽕 할 수 있나(손에 같은 달 두 장)
function canPpong(h, id) { var m = month(id); return h.filter(function (x) { return month(x) === m; }).length >= 2; }
// 컴퓨터가 버릴 패: 짝 있는 패는 아끼고, 큰 숫자부터. 뽕 뒤(손 3장)는 남는 두 장 합이 가장 작게(짝이면 그대로)
function aiDiscard(h) {
  var c = counts(h), best = null, bv = -1e9;
  h.forEach(function (id) {
    var m = month(id), rest = h.filter(function (x) { return x !== id; });
    var v;
    if (h.length <= 3) { var rc = counts(rest); var pair = Object.keys(rc).length === 1; v = -sum(rest) + (pair ? 6 : 0); }
    else v = m - (c[m] >= 2 ? 40 : 0) + (near(h, m) ? -2 : 0);
    if (v > bv) { bv = v; best = id; }
  });
  return best;
}
function near(h, m) { return h.some(function (x) { var d = Math.abs(month(x) - m); return d === 1; }); }
// 컴퓨터 스톱: 합이 작을수록 잘 함
function aiStop(h, rnd) { var s = sum(h); return s <= 4 || (s <= 7 && (rnd || Math.random)() < 0.5) || (s <= 10 && (rnd || Math.random)() < 0.15); }
function deal(first, rnd, n) {
  rnd = rnd || Math.random; n = n || 2; var d = []; for (var i = 0; i < 48; i++) d.push(i);
  for (var k = d.length - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)); var t = d[k]; d[k] = d[j]; d[j] = t; }
  var hands = []; for (var q = 0; q < n; q++) hands.push([]);
  for (var c = 0; c < 5; c++) for (q = 0; q < n; q++) hands[q].push(d.pop());
  return { hands: hands, deck: d };
}

// 한 판 진행(제너레이터). yield {ev:...}는 연출, yield {ask:..., p}는 고르기(답을 next로 넘김)
// ask: 'stop'(true/false), 'combo'(true/false), 'discard'(패 번호), 'ppong'(true/false)
// 끝나면 return {end, score:[a,b], why:[..], combo:[..]}
function* round(st) {
  var H = st.hands, N = H.length, D = st.deck, ppd = [], melds = [], p = st.first, top = null, pile = [], laps = 1, rnd = st.rnd || Math.random;
  for (var q = 0; q < N; q++) { ppd.push(false); melds.push([]); }
  st.melds = melds; st.ppd = ppd;
  function fin(kind, extra) {
    var sc = H.map(sum), why = H.map(function () { return ''; }), cb = H.map(function () { return null; });
    if (extra) extra(sc, why, cb);
    return { end: kind, score: sc, why: why, combo: cb };
  }
  var needDraw = true; // 모두 5장: 선도 한 장 받고 시작
  while (true) {
    if (needDraw) {
      if (ppd[p] && H[p].length === 2 && sum(H[p]) <= 10) {
        var stop = yield { ask: 'stop', p: p };
        if (stop) {
          return fin('stop', function (sc, why) {
            why[p] = '스톱';
            var bad = false; for (var o = 0; o < N; o++) if (o !== p && sc[o] <= sc[p]) bad = true;
            if (bad) { sc[p] += 30; why[p] = '스톱 바가지 +30'; }
          });
        }
      }
      if (!D.length && laps < (st.laps || 2) && pile.length > 1) {
        var keep = pile.pop(); D = pile; pile = [keep]; laps++;
        for (var z = D.length - 1; z > 0; z--) { var y = Math.floor(rnd() * (z + 1)); var tz = D[z]; D[z] = D[y]; D[y] = tz; }
        st.deck = D; yield { ev: 'reshuffle', n: D.length, lap: laps };
      }
      if (!D.length) return fin('deck');
      var c = D.pop(); H[p].push(c);
      yield { ev: 'draw', p: p, id: c };
      var cb = combo(H[p], st.big);
      if (cb) {
        var ok = yield { ask: 'combo', p: p, combo: cb };
        if (ok) return fin('combo', function (sc, why, cbs) { sc[p] = cb.val; why[p] = cb.name; cbs[p] = cb; });
      }
    }
    needDraw = true;
    var who = p;
    while (true) {
      var d = yield { ask: 'discard', p: who };
      if (H[who].indexOf(d) < 0) d = H[who][0];
      H[who].splice(H[who].indexOf(d), 1); top = d; st.top = d; pile.push(d);
      yield { ev: 'discard', p: who, id: d };
      // 뽕: 버린 사람 다음 차례부터 먼저
      var taker = -1;
      for (var k = 1; k < N; k++) {
        var other = (who + k) % N;
        if (!canPpong(H[other], d)) continue;
        var go = yield { ask: 'ppong', p: other, id: d };
        if (go) { taker = other; break; }
      }
      if (taker < 0) break;
      var m = month(d), pair = H[taker].filter(function (x) { return month(x) === m; }).slice(0, 2);
      H[taker] = H[taker].filter(function (x) { return pair.indexOf(x) < 0; }); st.hands = H;
      melds[taker].push([pair[0], pair[1], d]); ppd[taker] = true; st.top = null; pile.pop();
      yield { ev: 'ppong', p: taker, id: d, pair: pair, from: who };
      if (!H[taker].length) {
        var disc = who, tk = taker;
        return fin('out', function (sc, why) { sc[tk] = 0; why[tk] = '다 털었어요'; sc[disc] += 30; why[disc] = '뽕 바가지 +30'; });
      }
      who = taker; // 뽕 한 사람이 한 장 더 버림
    }
    p = (who + 1) % N; // 마지막에 버린 사람 다음
  }
}
function aiAnswer(q, st) {
  var h = st.hands[q.p];
  if (q.ask === 'stop') return aiStop(h);
  if (q.ask === 'combo') return true;
  if (q.ask === 'ppong') return true;
  return aiDiscard(h);
}
var api = { month: month, sum: sum, combo: combo, canPpong: canPpong, aiDiscard: aiDiscard, aiStop: aiStop, aiAnswer: aiAnswer, deal: deal, round: round };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NY = api;
})(this);
