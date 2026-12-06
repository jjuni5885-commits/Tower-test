// 도리짓고땡 규칙 시험: node test/dori-test.js
const D = require('../dori-engine.js');
let f = 0; const eq = (a, b, m) => { if (a !== b) { f++; console.log('FAIL', m, a, b); } };
// 패 번호: 1월 0,1 / 2월 4,6 / 3월 8,9 / 4월 12,14 / 5월 16,18 / 6월 20,22 / 7월 24,26 / 8월 28,30 / 9월 32,34 / 10월 36,38
eq(D.pair(36, 38).name, '장땡', '장땡'); eq(D.pair(16, 18).name, '5땡', '5땡');
eq(D.pair(0, 32).name, '망통', '1+9 망통'); eq(D.pair(4, 26).name, '갑오(9끗)', '2+7 갑오'); eq(D.pair(8, 20).name, '갑오(9끗)', '3+6'); eq(D.pair(8, 16).name, '8끗', '3+5');
// 1,2,7 짓기 + 10,10 장땡
let b = D.best([0, 4, 24, 36, 38]); eq(b.name, '장땡', '127 짓고 장땡'); eq(b.mul, 3, '장땡 3배');
// 짓기 못 함: 1,1,2,2,? 합 조합 없음 → 1,1,2,2,3: 1+1+2=4,1+2+2=5,1+1+3=5,1+2+3=6,2+2+3=7 → 못 지음
b = D.best([0, 1, 4, 6, 8]); eq(b.ok, false, '못 지음');
// 여러 짓기 중 가장 좋은 것: 1,4,5,5,6 → (1,4,5)남은 5,6=1끗 / (4,6,?)... (5,5,10)없음 / (1,4,5) 두 번 / (4,...)
b = D.best([0, 12, 16, 18, 20]); eq(b.rank, 1, '1,4,5 짓고 5+6=1끗');
// 1,9,10 + 4,4 → 4땡
b = D.best([0, 32, 36, 12, 14]); eq(b.name, '4땡', '1+9+10 짓고 4땡');
// 사람이 고른 패
eq(D.judge([0, 32, 36, 12, 14], [0, 32, 36]).name, '4땡', 'judge');
eq(D.judge([0, 32, 36, 12, 14], [0, 12, 14]).ok, false, '1+4+4=9 못 지음');
eq(D.versus({ rank: 3, mul: 1 }, { rank: 3, mul: 1 }).winner, -1, '비김');
eq(D.versus({ rank: 104, mul: 2 }, { rank: 9, mul: 1 }).mul, 2, '땡 2배');
// 많은 판: 카드 겹침 없음, best는 모든 고르기 중 최고
let noMake = 0, tt = 0;
for (let g = 0; g < 20000; g++) {
  const [a, c] = D.deal(); const all = a.concat(c);
  if (new Set(all).size !== 10) { f++; console.log('FAIL dup'); break; }
  const x = D.best(a); if (!x.ok) noMake++; if (x.rank >= 101) tt++;
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) {
    const r = D.judge(a, [a[i], a[j], a[k]]); if (r.rank > x.rank) { f++; console.log('FAIL best', a); }
  }
}
console.log(f ? f + ' FAIL' : 'ALL OK', '못 지음', (noMake / 20000).toFixed(3), '땡', (tt / 20000).toFixed(3));
