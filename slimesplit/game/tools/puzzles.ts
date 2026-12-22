// 퍼즐 판 만들기: 손으로 만든 1~4판 + 무작위로 만들어 풀이기로 최소 수를 잰 판
// 실행: npx tsx tools/puzzles.ts  → src/game/levels.ts
// 이미 나간 판(앞 25판)은 그대로 둔다: 저장된 별이 판 번호로 붙어 있어서 순서가 바뀌면 안 된다. 새 판은 뒤에만 붙인다
import { writeFileSync } from 'node:fs';
import { State, legalActions, clone, puzzleApply, Action } from '../src/sim/rules';
import { fromRows } from '../src/game/run';
import { PUZZLES } from '../src/game/levels';

const key = (s: State) => s.tiles.join('') + '|' + s.units.map((u) => `${u.side}${u.size}${u.x}${u.y}`).sort().join(',');
const moves = (s: State) => legalActions(s).filter((a) => a.k !== 'end');

// 남은 수 d 안에 이길 수 있나
function win(s: State, d: number, memo: Map<string, number>): boolean {
  if (s.result === 1) return true;
  if (s.result === 2 || d === 0) return false;
  const k = key(s);
  if ((memo.get(k) ?? -1) >= d) return false;
  memo.set(k, d);
  for (const a of moves(s)) {
    const n = clone(s); n.ev = null;
    if (puzzleApply(n, a) && win(n, d - 1, memo)) return true;
  }
  return false;
}

export function par(s: State, max: number): number {
  for (let d = 1; d <= max; d++) if (win(s, d, new Map())) return d;
  return -1;
}

// 첫 수 가운데 par 안에 이기는 길이 있는 비율(낮을수록 어려움)
function goodRatio(s: State, p: number): number {
  const ms = moves(s); let good = 0;
  for (const a of ms) { const n = clone(s); n.ev = null; if (puzzleApply(n, a) && win(n, p - 1, new Map())) good++; }
  return good / Math.max(1, ms.length);
}

function prep(rows: string[]): State { const s = fromRows(rows, 1); s.actionsLeft = 99; return s; }

const HAND: string[][] = [
  // 1: 작은 적 터뜨리기
  ['........', '........', '..A.a...', '........', '........', '........'],
  // 2: 옆에서 쳐서 두 조각 모두 구덩이로
  ['........', '...o....', '.A.b....', '...o....', '........', '........'],
  // 3: 벽과 판 끝에 부딪혀도 깨진다, 적 둘
  ['...b....', '.A.#....', '........', '......a.', '....B...', '........'],
  // 4: 합쳐서 큰 슬라임으로 세게(조각이 2칸 날아감)
  ['........', '.....o..', '........', '.A.B.b..', '........', '.....o..'],
];

function rnd(seed: number) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), t | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

function randomRows(r: () => number, cfg: { allies: number[]; enemy: number[]; walls: number; pits: number; cats: number }): string[] {
  const W = 8, H = 6, g = Array.from({ length: H }, () => Array(W).fill('.'));
  const free = (x: number, y: number) => g[y][x] === '.';
  const put = (ch: string, x0: number, x1: number) => { for (let k = 0; k < 50; k++) { const x = x0 + Math.floor(r() * (x1 - x0 + 1)), y = Math.floor(r() * H); if (free(x, y)) { g[y][x] = ch; return; } } };
  for (let i = 0; i < cfg.walls; i++) put('#', 1, 6);
  for (let i = 0; i < cfg.pits; i++) put('o', 1, 7);
  for (let i = 0; i < cfg.cats; i++) put('+', 1, 6);
  for (const a of cfg.allies) put('ABCD'[a - 1], 0, 3);
  for (const e of cfg.enemy) put('abcd'[e - 1], 3, 7);
  return g.map((row) => row.join(''));
}

// 정답 한 가지(힌트용)
function solve(s: State, d: number, memo: Map<string, number>): Action[] | null {
  if (s.result === 1) return [];
  if (s.result === 2 || d === 0) return null;
  const k = key(s);
  if ((memo.get(k) ?? -1) >= d) return null;
  memo.set(k, d);
  for (const a of moves(s)) {
    const n = clone(s); n.ev = null;
    if (!puzzleApply(n, a)) continue;
    const r = solve(n, d - 1, memo);
    if (r) return [a, ...r];
  }
  return null;
}

type Lv = { rows: string[]; par: number; sol: Action[] };
const out: Lv[] = [];
for (const p of PUZZLES) out.push({ rows: p.rows, par: p.par, sol: p.sol ?? solve(prep(p.rows), p.par, new Map())! });
void HAND; // 1~4판은 손으로 만든 판(위 HAND), 이미 levels.ts에 들어 있다

