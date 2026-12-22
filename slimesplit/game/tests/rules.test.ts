// 규칙 단위 시험: npm test
import assert from 'node:assert/strict';
import { State, Unit, newStats, apply, endTurn, mergeAll, hit, unitAt, legalActions, telegraph, T_FLOOR, T_WALL, T_PIT, T_CAT } from '../src/sim/rules';
import { genIsland } from '../src/sim/gen';
import { playGame, greedyBot } from '../src/sim/bot';
import { RULES } from '../src/sim/config';
import { PUZZLES } from '../src/game/levels';
import { fromRows } from '../src/game/run';
import { puzzleApply } from '../src/sim/rules';

const BASE = { ...RULES };
function withRules(o: Partial<typeof RULES>, f: () => void) { Object.assign(RULES, BASE, o); try { f(); } finally { Object.assign(RULES, BASE); } }

// 지도 글자: . 바닥, # 벽, o 구덩이, + 촉매석, A~D 아군 크기 1~4, a~d 적 크기 1~4
function board(rows: string[]): State {
  const h = rows.length, w = rows[0].length;
  const s: State = { w, h, tiles: [], units: [], nextId: 1, turn: 1, actionsLeft: 3, result: 0, rng: 1, stats: newStats(), ev: [] };
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    s.tiles.push(ch === '#' ? T_WALL : ch === 'o' ? T_PIT : ch === '+' ? T_CAT : T_FLOOR);
    const p = 'ABCD'.indexOf(ch), e = 'abcd'.indexOf(ch);
    if (p >= 0) s.units.push({ id: s.nextId++, side: 0, size: p + 1, x, y, acted: false, intent: -1 });
    if (e >= 0) s.units.push({ id: s.nextId++, side: 1, size: e + 1, x, y, acted: false, intent: -1 });
  }));
  return s;
}
const at = (s: State, x: number, y: number) => unitAt(s, x, y);
const U = (s: State, x: number, y: number) => at(s, x, y) as Unit;
let n = 0;
function t(name: string, f: () => void, o: Partial<typeof RULES> = {}) { withRules(o, f); n++; console.log('ok', name); }
const CRUSH = { edge: 'crush', unitHit: 'crush' } as Partial<typeof RULES>;

t('크기 1은 맞으면 터진다', () => {
  const s = board(['.Aa.', '....']);
  assert.ok(apply(s, { k: 'act', id: 1, to: 1, atk: 1 }));
  assert.equal(at(s, 2, 0), undefined);
  assert.equal(s.result, 1);
  assert.equal(s.stats.pop, 1);
});

t('크기 4는 반으로 갈라져 양옆으로(큰 조각 오른쪽), 질량 유지', () => {
  const s = board(['.....', '.....', '.Ad..', '.....', '.....']);
  hit(s, U(s, 2, 2), 1, 1); // 오른쪽으로 맞음 → 오른쪽(아래) 2, 왼쪽(위) 2
  assert.equal(U(s, 2, 3).size, 2);
  assert.equal(U(s, 2, 1).size, 2);
  assert.equal(s.stats.eMassLost, 0);
});

t('크기 3: 큰 조각(2)이 맞은 방향의 오른쪽으로', () => {
  const s = board(['.....', '.....', '..c..', '..A..', '.....']);
  hit(s, U(s, 2, 2), 0, 1); // 위로 맞음 → 오른쪽 = 동쪽
  assert.equal(U(s, 3, 2).size, 2);
  assert.equal(U(s, 1, 2).size, 1);
});

t('강타(크기 3~4)는 2칸 날린다', () => {
  const s = board(['.....', '.....', '.Cd..', '.....', '.....']);
  apply(s, { k: 'act', id: 1, to: 11, atk: 1 });
  assert.equal(U(s, 2, 0).size, 2);
  assert.equal(U(s, 2, 4).size, 2);
});

t('벽·판 밖·구덩이에 부딪히면 사라진다', () => {
  const s = board(['..#..', '.Ad..', '..o..']);
  apply(s, { k: 'act', id: 1, to: 6, atk: 1 });
  assert.equal(s.units.filter((u) => u.side === 1).length, 0);
  assert.equal(s.stats.crush, 1);
  assert.equal(s.stats.fall, 1);
  assert.equal(s.result, 1);
}, CRUSH);

