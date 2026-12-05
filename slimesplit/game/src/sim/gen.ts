// 섬 생성. 같은 (시드, 단계, 아군 구성)이면 항상 같은 섬
import { RULES } from './config';
import { State, T_FLOOR, T_WALL, T_PIT, T_CAT, DX, DY, newStats, telegraph, mergeAll, Side } from './rules';

function mk(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    let t = (s = (s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 단계(1~8)별 적 질량과 최대 크기
export const LEVELS = [
  { mass: 3, maxSize: 2, walls: [1, 2], pits: [1, 2], cats: 0 },
  { mass: 5, maxSize: 3, walls: [1, 3], pits: [1, 3], cats: 1 },
  { mass: 6, maxSize: 3, walls: [2, 3], pits: [2, 3], cats: 1 },
  { mass: 9, maxSize: 4, walls: [2, 4], pits: [2, 3], cats: 1 },
  { mass: 10, maxSize: 4, walls: [2, 4], pits: [2, 4], cats: 1 },
  { mass: 12, maxSize: 4, walls: [2, 4], pits: [2, 4], cats: 2 },
  { mass: 14, maxSize: 4, walls: [3, 5], pits: [2, 4], cats: 2 },
  { mass: 16, maxSize: 4, walls: [3, 5], pits: [3, 4], cats: 2 },
];

function sizes(r: () => number, mass: number, maxSize: number): number[] {
  const out: number[] = [];
  while (mass > 0) {
    const s = Math.min(mass, 1 + Math.floor(r() * maxSize));
    out.push(s); mass -= s;
  }
  return out.sort((a, b) => b - a);
}

export function genIsland(seed: number, level: number, roster: number[], extraCats = 0): State {
  const L = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, level - 1))];
  const w = RULES.w, h = RULES.h;
  for (let attempt = 0; ; attempt++) {
    const r = mk(seed * 7919 + level * 104729 + attempt * 31);
    const ri = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
    const tiles = new Array(w * h).fill(T_FLOOR);
    const put = (t: number, n: number, x0: number, x1: number) => {
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 20; k++) {
          const c = ri(0, h - 1) * w + ri(x0, x1);
          if (tiles[c] === T_FLOOR) { tiles[c] = t; break; }
        }
      }
    };
    put(T_WALL, ri(L.walls[0], L.walls[1]), 2, 5);
    put(T_PIT, ri(L.pits[0], L.pits[1]), 1, 6);
    put(T_CAT, L.cats, 3, 4);
    if (extraCats) put(T_CAT, extraCats, 2, 6);

    const s: State = { w, h, tiles, units: [], nextId: 1, turn: 1, actionsLeft: RULES.actionsPerTurn, result: 0, rng: (seed ^ (level * 2654435761)) >>> 0, stats: newStats(), ev: null };
    const occupied = (x: number, y: number) => s.units.some((u) => u.x === x && u.y === y);
    const nearSame = (x: number, y: number, side: Side) => s.units.some((u) => u.side === side && Math.abs(u.x - x) + Math.abs(u.y - y) === 1);
    const place = (side: Side, size: number, x0: number, x1: number) => {
      for (let k = 0; k < 60; k++) {
        const x = ri(x0, x1), y = ri(0, h - 1);
        if (tiles[y * w + x] !== T_FLOOR || occupied(x, y) || nearSame(x, y, side)) continue;
        s.units.push({ id: s.nextId++, side, size, x, y, acted: false, intent: -1 });
        return true;
      }
      return false;
    };
    let ok = true;
    for (const sz of roster) ok = place(0, sz, 0, 1) && ok;
    for (const sz of sizes(r, L.mass, L.maxSize)) ok = place(1, sz, sz >= 3 ? 6 : 5, 7) && ok;
    if (!ok || !connected(s)) { if (attempt < 200) continue; }
    mergeAll(s);
    telegraph(s);
    return s;
  }
}

// 모든 코어가 바닥으로 이어져 있는지
function connected(s: State): boolean {
  const pass = (c: number) => s.tiles[c] !== T_WALL && s.tiles[c] !== T_PIT;
  const start = s.units[0];
  const seen = new Set([start.y * s.w + start.x]);
  const q = [...seen];
  for (let i = 0; i < q.length; i++) {
    const x = q[i] % s.w, y = (q[i] / s.w) | 0;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d], nc = ny * s.w + nx;
      if (nx < 0 || ny < 0 || nx >= s.w || ny >= s.h || seen.has(nc) || !pass(nc)) continue;
      seen.add(nc); q.push(nc);
    }
  }
  return s.units.every((u) => seen.has(u.y * s.w + u.x));
}

// 섬을 깬 뒤 다음 섬 아군 구성: 살아남은 코어 + 회복 질량(작은 코어부터 키움, 다 4면 새 코어)
export function nextRoster(survivors: number[], regen: number, maxMass: number): number[] {
  const r = survivors.slice().sort((a, b) => b - a);
  let m = r.reduce((a, b) => a + b, 0);
  let add = Math.max(0, Math.min(regen, maxMass - m));
  while (add > 0) {
    const i = r.findIndex((x) => x < 4) === -1 ? -1 : r.length - 1 - [...r].reverse().findIndex((x) => x < 4);
    if (i < 0 || r.length === 0) r.push(1); else r[i]++;
    add--;
  }
  return r.sort((a, b) => b - a).slice(0, 6);
}
