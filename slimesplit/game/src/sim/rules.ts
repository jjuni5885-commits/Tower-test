// 슬라임 분열 전쟁 규칙 엔진. 화면, 시간, Math.random을 쓰지 않는다(같은 시드 = 같은 결과).
//
// 한 턴 순서
//  1) 플레이어: 행동 3번(코어 하나당 한 번). 이동(크기 1~2는 2칸, 3~4는 1칸) 뒤 이웃 적 공격, 또는 자기 분열
//  2) 턴 끝: 합체 → 적이 예고한 칸을 때림(그 칸에 무엇이 있든, 적끼리도 맞음) → 합체
//  3) 적 이동 → 합체 → 다음 공격 예고(화살표)
//
// 맞으면: 크기 1은 터진다. 크기 2 이상은 반으로 갈라져 맞은 방향의 양옆으로 날아간다
// (큰 조각은 오른쪽). 크기 3~4가 때리면 조각이 2칸 날아간다.
// 날아가다 벽·판 밖·상대 코어에 부딪히면 깨지고, 구덩이에 빠지면 사라지고, 같은 편에 닿으면 합쳐진다.
// 질량은 맞아서 줄지 않는다. 줄어드는 길은 크기 1 터뜨리기, 벽·구덩이·상대에 부딪히기뿐이다.

import { RULES } from './config';

export type Side = 0 | 1; // 0 플레이어, 1 적
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0]; // 0 위, 1 오른쪽, 2 아래, 3 왼쪽
export const T_FLOOR = 0, T_WALL = 1, T_PIT = 2, T_CAT = 3;

export interface Unit {
  id: number; side: Side; size: number; x: number; y: number;
  acted: boolean;
  intent: number; // 적의 다음 공격 방향, -1 없음
}

export interface Stats {
  pop: number;      // 크기 1 터뜨림(적)
  crush: number;    // 적 조각이 벽·판 밖·코어에 부딪혀 깨짐
  fall: number;     // 적 조각이 구덩이에 빠짐
  splitHits: number;// 적을 갈라 놓은 타격
  ff: number;       // 적이 적을 때림
  pMassLost: number;// 플레이어가 잃은 질량
  eMassLost: number;// 적이 잃은 질량
  merges: number;   // 플레이어 합체
  selfSplits: number;
  cats: number;     // 촉매석 사용
  chain: number;    // 조각이 상대 코어를 때린 연쇄
}

export type Ev =
  | { t: 'move'; id: number; path: number[] }
  | { t: 'hit'; src: number; dst: number; dir: number }
  | { t: 'split'; id: number; dir: number }
  | { t: 'piece'; id: number; from: number; to: number; size: number; side: Side }
  | { t: 'gone'; id: number; at: number; why: 'pop' | 'crush' | 'fall' | 'evap'; size: number; side: Side; from?: number; dir?: number } // from, dir: 날아가다 사라진 조각의 출발 칸과 방향(화면용)
  | { t: 'merge'; into: number; from: number; size: number }
  | { t: 'grow'; id: number; size: number }
  | { t: 'intent'; id: number; dir: number }
  | { t: 'phase'; p: 'resolve' | 'enemy' | 'player' }
  | { t: 'snap'; units: Unit[] }; // 화면 재생용: 이 시점의 코어 모습

export interface State {
  w: number; h: number;
  tiles: number[];
  units: Unit[];
  nextId: number;
  turn: number;
  actionsLeft: number;
  result: 0 | 1 | 2; // 0 진행, 1 승리, 2 패배
  rng: number;
  mods?: Record<string, number>; // 변이: 'p.fly' 아군, 'e.tough' 적 (src/game/mutations.ts)
  stats: Stats;
  ev: Ev[] | null; // 화면용 사건 기록. 시뮬레이션에서는 null
}