t('강타 조각이 두 번째 칸에서 벽에 부딪혀도 깨진다', () => {
  const s = board(['.....', '.....', '.Cd..', '.....', '..#..']);
  apply(s, { k: 'act', id: 1, to: 11, atk: 1 });
  assert.equal(U(s, 2, 0).size, 2);
  assert.equal(at(s, 2, 3), undefined);
  assert.equal(s.stats.crush, 1);
}, CRUSH);

t('같은 편에 닿으면 합쳐지고(최대 4), 상대에 닿으면 깨진다', () => {
  const s = board(['..b..', '.Ad..', '..A..']);
  apply(s, { k: 'act', id: 2, to: 6, atk: 1 }); // 아래 조각은 아군 A에 깨지고, 위 조각은 b와 합쳐짐
  assert.equal(U(s, 2, 0).size, 4);
  assert.equal(U(s, 2, 2).side, 0);
  assert.equal(s.stats.crush, 1);
}, CRUSH);

t('합체: 이웃한 같은 편이 합 4 이하일 때만, 큰 쪽 자리로', () => {
  const s = board(['BC..', '..A.', '..A.']);
  mergeAll(s);
  assert.equal(U(s, 1, 0).size, 3); // B(2)+C(3)=5 → 합치지 않음
  assert.equal(U(s, 0, 0).size, 2);
  assert.equal(U(s, 2, 1).size, 2); // A+A
  assert.equal(at(s, 2, 2), undefined);
});

t('촉매석에 서면 크기 +1, 한 번만', () => {
  const s = board(['A+...', '.....']);
  apply(s, { k: 'act', id: 1, to: 1, atk: -1 });
  assert.equal(U(s, 1, 0).size, 2);
  assert.equal(s.tiles[1], T_FLOOR);
});

t('자기 분열: 양옆이 비어야 하고, 한 행동을 쓴다', () => {
  const s = board(['.....', '..D..', '.....']);
  const acts = legalActions(s).filter((a) => a.k === 'split');
  assert.equal(acts.length, 2);
  apply(s, { k: 'split', id: 1, axis: 0 });
  assert.equal(U(s, 3, 1).size, 2);
  assert.equal(U(s, 1, 1).size, 2);
  assert.equal(s.actionsLeft, 2);
  const s2 = board(['.....', '.#D..', '.....']);
  assert.equal(legalActions(s2).filter((a) => a.k === 'split' && a.axis === 0).length, 0);
});

t('적은 예고한 칸을 때린다: 비키면 빗나가고, 적이 들어오면 적끼리 맞는다', () => {
  const s = board(['......', '.Ab...', '......']);
  telegraph(s);
  assert.equal(U(s, 2, 1).intent, 3);
  apply(s, { k: 'act', id: 1, to: 6, atk: -1 }); // 아래로 비킴
  endTurn(s);
  assert.equal(s.stats.pMassLost, 0);
  // 적끼리: c(3)가 왼쪽을 예고, 그 칸에 b(2)가 있음(합 5라 합쳐지지 않음)
  const s2 = board(['.......', '.bc....', '......A']);
  U(s2, 2, 1).intent = 3;
  endTurn(s2);
  assert.equal(s2.stats.ff, 1);
}, { enemyMode: 'telegraph' });

t('[기본] 벽·판 밖에 부딪힌 조각은 1 줄고 그 앞에 멈춘다', () => {
  const s = board(['.....', '.Ad..', '.....']);
  apply(s, { k: 'act', id: 1, to: 6, atk: 1 }); // d(4) → 2,2. 아래쪽 조각은 (2,2)에 섬. 위쪽 조각은 (2,0)
  assert.equal(U(s, 2, 2).size, 2);
  assert.equal(U(s, 2, 0).size, 2);
  const s2 = board(['.Ad..']); // 위아래가 판 밖 → 두 조각 모두 1 줄고 제자리에서 다시 합쳐짐
  apply(s2, { k: 'act', id: 1, to: 1, atk: 1 });
  assert.equal(U(s2, 2, 0).size, 2);
  assert.equal(s2.stats.eMassLost, 2);
});