type Cfg = { allies: number[]; enemy: number[]; walls: number; pits: number; cats: number };
// 뒤에 붙일 새 판: [판 수, 최소 수, 설정, 어려움 상한, 시도 수]. 다 붙였으면 비워 둔다(다시 돌려도 판이 늘지 않게)
// 지금까지: 5~25판 12/5(씨앗 20261205), 26~35판 12/22(아군 2,2,1 대 적 3,3 / 아군 2,1 대 적 2,2,1 4수), 36판~ 12/22 아래 설정
const MAX = 50;
const PLAN: [number, number, Cfg, number, number][] = process.env.ADD ? [
  // 36~45판을 만든 설정(이미 붙음): 아군 3,1,1 대 적 2,2,2 / 아군 2,2 대 적 4,1 / 아군 2,2 대 적 3,2,1 4수
  [5, 4, { allies: [2, 1, 1], enemy: [2, 2, 1], walls: 3, pits: 3, cats: 1 }, 0.07, 700],
] : [];
// 오늘의 퍼즐: DAILY=60 npx tsx tools/puzzles.ts → src/game/daily.ts (날짜로 돌려 쓰는 3수 퍼즐 묶음, 본편 판과 겹치지 않게)
if (process.env.DAILY) {
  const want = Number(process.env.DAILY), rd = rnd(771203), got: Lv[] = [];
  const used = new Set(out.map((l) => l.rows.join('')));
  const cfgs: Cfg[] = [
    { allies: [2, 2, 1], enemy: [3, 3], walls: 2, pits: 4, cats: 1 },
    { allies: [3, 1], enemy: [2, 2, 1], walls: 2, pits: 4, cats: 1 },
    { allies: [2, 2, 1], enemy: [2, 2, 1], walls: 3, pits: 3, cats: 1 },
  ];
  for (let tries = 0; got.length < want && tries < 60000; tries++) {
    const rows = randomRows(rd, cfgs[got.length % cfgs.length]);
    if (used.has(rows.join(''))) continue;
    const s = prep(rows);
    if (s.units.filter((u) => u.side === 1).length < 2) continue;
    if (par(s, 3) !== 3) continue;
    const ratio = goodRatio(s, 3);
    if (ratio > 0.07 || ratio === 0) continue;
    used.add(rows.join('')); got.push({ rows, par: 3, sol: solve(prep(rows), 3, new Map())! });
    if (got.length % 10 === 0) console.log('daily', got.length, tries);
  }
  writeFileSync(new URL('../src/game/daily.ts', import.meta.url),
    '// 오늘의 퍼즐 묶음(tools/puzzles.ts DAILY=60 이 만듦, 손으로 고치지 않는다). 날짜 번호 % 개수로 고른다\n' +
    "import type { Action } from '../sim/rules';\n" +
    'export const DAILY: { rows: string[]; par: number; sol: Action[] }[] = ' + JSON.stringify(got, null, 0).replace(/\},\{"rows/g, '},\n  {"rows') + ';\n');
  console.log('daily', got.length);
  process.exit(0);
}

const r = rnd(20261222 + out.length);
const seen = new Set(out.map((l) => l.rows.join('')));
for (const [n, want, cfg, maxRatio, cap] of PLAN) {
  const got: { rows: string[]; ratio: number }[] = [];
  const t0 = Date.now();
  for (let tries = 0; got.length < n * 2 && tries < cap; tries++) {
    const rows = randomRows(r, cfg);
    if (seen.has(rows.join(''))) continue;
    const s = prep(rows);
    if (s.units.filter((u) => u.side === 1).length < 2) continue; // 시작부터 합쳐진 판 빼기
    if (par(s, want) !== want) continue;
    const ratio = goodRatio(s, want);
    if (ratio > maxRatio || ratio === 0) continue;
    got.push({ rows, ratio }); seen.add(rows.join(''));
  }
  got.sort((a, b) => b.ratio - a.ratio); // 쉬운 것부터
  const pick = got.length <= n ? got : Array.from({ length: n }, (_, i) => got[Math.round((i * (got.length - 1)) / (n - 1))]);
  for (const g of pick) { if (out.length >= MAX) break; out.push({ rows: g.rows, par: want, sol: solve(prep(g.rows), want, new Map())! }); console.log('gen', want, g.ratio.toFixed(3)); }
  console.log('plan', want, got.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}

writeFileSync(new URL('../src/game/levels.ts', import.meta.url),
  '// 퍼즐 판(tools/puzzles.ts가 만듦, 손으로 고치지 않는다). par = 최소 수, sol = 정답 한 가지(힌트)\n' +
  "import type { Action } from '../sim/rules';\n" +
  'export const PUZZLES: { rows: string[]; par: number; sol?: Action[] }[] = ' + JSON.stringify(out, null, 0).replace(/\},\{"rows/g, '},\n  {"rows') + ';\n');
console.log('levels', out.length);
