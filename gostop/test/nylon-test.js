// 나이롱뽕 규칙 시험: node test/nylon-test.js [판수]
const N = require('../nylon-engine.js');
let f = 0; const eq = (a, b, m) => { if (a !== b) { f++; console.log('FAIL', m, a, b); } };
// 달 m의 i번째 패 번호 = (m-1)*4+i
const c = (m, i) => (m - 1) * 4 + (i || 0);
eq(N.combo([c(1), c(1, 1), c(2), c(2, 1), c(3), c(3, 1)]).name, '또이또이', '1,1,2,2,3,3 세 쌍');
eq(N.combo([c(5), c(5, 1), c(7), c(7, 1), c(9), c(9, 1)]).name, '또이또이', '세 쌍');
eq(N.combo([c(5), c(5, 1), c(5, 2), c(9), c(9, 1), c(9, 2)]).name, '또이또이', '세 장 둘');
eq(N.combo([c(6), c(6, 1), c(6, 2), c(6, 3), c(9), c(9, 1)]).name, '포카', '포카');
eq(N.combo([c(4), c(5), c(6), c(7), c(8), c(9)]).val, -39, '연속 4~9');
eq(N.combo([c(1), c(1, 1), c(2), c(2, 1), c(1, 2), c(3)]).name, '열 부족', '합 10');
eq(N.combo([c(12), c(12, 1), c(11), c(11, 1), c(10), c(10, 1)]).name, '66 넘김', '66');
eq(N.combo([c(1), c(3), c(5), c(7), c(9), c(11)]), null, '아무것도 아님');
eq(N.combo([c(12), c(12, 1), c(11), c(10), c(9), c(8)]), null, '합 62는 66 규칙에선 아님');
eq(N.combo([c(12), c(12, 1), c(11), c(10), c(9), c(8)], 60).name, '60 넘김', '60 규칙');
eq(N.deal(1, null, 3).hands.map(h => h.length).join(), '5,5,5', '모두 5장');
eq(N.canPpong([c(3), c(3, 2), c(8)], c(3, 1)), true, '뽕 가능');
// 많은 판 자동 대국: 패 수 보존, 끝 종류
const games = +process.argv[2] || 20000; const kinds = {}; let wins = [0, 0, 0], pp = 0, maxLen = 0;
for (let g = 0; g < games; g++) {
  const n = 2 + (g % 5), fst = g % n; const st = N.deal(fst, null, n); st.first = fst; st.big = g % 2 ? 60 : 66; const it = N.round(st); let x = it.next(), steps = 0;
  while (!x.done) {
    const q = x.value; steps++;
    if (q.ev === 'ppong') pp++;
        x = it.next(q.ask ? N.aiAnswer(q, st) : undefined);
    if (steps > 2000) { f++; console.log('FAIL loop'); break; }
  }
  const r = x.value; kinds[r.end] = (kinds[r.end] || 0) + 1; maxLen = Math.max(maxLen, steps);
  const all = [].concat(...st.hands, st.deck, st.melds.flat());
  // 버린 패(바닥)는 위 목록에 없음: 겹치는 패가 없어야 함
  if (new Set(all).size !== all.length) { f++; console.log('FAIL dup'); }
  const mn = Math.min(...r.score); const ws = r.score.filter(x => x === mn).length; if (ws > 1) wins[2]++; else wins[r.score.indexOf(mn) === 0 ? 0 : 1]++; if (r.score.length !== n) { f++; console.log('FAIL n'); }
}
console.log(f ? f + ' FAIL' : 'ALL OK', JSON.stringify({ kinds, wins, ppongPerGame: (pp / games).toFixed(2), maxSteps: maxLen }));
