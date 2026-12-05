// 변이: 섬을 깰 때마다 아군 변이 3개 중 1개 고름(런 동안 유지), 3섬부터 섬마다 적 변이 1개
import type { Key } from '../core/i18n';

export interface Mut { id: string; name: Key; desc: Key; minIsland?: number; max?: number }

// 아군 변이. 값은 rules.ts mod(s, 0, id)로 읽는다
export const ALLY: Mut[] = [
  { id: 'fly', name: 'mFly', desc: 'mFlyD', max: 2 },
  { id: 'tough', name: 'mTough', desc: 'mToughD', max: 1 },
  { id: 'quick', name: 'mQuick', desc: 'mQuickD', max: 1 },
  { id: 'heavy', name: 'mHeavy', desc: 'mHeavyD', max: 1 },
  { id: 'shock', name: 'mShock', desc: 'mShockD', max: 1 },
  { id: 'freesplit', name: 'mSplit', desc: 'mSplitD', max: 1 },
  { id: 'ambush', name: 'mAmbush', desc: 'mAmbushD', max: 1 },
  { id: 'hands', name: 'mHands', desc: 'mHandsD', minIsland: 4, max: 1 },
];

// 적 변이(3섬부터)
export const ENEMY: Mut[] = [
  { id: 'tough', name: 'eTough', desc: 'eToughD' },
  { id: 'quick', name: 'eQuick', desc: 'eQuickD' },
  { id: 'heavy', name: 'eHeavy', desc: 'eHeavyD' },
  { id: 'cats', name: 'eCats', desc: 'eCatsD' },
];

function rnd(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0; return s / 4294967296; };
}

// 다음 섬(island)에 들어가기 전 고를 아군 변이 3개
export function offer(seed: number, island: number, have: Record<string, number>): Mut[] {
  const r = rnd(seed * 31 + island * 977);
  const pool = ALLY.filter((m) => (m.minIsland ?? 0) <= island && (have[m.id] ?? 0) < (m.max ?? 9));
  const out: Mut[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}

// 이 섬의 적 변이(없으면 null)
export function enemyMut(seed: number, island: number): Mut | null {
  if (island < 3) return null;
  const r = rnd(seed * 17 + island * 7919);
  return ENEMY[Math.floor(r() * ENEMY.length)];
}

// 런 변이 → 섬 State.mods
export function modsFor(ally: Record<string, number>, enemy: Mut | null): Record<string, number> {
  const m: Record<string, number> = {};
  for (const [k, v] of Object.entries(ally)) if (v) m['p.' + k] = v;
  if (enemy && enemy.id !== 'cats') m['e.' + enemy.id] = 1;
  return m;
}