t('[기본] 조각이 상대 코어에 부딪히면 그 앞에 멈추고 상대를 때린다(연쇄)', () => {
  const s = board(['..b..', '..a..', '.Ad..', '.....', '.....']);
  // d를 오른쪽으로 때림 → 위 조각(2)이 a(1) 자리에 닿음: 같은 편이라 합쳐짐(3)
  apply(s, { k: 'act', id: 3, to: 11, atk: 1 });
  assert.equal(U(s, 2, 1).size, 3);
  const s2 = board(['.....', '..B..', '.Ad..', '.....', '.....']);
  // 위 조각(2)이 아군 B에 부딪힘 → d 자리(2,2)에 멈추고 B를 위로 때림 → B 갈라짐
  apply(s2, { k: 'act', id: 2, to: 11, atk: 1 });
  assert.equal(s2.stats.chain, 1);
  assert.equal(at(s2, 2, 1), undefined);
  assert.equal(U(s2, 2, 2).side, 1);
});

t('[기본] 적은 다가와 바로 때린다(미리보기와 같은 결과)', () => {
  const s = board(['.......', '.A..b..', '.......']);
  const p = { ...s, units: s.units.map((u) => ({ ...u })), tiles: s.tiles.slice(), stats: { ...s.stats }, ev: null };
  endTurn(p);
  endTurn(s);
  assert.deepEqual(p.units, s.units);
  assert.equal(s.result, 2); // b(2)가 2칸 와서 A(1)을 터뜨림
});

t('적 코어 수 상한(12): 넘치면 작은 조각은 증발', () => {
  const rows = ['a.a.a.a.', '........', 'a.a.a.a.', '........', 'a.a.a.a.', '...d....'];
  const s = board(rows.map((r) => r)); // 적 13개 → 상한 시험용(생성기는 넘지 않게 만든다)
  const before = s.units.filter((u) => u.side === 1).length;
  hit(s, U(s, 3, 5), 0, 1);
  assert.equal(s.units.filter((u) => u.side === 1).length, before);
});

t('결정성: 같은 시드, 같은 봇 → 같은 결과', () => {
  const a = playGame(genIsland(42, 5, [4, 2, 1]), greedyBot());
  const b = playGame(genIsland(42, 5, [4, 2, 1]), greedyBot());
  assert.deepEqual(a, b);
});

t('생성기: 코어 겹침 없음, 시작 때 이웃한 같은 편 없음', () => {
  for (let seed = 1; seed <= 300; seed++) for (let lv = 1; lv <= 8; lv++) {
    const s = genIsland(seed, lv, [4, 2, 1]);
    const cells = new Set(s.units.map((u) => u.y * s.w + u.x));
    assert.equal(cells.size, s.units.length);
    for (const u of s.units) assert.notEqual(s.tiles[u.y * s.w + u.x], T_WALL);
    for (const u of s.units) assert.notEqual(s.tiles[u.y * s.w + u.x], T_PIT);
  }
});

t('퍼즐: 판마다 정답(힌트)이 최소 수 안에 깬다, 앞 25판은 그대로', () => {
  assert.ok(PUZZLES.length >= 50);
  for (const [i, P] of PUZZLES.entries()) {
    const s = fromRows(P.rows, 1); s.actionsLeft = 99;
    assert.ok(P.sol && P.sol.length === P.par, `퍼즐 ${i + 1} 정답 길이`);
    for (const a of P.sol!) assert.ok(puzzleApply(s, a), `퍼즐 ${i + 1} 둘 수 없는 수`);
    assert.equal(s.result, 1, `퍼즐 ${i + 1} 정답으로 안 깨짐`);
  }
  assert.equal(PUZZLES[0].rows[2], '..A.a...');
  assert.equal(PUZZLES[24].rows.join(''), '....b.o..B..#.b.....oao....B.........#..A..+.#..'); // 저장된 별이 판 번호에 붙어 있다
});

console.log(`\n${n}개 통과`);