export type Action =
  | { k: 'act'; id: number; to: number; atk: number } // to = 칸 번호, atk = 공격 방향 -1 없음
  | { k: 'split'; id: number; axis: 0 | 1 }           // 0 좌우, 1 위아래
  | { k: 'end' };

export const newStats = (): Stats => ({ pop: 0, crush: 0, fall: 0, splitHits: 0, ff: 0, pMassLost: 0, eMassLost: 0, merges: 0, selfSplits: 0, cats: 0, chain: 0 });

export function rngNext(s: State): number {
  let t = (s.rng = (s.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function clone(s: State): State {
  return { ...s, tiles: s.tiles.slice(), units: s.units.map((u) => ({ ...u })), stats: { ...s.stats }, ev: s.ev ? [] : null };
}

export const moveRange = (size: number) => (size <= 2 ? RULES.moveSmall : RULES.moveBig);
export const flyDist = (size: number) => (size >= 3 ? RULES.slamDist : 1);
// 변이 값(없으면 0)
export const mod = (s: State, side: Side, k: string) => s.mods?.[(side ? 'e.' : 'p.') + k] ?? 0;
export const flyOf = (s: State, u: Unit) => (u.size >= 3 || (u.size >= 2 && mod(s, u.side, 'heavy')) ? RULES.slamDist : 1) + mod(s, u.side, 'fly');
export const actionsOf = (s: State) => RULES.actionsPerTurn + mod(s, 0, 'hands');
export const inb = (s: State, x: number, y: number) => x >= 0 && y >= 0 && x < s.w && y < s.h;
export function unitAt(s: State, x: number, y: number): Unit | undefined {
  for (const u of s.units) if (u.x === x && u.y === y) return u;
  return undefined;
}
export const byId = (s: State, id: number) => s.units.find((u) => u.id === id);
export const mass = (s: State, side: Side) => s.units.reduce((a, u) => a + (u.side === side ? u.size : 0), 0);
export const count = (s: State, side: Side) => s.units.reduce((a, u) => a + (u.side === side ? 1 : 0), 0);
const passable = (t: number) => t === T_FLOOR || t === T_CAT;

// 화면이 단계별로 재생하도록 지금 모습을 기록
export function snap(s: State) {
  if (s.ev) s.ev.push({ t: 'snap', units: s.units.map((u) => ({ ...u })) });
}

function removeUnit(s: State, u: Unit) {
  const i = s.units.indexOf(u);
  if (i >= 0) s.units.splice(i, 1);
}

function lose(s: State, side: Side, size: number) {
  if (side === 0) s.stats.pMassLost += size; else s.stats.eMassLost += size;
}

function landOn(s: State, u: Unit) {
  const c = u.y * s.w + u.x;
  if (s.tiles[c] === T_CAT) {
    s.tiles[c] = T_FLOOR;
    if (u.size < RULES.maxSize) {
      u.size++;
      if (u.side === 0) s.stats.cats++;
      s.ev?.push({ t: 'grow', id: u.id, size: u.size });
    }
  }
}

function placePiece(s: State, side: Side, size: number, x: number, y: number, from: number) {
  const o = unitAt(s, x, y);
  if (o && o.side === side) {
    const total = o.size + size;
    if (total > RULES.maxSize) lose(s, side, total - RULES.maxSize);
    o.size = Math.min(RULES.maxSize, total);
    s.ev?.push({ t: 'merge', into: o.id, from: -1, size: o.size });
    return;
  }
  const u: Unit = { id: s.nextId++, side, size, x, y, acted: true, intent: -1 };
  s.units.push(u);
  s.ev?.push({ t: 'piece', id: u.id, from, to: y * s.w + x, size, side });
  landOn(s, u);
}

// 조각 하나를 dir 방향으로 dist칸 날린다
// 벽·판 밖: RULES.edge 'crush'면 깨짐, 'splat'이면 1 줄고 그 앞에 멈춤
// 상대 코어: RULES.unitHit 'crush'면 조각이 깨짐, 'chain'이면 그 앞에 멈추고 상대를 같은 방향으로 때림(연쇄)
function fly(s: State, side: Side, size: number, x: number, y: number, dir: number, dist: number, depth: number) {
  const from = y * s.w + x;
  for (let step = 0; step < dist; step++) {
    const nx = x + DX[dir], ny = y + DY[dir];
    if (!inb(s, nx, ny) || s.tiles[ny * s.w + nx] === T_WALL) {
      if (mod(s, side, 'tough')) break; // 질긴 막: 줄지 않고 그 앞에 멈춤
      if (side === 1) s.stats.crush++;
      if (RULES.edge === 'crush' || size <= 1) {
        lose(s, side, size);
        s.ev?.push({ t: 'gone', id: -1, at: y * s.w + x, why: 'crush', size, side, from, dir });
        return;
      }
      lose(s, side, 1);
      size--;
      break;
    }
    if (s.tiles[ny * s.w + nx] === T_PIT) {
      if (side === 1) s.stats.fall++;
      lose(s, side, size);
      s.ev?.push({ t: 'gone', id: -1, at: ny * s.w + nx, why: 'fall', size, side, from, dir });
      return;
    }
    const o = unitAt(s, nx, ny);
    if (o && o.side === side) { placePiece(s, side, size, nx, ny, from); return; }
    if (o) {
      if (RULES.unitHit === 'crush') {
        if (side === 1) s.stats.crush++;
        lose(s, side, size);
        s.ev?.push({ t: 'gone', id: -1, at: y * s.w + x, why: 'crush', size, side, from, dir });
        return;
      }
      placePiece(s, side, size, x, y, from);
      s.stats.chain++;
      s.ev?.push({ t: 'hit', src: -1, dst: o.id, dir });
      if (depth < 6) hit(s, o, dir, 1, depth + 1);
      return;
    }
    x = nx; y = ny;
  }
  placePiece(s, side, size, x, y, from);
}

// 코어 t가 dir 방향에서 맞음. dist = 조각이 날아가는 칸 수
export function hit(s: State, t: Unit, dir: number, dist: number, depth = 0) {
  if (t.size <= 1) {
    removeUnit(s, t);
    if (t.side === 1) s.stats.pop++;
    lose(s, t.side, 1);
    s.ev?.push({ t: 'gone', id: t.id, at: t.y * s.w + t.x, why: 'pop', size: 1, side: t.side });
    return;
  }
  const small = Math.floor(t.size / 2), big = t.size - small;
  removeUnit(s, t);
  if (t.side === 1) s.stats.splitHits++;
  s.ev?.push({ t: 'split', id: t.id, dir });
  const right = (dir + 1) % 4, left = (dir + 3) % 4;
  fly(s, t.side, big, t.x, t.y, right, dist, depth);
  // 진영 코어 수 상한: 넘치면 작은 조각은 증발
  if (count(s, t.side) >= RULES.maxUnits) {
    lose(s, t.side, small);
    s.ev?.push({ t: 'gone', id: -1, at: t.y * s.w + t.x, why: 'evap', size: small, side: t.side });
  } else fly(s, t.side, small, t.x, t.y, left, dist, depth);
}

// 이웃한 같은 편 코어를 합친다(합이 4 이하일 때만). 큰 쪽 자리로, 같으면 먼저 생긴 쪽
export function mergeAll(s: State) {
  let any = false;
  const shock: number[] = [];
  for (;;) {
    let done = true;
    const us = s.units.slice().sort((a, b) => a.id - b.id);
    outer: for (const a of us) {
      for (let d = 0; d < 4; d++) {
        const b = unitAt(s, a.x + DX[d], a.y + DY[d]);
        if (!b || b.side !== a.side || a.size + b.size > RULES.maxSize) continue;
        const host = a.size > b.size || (a.size === b.size && a.id < b.id) ? a : b;
        const gone = host === a ? b : a;
        host.size += gone.size; // 예고는 남는 쪽(host) 것만 유지, 흡수된 쪽 예고는 사라짐
        removeUnit(s, gone);
        if (host.side === 0) { s.stats.merges++; if (mod(s, 0, 'shock') && !shock.includes(host.id)) shock.push(host.id); }
        s.ev?.push({ t: 'merge', into: host.id, from: gone.id, size: host.size });
        done = false;
        any = true;
        break outer;
      }
    }
    if (done) {
      if (any) snap(s);
      // 합체 충격: 합쳐진 아군 옆 적을 바깥으로 한 번 때림
      let hitAny = false;
      for (const id of shock) {
        const h = byId(s, id); if (!h) continue;
        for (let d = 0; d < 4; d++) {
          const e = unitAt(s, h.x + DX[d], h.y + DY[d]);
          if (!e || e.side !== 1) continue;
          s.ev?.push({ t: 'hit', src: h.id, dst: e.id, dir: d });
          hit(s, e, d, 1); hitAny = true;
        }
      }
      if (hitAny) { snap(s); mergeAll(s); }
      return;
    }
  }
}

// 이동 가능한 칸(지금 칸 포함). 코어는 통과할 수 없다
export function reach(s: State, u: Unit): number[] {
  const out = [u.y * s.w + u.x];
  const seen = new Set(out);
  let front = out.slice();
  for (let r = 0, n = moveRange(u.size) + (u.size <= 2 ? mod(s, u.side, 'quick') : 0); r < n; r++) {
    const nf: number[] = [];
    for (const c of front) {
      const x = c % s.w, y = (c / s.w) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d], nc = ny * s.w + nx;
        if (!inb(s, nx, ny) || seen.has(nc) || !passable(s.tiles[nc]) || unitAt(s, nx, ny)) continue;
        seen.add(nc); nf.push(nc); out.push(nc);
      }
    }
    front = nf;
  }
  return out;
}

function splitOk(s: State, u: Unit, axis: 0 | 1): boolean {
  if (u.size < 2 || count(s, u.side) >= RULES.maxUnits) return false;
  const dirs = axis === 0 ? [1, 3] : [0, 2];
  for (const d of dirs) {
    const nx = u.x + DX[d], ny = u.y + DY[d];
    if (!inb(s, nx, ny) || !passable(s.tiles[ny * s.w + nx]) || unitAt(s, nx, ny)) return false;
  }
  return true;
}

export function legalActions(s: State): Action[] {
  const out: Action[] = [];
  if (s.result || s.actionsLeft <= 0) return [{ k: 'end' }];
  for (const u of s.units) {
    if (u.side !== 0 || u.acted) continue;
    const cells = reach(s, u);
    for (const c of cells) {
      const x = c % s.w, y = (c / s.w) | 0;
      if (c !== u.y * s.w + u.x) out.push({ k: 'act', id: u.id, to: c, atk: -1 });
      for (let d = 0; d < 4; d++) {
        const t = unitAt(s, x + DX[d], y + DY[d]);
        if (t && t.side === 1) out.push({ k: 'act', id: u.id, to: c, atk: d });
      }
    }
    if (splitOk(s, u, 0)) out.push({ k: 'split', id: u.id, axis: 0 });
    if (splitOk(s, u, 1)) out.push({ k: 'split', id: u.id, axis: 1 });
  }
  out.push({ k: 'end' });
  return out;
}

export function apply(s: State, a: Action): boolean {
  if (s.result) return false;
  if (a.k === 'end') { endTurn(s); return true; }
  const u = byId(s, a.id);
  if (!u || u.side !== 0 || u.acted || s.actionsLeft <= 0) return false;
  if (a.k === 'split') {
    if (!splitOk(s, u, a.axis)) return false;
    const small = Math.floor(u.size / 2), big = u.size - small;
    const [d1, d2] = a.axis === 0 ? [1, 3] : [2, 0];
    removeUnit(s, u);
    s.ev?.push({ t: 'split', id: u.id, dir: a.axis === 0 ? 0 : 1 });
    fly(s, 0, big, u.x, u.y, d1, 1, 0);
    fly(s, 0, small, u.x, u.y, d2, 1, 0);
    s.stats.selfSplits++;
    if (mod(s, 0, 'freesplit')) { snap(s); check(s); return true; } // 빠른 분열: 행동을 안 씀
  } else {
    if (a.to !== u.y * s.w + u.x) {
      if (!reach(s, u).includes(a.to)) return false;
      s.ev?.push({ t: 'move', id: u.id, path: [u.y * s.w + u.x, a.to] });
      u.x = a.to % s.w; u.y = (a.to / s.w) | 0;
      landOn(s, u);
    }
    u.acted = true;
    if (a.atk >= 0) {
      const t = unitAt(s, u.x + DX[a.atk], u.y + DY[a.atk]);
      if (t && t.side === 1) {
        s.ev?.push({ t: 'hit', src: u.id, dst: t.id, dir: a.atk });
        hit(s, t, a.atk, flyOf(s, u));
      }
    }
  }
  s.actionsLeft--;
  snap(s);
  check(s);
  return true;
}

function check(s: State) {
  if (s.result) return;
  if (count(s, 1) === 0) s.result = 1;
  else if (count(s, 0) === 0) s.result = 2;
}

// 적 하나가 이웃 플레이어를 때렸을 때의 가치(높을수록 노림). fly 규칙을 대충 따라 계산
function strikeValue(s: State, e: Unit, t: Unit, dir: number): number {
  if (t.size === 1) return 40;
  let v = 10 + t.size * 2;
  const dist = flyOf(s, e);
  const small = Math.floor(t.size / 2), big = t.size - small;
  for (const [sd, ps] of [[(dir + 1) % 4, big], [(dir + 3) % 4, small]]) {
    let x = t.x, y = t.y;
    for (let i = 0; i < dist; i++) {
      x += DX[sd]; y += DY[sd];
      if (!inb(s, x, y) || s.tiles[y * s.w + x] === T_WALL) { v += RULES.edge === 'crush' ? 12 * ps : 6; break; }
      if (s.tiles[y * s.w + x] === T_PIT) { v += 12 * ps; break; }
      const o = unitAt(s, x, y);
      if (o) {
        if (o.side === 0) v -= 6; // 같은 편(플레이어)에 붙어 다시 합쳐짐
        else v += RULES.unitHit === 'crush' ? 12 * ps : -8; // 적 쪽에 부딪힘
        break;
      }
    }
  }
  return v;
}

function bestStrike(s: State, e: Unit, x: number, y: number): { v: number; d: number } {
  let best = { v: 0, d: -1 };
  for (let d = 0; d < 4; d++) {
    const t = unitAt(s, x + DX[d], y + DY[d]);
    if (!t || t.side !== 0) continue;
    const v = strikeValue(s, e, t, d);
    if (v > best.v) best = { v, d };
  }
  return best;
}

// 플레이어 코어까지 거리(벽·구덩이 돌아서, 코어는 무시)
function distField(s: State): number[] {
  const f = new Array(s.w * s.h).fill(999);
  const q: number[] = [];
  for (const u of s.units) if (u.side === 0) { const c = u.y * s.w + u.x; f[c] = 0; q.push(c); }
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % s.w, y = (c / s.w) | 0;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d], nc = ny * s.w + nx;
      if (!inb(s, nx, ny) || f[nc] <= f[c] + 1 || !passable(s.tiles[nc])) continue;
      f[nc] = f[c] + 1; q.push(nc);
    }
  }
  return f;
}

