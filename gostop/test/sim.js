// 자동 대국 검증: node test/sim.js [판 수]
const GS = require('../engine.js');
const C = GS.CARDS;
let fails = 0;
function eq(a, b, msg) { if (a !== b) { fails++; console.log('FAIL', msg, 'got', a, 'want', b); } }
const id = (m, k, extra) => C.find(c => c.m === m && c.k === k && (!extra || extra(c))).id;
// ---- 점수 단위 시험 ----
const G = m => id(m, 'g'), Y = m => id(m, 'y'), T = m => id(m, 't');
const P = (m, n) => C.filter(c => c.m === m && c.k === 'p')[n || 0].id;
eq(GS.score([G(1), G(3), G(8)]).total, 3, '삼광');
eq(GS.score([G(1), G(3), G(12)]).total, 2, '비삼광');
eq(GS.score([G(1), G(3), G(8), G(12)]).total, 4, '사광');
eq(GS.score([G(1), G(3), G(8), G(11), G(12)]).total, 15, '오광');
eq(GS.score([Y(2), Y(4), Y(8)]).total, 5, '고도리');
eq(GS.score([Y(2), Y(4), Y(8), Y(5), Y(6)]).total, 6, '고도리+열끗5');
eq(GS.score([T(1), T(2), T(3)]).total, 3, '홍단');
eq(GS.score([T(6), T(9), T(10)]).total, 3, '청단');
eq(GS.score([T(4), T(5), T(7)]).total, 3, '초단');
eq(GS.score([T(4), T(5), T(12)]).total, 0, '비띠는 초단 아님');
eq(GS.score([T(1), T(2), T(3), T(4), T(12)]).total, 4, '홍단+띠5');
const tenPi = [P(1), P(1, 1), P(2), P(2, 1), P(3), P(3, 1), P(4), P(4, 1), P(5), P(5, 1)];
eq(GS.score(tenPi).total, 1, '피10');
eq(GS.score(tenPi.slice(0, 9)).total, 0, '피9');
eq(GS.score(tenPi.slice(0, 8).concat([id(12, 'p')])).total, 1, '쌍피(비)');
eq(GS.score(tenPi.slice(0, 8).concat([P(11, 2)])).piCount, 10, '쌍피(오동)');
eq(GS.score(tenPi.slice(0, 8).concat([Y(9)])).total, 1, '국진 쌍피로');
eq(GS.score([Y(2), Y(4), Y(5), Y(6), Y(9)]).total, 1, '국진 열끗으로(열끗5)');
eq(GS.score([Y(2), Y(4), Y(5), Y(6), Y(7), Y(10), Y(9)]).mung, true, '멍따 7장');
eq(GS.score(tenPi.slice(0, 7).concat([48])).piCount, 9, '보너스 쌍피');
eq(GS.score(tenPi.slice(0, 6).concat([48, 49])).total, 1, '보너스 쌍피 2장');
eq(GS.withGo(7, 1), 8, '1고'); eq(GS.withGo(7, 2), 9, '2고'); eq(GS.withGo(7, 3), 20, '3고'); eq(GS.withGo(7, 4), 44, '4고');
// 정산: 피박/광박/고박
(function () {
  const st = { caps: [[G(1), G(3), G(8)].concat(tenPi, [P(6), P(6, 1)]), [P(7), Y(10)]], go: [0, 1], shakes: [1, 0], nagariMul: 2 };
  const r = GS.settle(st, 0);
  // 3광 3 + 피12장 3 = 6점, 흔들기 x2, 피박 x2 (1장), 광박 x2, 고박 x2, 나가리 x2 = 6*32
  eq(r.base, 6, '정산 기본'); eq(r.points, 6 * 32, '정산 배수');
  const st2 = { caps: [tenPi.concat([P(6), P(6, 1)]), [Y(10)]], go: [0, 0], shakes: [0, 0], nagariMul: 1 };
  eq(GS.settle(st2, 0).points, 3, '피 0장이면 피박 아님');
  const st3 = { caps: [tenPi.concat([P(6), P(6, 1)]), [P(7), P(7, 1), P(8), P(8, 1), P(9), P(9, 1), P(10), P(10, 1)]], go: [0, 0], shakes: [0, 0], nagariMul: 1 };
  eq(GS.settle(st3, 0).points, 3, '피 8장이면 피박 아님');
  st3.caps[1].pop(); eq(GS.settle(st3, 0).points, 6, '피 7장이면 피박');
  // 셋이서는 피 5장 이하가 피박(6장이면 아님). 규칙 설정으로 7장으로 바꾸면 7장
  const mk3 = k => ({ n: 3, caps: [tenPi.concat([P(6), P(6, 1)]), tenPi.slice(0, 0).concat([P(7), P(7, 1), P(8), P(8, 1), P(9), P(9, 1), P(10)].slice(0, k)), [P(12, 0), G(11)]], go: [0, 0, 0], shakes: [0, 0, 0], nagariMul: 1 });
  eq(GS.settle(mk3(6), 0).pay[1], 3, '3명: 피 6장이면 피박 아님'); eq(GS.settle(mk3(5), 0).pay[1], 6, '3명: 피 5장이면 피박');
  const s7 = mk3(7); s7.rule = { pibak3: 7 }; eq(GS.settle(s7, 0).pay[1], 6, '3명: 규칙을 7장으로 바꾸면 7장도 피박');
  const s0 = mk3(5); s0.rule = { pibak3: 0 }; eq(GS.settle(s0, 0).pay[1], 3, '3명: 피박 없음');
  // 국진과 피박: 피가 한 장도 없으면 국진을 갖고 있어도 피박 아님(국진은 열끗으로 두면 되니까). 국진을 쌍피로 치면 벗어나는 경우도 피박 아님
  const pb2 = (loser, fix) => GS.settle({ caps: [tenPi.concat([P(6), P(6, 1)]), loser], go: [0, 0], shakes: [0, 0], nagariMul: 1, gukFix: !!fix }, 0).points;
  const p6 = [P(7), P(7, 1), P(8), P(8, 1), P(9), P(9, 1)];
  eq(pb2([Y(9), T(1), G(11)]), 3, '피 0장 + 국진이면 피박 아님');
  eq(pb2([Y(9)].concat(p6)), 3, '피 6장 + 국진(쌍피로 치면 8장)이면 피박 아님');
  eq(pb2([Y(9)].concat(p6.slice(0, 5))), 6, '피 5장 + 국진(쌍피로 쳐도 7장)이면 피박');
  eq(pb2([Y(9)].concat(p6), true), 6, '국진을 열끗으로 묶은 규칙이면 피 6장은 피박');
  // 셋이서는 진 사람마다 따로: 피 0장인 사람에게는 피박이 안 붙음
  const r3 = GS.settle(mk3(5), 0), names = l => r3.per[l].mul.map(m => m[0]).join();
  eq(names(1).includes('피박'), true, '3명: 피 5장인 사람만 피박'); eq(GS.settle({ n: 3, caps: [tenPi.concat([P(6), P(6, 1)]), [P(7)], [Y(9), G(11)]], go: [0, 0, 0], shakes: [0, 0, 0], nagariMul: 1 }, 0).per[2].mul.length, 0, '3명: 피 0장 + 국진이면 피박 아님');
})();
// ---- 자동 대국 ----
const N = +process.argv[2] || 20000;
const stat = { games: 0, nagari: 0, chong: 0, ppeok3: 0, ev: {}, go: 0, maxPts: 0, wins: [0, 0, 0], choose: 0, n3: 0, pay3max: 0, goBak3: 0 };
const rnd = GS.rng(12345);
const piN = c => c.filter(x => C[x].k === 'p').length;
for (let g = 0; g < N; g++) {
  const n = g % 2 ? 3 : 2; if (n === 3) stat.n3++;
  // 규칙 설정을 판마다 섞어서도 돌림(RULES=1)
  const rule = process.env.RULES ? { goal2: [5, 7][g % 2], goal3: [3, 5][g % 2], bonus: g % 3 ? 1 : 0, pibak: [0, 5, 7][g % 3], pibak3: [5, 7, 0][g % 3], gwangbak: g % 2, mung: (g >> 1) % 2, gobak: (g >> 2) % 2, shake: (g >> 1) % 2, steal: g % 4 ? 1 : 0, ppeok3: g % 5 ? 1 : 0, chong: g % 6 ? 1 : 0, guk: g % 7 ? 1 : 0 } : null;
  const st = GS.newGame({ rnd, first: g % n, n, rule, month: g % 13 });
  stat.games++;
  if (st.over) { stat.chong++; continue; }
  let guard = 0;
  while (!st.over) {
    if (++guard > 80) { fails++; console.log('FAIL 무한'); break; }
    const p = st.turn;
    const hand = st.hands[p];
    const pick = (g % 3 === 0) ? hand[Math.floor(rnd() * hand.length)] : GS.aiPick(st, 1);
    const piWas = st.caps.map(piN), { res, evs } = GS.runTurn(st, pick, o => { stat.choose++; return o.choose[Math.floor(rnd() * o.choose.length)]; });
    evs.forEach(e => stat.ev[e.t] = (stat.ev[e.t] || 0) + 1);
    // 피는 까닭(쪽, 보너스패 등)이 있을 때만, 알린 만큼만 움직임. 초단 같은 족보만으로는 상대 피가 줄지 않음
    const stl = evs.filter(e => e.t === 'steal'), due = evs.reduce((s, e) => s + (e.pi || 0), 0);
    if (stl.some(e => !e.why) || stl.length > due * (n - 1) || st.caps.some((c, q) => q !== p && piWas[q] - piN(c) !== stl.filter(e => e.from === q).length)) { fails++; console.log('FAIL 까닭 없이 피가 움직임', evs.map(e => e.t).join()); }
    const cb = evs.find(e => e.t === 'combo'); if (cb) { stat.combo = (stat.combo || 0) + 1; if (stl.length) stat.comboWithSteal = (stat.comboWithSteal || 0) + 1; else if (due === 0) stat.comboAlone = (stat.comboAlone || 0) + 1; }
    // 불변식: 카드 48장 보존, 중복 없음
    const all = [].concat(st.deck, st.floor, ...st.caps, ...st.hands.map(h => h.filter(x => x !== 'X')));
    const NC = st.deck.concat([]).length >= 0 && GS.rule(st).bonus ? 50 : 48;
    if (all.length !== NC || new Set(all).size !== NC) { fails++; console.log('FAIL 카드 수', all.length, new Set(all).size); break; }
    const bIn = a => a.filter(x => x !== 'X' && C[x].bonus).length;
    if (st.hands.reduce((a, h) => a + h.length + bIn(h), 0) + bIn(st.deck) !== st.deck.length && !st.over) {
      // 남은 더미 = 손패 수(빈 패, 보너스 포함) + 더미 속 보너스 수
      fails++; console.log('FAIL 손/더미', st.hands.map(h => h.length), st.deck.length); break;
    }
    // 바닥 같은 월 3장은 뻑 더미여야 하고 4장은 없어야
    const fm = GS.monthCount(st.floor);
    for (const m in fm) { if (fm[m] >= 4) { fails++; console.log('FAIL 바닥 4장'); } if (fm[m] === 3 && !(m in st.piles)) { fails++; console.log('FAIL 3장인데 뻑 아님', m); } }
    if (res.again) { stat.bonusAgain = (stat.bonusAgain || 0) + 1; }
    if (res.needGo) { const go = GS.aiGo(st); if (go) stat.go++; GS.decideGo(st, go); }
  }
  if (st.result.nagari) stat.nagari++;
  else { stat.wins[st.result.winner]++; if (st.result.threePpeok) stat.ppeok3++; stat.maxPts = Math.max(stat.maxPts, st.result.points);
    // 이긴 사람 점수는 7 이상(총통/3뻑 제외)
    if (!st.result.threePpeok && !st.result.chongtong && st.result.base < GS.goal(st)) { fails++; console.log('FAIL 점수 미만 승리', st.result.base); }
    if (n === 3) { if (Object.keys(st.result.pay || {}).length !== 2 && !st.result.threePpeok && !st.result.chongtong) { fails++; console.log('FAIL 3인 정산', st.result); } stat.pay3max = Math.max(stat.pay3max, st.result.points); if (st.result.goBak >= 0) stat.goBak3++; }
    if (st.deck.length === 0 && st.hands.some(h => h.length)) { fails++; console.log('FAIL 패 남음'); }
  }
}
console.log(JSON.stringify(stat));
console.log(fails ? 'FAILS ' + fails : 'ALL OK');
process.exit(fails ? 1 : 0);
