// 런(섬 8개) 흐름과 첫 섬(손으로 만든 튜토리얼)
import { RULES } from '../sim/config';
import { State, newStats, telegraph, T_FLOOR, T_WALL, T_PIT, T_CAT } from '../sim/rules';
import { genIsland, nextRoster } from '../sim/gen';
import { enemyMut, modsFor, offer } from './mutations';
import { actionsOf } from '../sim/rules';
import type { RunSave } from '../core/save';

export const ISLANDS = 8;
export const START_ROSTER = [4, 2, 1];

// 지도 글자: . 바닥, # 벽, o 구덩이, + 촉매석, A~D 아군 크기 1~4, a~d 적 크기 1~4
export function fromRows(rows: string[], seed: number): State {
  const s: State = { w: rows[0].length, h: rows.length, tiles: [], units: [], nextId: 1, turn: 1, actionsLeft: RULES.actionsPerTurn, result: 0, rng: seed >>> 0 || 1, stats: newStats(), ev: null };
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    s.tiles.push(ch === '#' ? T_WALL : ch === 'o' ? T_PIT : ch === '+' ? T_CAT : T_FLOOR);
    const p = 'ABCD'.indexOf(ch), e = 'abcd'.indexOf(ch);
    if (p >= 0) s.units.push({ id: s.nextId++, side: 0, size: p + 1, x, y, acted: false, intent: -1 });
    if (e >= 0) s.units.push({ id: s.nextId++, side: 1, size: e + 1, x, y, acted: false, intent: -1 });
  }));
  telegraph(s);
  return s;
}

// 첫 섬: 따라 하기(ui/guide.ts). 터뜨리기 → 구덩이로 갈라 날리기 → 턴 끝 → 합체 → 혼자 마무리
export const TUTORIAL = [
  '........',
  '...obo..',
  '.B.a....',
  'A...D...',
  '.......c',
  '........',
];

export function islandState(run: RunSave): State {
  if (run.island === 1) return fromRows(TUTORIAL, run.seed);
  const foe = enemyMut(run.seed, run.island);
  const s = genIsland(run.seed * 101 + run.island, run.island, run.roster, foe?.id === 'cats' ? 2 : 0);
  s.mods = modsFor(run.muts || {}, foe);
  s.actionsLeft = actionsOf(s);
  return s;
}

// 섬 사이: 변이 하나 고름 → 그 변이로 다음 섬을 다시 만든다
export function choose(run: RunSave, id: string | null) {
  run.muts = run.muts || {};
  if (id) run.muts[id] = (run.muts[id] || 0) + 1;
  run.offer = null;
  run.state = islandState(run);
}

export function newRun(seed: number): RunSave {
  const run: RunSave = { seed, island: 1, roster: START_ROSTER.slice(), turns: 0, state: null as unknown as State, muts: {}, offer: null };
  run.state = islandState(run);
  return run;
}

// 섬을 깼을 때: 다음 섬 준비. 돌려주는 값은 회복한 질량
export function advance(run: RunSave): number {
  const survivors = run.state.units.filter((u) => u.side === 0).map((u) => u.size);
  const before = survivors.reduce((a, b) => a + b, 0);
  run.turns += run.state.turn;
  run.roster = nextRoster(survivors, RULES.runRegen, RULES.runMaxMass);
  run.island++;
  const regen = run.roster.reduce((a, b) => a + b, 0) - before;
  if (run.island <= ISLANDS) { run.state = islandState(run); run.offer = offer(run.seed, run.island, run.muts || {}).map((m) => m.id); }
  return regen;
}