function enemyMove(s: State) {
  const ids = s.units.filter((u) => u.side === 1).map((u) => u.id).sort((a, b) => a - b);
  for (const id of ids) {
    const e = byId(s, id);
    if (!e || s.result) continue;
    const f = distField(s);
    let best = -1e9, bestC = e.y * s.w + e.x;
    for (const c of reach(s, e)) {
      const x = c % s.w, y = (c / s.w) | 0;
      const st = bestStrike(s, e, x, y);
      // 붙을 수 있으면 때릴 가치, 아니면 가까이. 구덩이 옆은 살짝 피한다
      let v = st.d >= 0 ? 100 + st.v : -f[c] * 10;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (!inb(s, nx, ny) || s.tiles[ny * s.w + nx] === T_PIT) v -= 2;
      }
      v += rngNext(s) * 0.5;
      if (v > best) { best = v; bestC = c; }
    }
    if (bestC !== e.y * s.w + e.x) {
      s.ev?.push({ t: 'move', id: e.id, path: [e.y * s.w + e.x, bestC] });
      e.x = bestC % s.w; e.y = (bestC / s.w) | 0;
      landOn(s, e);
      snap(s);
    }
    if (RULES.enemyMode === 'live') {
      const st = bestStrike(s, e, e.x, e.y);
      if (st.d >= 0) {
        const t = unitAt(s, e.x + DX[st.d], e.y + DY[st.d])!;
        s.ev?.push({ t: 'hit', src: e.id, dst: t.id, dir: st.d });
        hit(s, t, st.d, flyOf(s, e));
        snap(s);
        check(s);
      }
    }
  }
}

