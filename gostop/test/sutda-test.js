// 섯다 족보 시험: node test/sutda-test.js
const S = require('../sutda-engine.js');
let f = 0; const eq = (a, b, m) => { if (a !== b) { f++; console.log('FAIL', m, a, b); } };
const W = (a, b) => S.showdown(a, b).winner;
eq(S.base([8, 28]).name, '삼팔광땡', '38');
eq(S.base([0, 28]).name, '일팔광땡', '18');
eq(S.base([0, 8]).name, '일삼광땡', '13');
eq(S.base([36, 38]).name, '장땡', '장땡');
eq(S.base([0, 4]).name, '알리', '알리'); eq(S.base([1, 14]).name, '독사', '독사'); eq(S.base([0, 34]).name, '구삥', '구삥');
eq(S.base([1, 36]).name, '장삥', '장삥'); eq(S.base([14, 38]).name, '장사', '장사'); eq(S.base([14, 22]).name, '세륙', '세륙');
eq(S.base([4, 26]).name, '갑오', '갑오 2+7'); eq(S.base([6, 30]).name, '망통', '망통 2+8');
eq(S.base([9, 28]).name, '1끗', '38 광 하나면 한끗');
eq(W([8, 28], [36, 38]), 0, '38광땡>장땡');
eq(W([12, 24], [0, 28]), 0, '암행어사>18광땡');
eq(W([12, 24], [8, 28]), 1, '암행어사<38광땡');
eq(W([12, 24], [6, 30]), 0, '암행어사 없으면 1끗 > 망통');
eq(W([8, 24], [16, 18]), 0, '땡잡이>5땡');
eq(W([8, 24], [36, 38]), 1, '땡잡이<장땡');
eq(W([8, 24], [6, 30]), -1, '땡잡이 대상 없으면 망통, 망통끼리 재경기');
eq(W([14, 34], [0, 4]), -1, '구사 vs 알리 재경기');
eq(W([14, 34], [16, 18]), 0 === 1 ? 0 : 1, '구사 vs 5땡: 구사 3끗으로 짐');
eq(W([12, 32], [16, 18]), -1, '멍구사 vs 5땡 재경기');
eq(W([12, 32], [36, 38]), 1, '멍구사 vs 장땡 짐');
eq(W([36, 38], [34, 32]), 0, '장땡>9땡');
eq(W([4, 26], [1, 9]), 0, '갑오>4끗');
const s = S.strength([8, 28]); eq(s, 1, '38광땡 힘 1');

// 여러 명: 두 명일 때 showdown과 같아야 함
for (let g = 0; g < 20000; g++) { const h = S.dealN(2); const a = S.showdown(h[0], h[1]), b = S.showdownN(h, [0, 1]); eq(a.winner, b.winner, '2인 같음 ' + h); if (a.winner !== b.winner) break; }
for (let g = 0; g < 20000; g++) { const h = S.dealN(4); const all = h.flat(); eq(new Set(all).size, 8, '4인 겹침'); const r = S.showdownN(h, [0, 1, 2, 3]); if (r.winner >= 0) { for (const q of [0,1,2,3]) if (q !== r.winner && r.ranks[q] >= r.ranks[r.winner]) { f++; console.log('FAIL 4인 승자', h); } } }
eq(S.showdownN([[12, 24], [0, 28], [6, 30]], [0, 1, 2]).winner, 0, '3인 암행어사 광땡 잡음');
eq(S.showdownN([[14, 34], [0, 4], [6, 30]], [0, 1, 2]).winner, -1, '3인 구사 재경기');
eq(S.showdownN([[14, 34], [16, 18], [6, 30]], [0, 1, 2]).winner, 1, '3인 땡 있으면 구사 3끗');
console.log(f ? 'FAILS ' + f : 'ALL OK', S.strength([6, 30]).toFixed(2), S.strength([36, 38]).toFixed(2));