export function telegraph(s: State) {
  for (const e of s.units) {
    if (e.side !== 1) continue;
    if (RULES.enemyMode !== 'telegraph') { e.intent = -1; continue; }
    e.intent = bestStrike(s, e, e.x, e.y).d;
    if (e.intent >= 0) s.ev?.push({ t: 'intent', id: e.id, dir: e.intent });
  }
}

// 적이 예고한 칸을 때린다(턴 끝 앞부분). 미리보기와 봇이 따로 쓴다
export function resolveIntents(s: State) {
  mergeAll(s);
  check(s);
  if (s.result) return;
  s.ev?.push({ t: 'phase', p: 'resolve' });
  const ids = s.units.filter((u) => u.side === 1 && u.intent >= 0).map((u) => u.id).sort((a, b) => a - b);
  for (const id of ids) {
    const e = byId(s, id);
    if (!e || e.intent < 0) continue;
    const t = unitAt(s, e.x + DX[e.intent], e.y + DY[e.intent]);
    const dir = e.intent;
    e.intent = -1;
    if (!t) continue;
    if (t.side === 1) s.stats.ff++;
    s.ev?.push({ t: 'hit', src: e.id, dst: t.id, dir });
    hit(s, t, dir, flyOf(s, e));
    snap(s);
  }
  mergeAll(s);
  check(s);
}

export function endTurn(s: State) {
  resolveIntents(s);
  if (s.result) return;
  s.ev?.push({ t: 'phase', p: 'enemy' });
  if (!(s.turn === 1 && mod(s, 0, 'ambush'))) enemyMove(s); // 기습: 첫 턴 적이 가만히
  mergeAll(s);
  check(s);
  if (s.result) return;
  if (RULES.enemyMode === 'telegraph') telegraph(s);
  for (const u of s.units) u.acted = false;
  s.turn++;
  s.actionsLeft = actionsOf(s);
  if (s.turn > RULES.maxTurns) s.result = 2;
  s.ev?.push({ t: 'phase', p: 'player' });
}

// 퍼즐 모드: 적 차례 없음. 한 수 = 행동 하나. 수마다 바로 합체하고, 모든 코어가 다시 움직일 수 있다
export function puzzleApply(s: State, a: Action): boolean {
  if (a.k === 'end') return false;
  s.actionsLeft = 99;
  for (const u of s.units) u.acted = false;
  if (!apply(s, a)) return false;
  mergeAll(s);
  check(s);
  for (const u of s.units) u.acted = false;
  s.turn++;
  return true;
}
