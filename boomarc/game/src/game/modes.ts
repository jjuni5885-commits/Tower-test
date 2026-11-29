// 모드별 전투 설정 만들기(캠페인, 원정, 일일 작전, 아레나, 튜토리얼)
import type { MatchConfig, UnitSpec } from '../sim/match';
import type { StageDef, Mods } from '../data/types';
import { MAP_BY_ID, MAPS } from '../data/maps';
import { TANKS } from '../data/tanks';
import { BOSSES } from '../data/bosses';
import { DAILY_RULES, type DailyRule } from '../data/progress';
import { Rng, hashStr } from '../core/rng';

export function buildStageConfig(s: StageDef, tank: string, items: string[], mods: Partial<Mods>[], turnTime = 20): MatchConfig {
  const units: UnitSpec[] = [{ team: 0, tank, ai: -1, items, mods }];
  for (const a of s.allies ?? []) units.push({ team: 0, tank: a.tank, ai: a.ai, hpMul: a.hp });
  for (const e of s.enemies) {
    if (e.boss) units.push({ team: 1, boss: e.boss, ai: e.ai });
    else units.push({ team: 1, tank: e.tank, ai: e.ai, hpMul: e.hp ?? 1, elite: (e.hp ?? 1) >= 2, items: e.ai >= 2 ? ['repair', 'barrier'] : [] });
  }
  if (s.obj.type === 'supply') for (let i = 0; i < s.obj.n; i++) units.push({ team: 1, ai: 0, cache: true });
  if (MAP_BY_ID[s.map]?.turrets) for (let i = 0; i < 2; i++) units.push({ team: 1, ai: Math.min(3, s.ch - 3), turret: true });
  return { map: s.map, seed: s.seed, units, obj: s.obj, turnTime, mode: 'campaign', sdStart: s.obj.type === 'survive' ? 99 : undefined };
}

export function tutorialConfig(): MatchConfig {
  return {
    map: 'sky', seed: 77, mode: 'tutorial', turnTime: 99, tutorial: true, obj: { type: 'destroy' },
    units: [
      { team: 0, tank: 'vulcan', ai: -1, items: [] },
      { team: 1, tank: 'swarm', ai: 0, hpMul: 0.35, name: 'Dummy' },
    ],
    sdStart: 99,
  };
}

// ---------- 일일 특수 작전 ----------
export interface DailyOp { date: string; map: string; rules: DailyRule[]; enemies: string[]; seed: number }
export function dailyOp(date: string): DailyOp {
  const seed = hashStr('boomarc-daily-' + date);
  const r = new Rng(seed);
  const map = r.pick(MAPS.filter((m) => m.id !== 'citadel')).id;
  const rules = r.shuffle([...DAILY_RULES]).slice(0, 1 + (r.next() < 0.4 ? 1 : 0));
  const enemies = [r.pick(TANKS).id, r.pick(TANKS).id];
  return { date, map, rules, enemies, seed };
}
export function dailyConfig(op: DailyOp, tank: string, items: string[], turnTime = 20): MatchConfig {
  const rule: DailyRule = op.rules.reduce<DailyRule>((acc, x) => ({
    ...acc, ...x, id: acc.id + '+' + x.id, mods: { ...(acc.mods ?? {}), ...(x.mods ?? {}) },
  }), { id: 'daily', name: { ko: '', en: '' }, desc: { ko: '', en: '' } });
  return {
    map: op.map, seed: op.seed, rule, mode: 'daily', turnTime, obj: { type: 'destroy' },
    units: [{ team: 0, tank, ai: -1, items }, { team: 1, tank: op.enemies[0], ai: 2 }, { team: 1, tank: op.enemies[1], ai: 1, hpMul: 0.8 }],
  };
}

// ---------- 원정(로그라이크) ----------
export type NodeKind = 'fight' | 'elite' | 'shop' | 'rest' | 'boss';
export const EXP_FLOORS: NodeKind[] = ['fight', 'fight', 'elite', 'shop', 'fight', 'elite', 'rest', 'fight', 'elite', 'boss'];

export function expeditionConfig(floor: number, asc: number, seed: number, tank: string, items: string[], mods: Partial<Mods>[], hpLeft: number, turnTime = 20): MatchConfig {
  const r = new Rng(seed + floor * 101);
  const kind = EXP_FLOORS[floor] ?? 'fight';
  const map = kind === 'boss' ? 'citadel' : r.pick(MAPS.filter((m) => m.id !== 'citadel')).id;
  const lvl = Math.min(3, Math.floor(floor / 3) + (asc >= 3 ? 1 : 0));
  const units: UnitSpec[] = [{ team: 0, tank, ai: -1, items, mods, hpMul: hpLeft }];
  if (kind === 'boss') units.push({ team: 1, boss: BOSSES[(seed + asc) % BOSSES.length].id, ai: Math.min(3, 1 + Math.floor(asc / 3)), hpMul: 0.75 + asc * 0.05 });
  else if (kind === 'elite') units.push({ team: 1, tank: r.pick(TANKS).id, ai: lvl, hpMul: 1.7 + floor * 0.06, elite: true, items: ['repair'] });
  else {
    const n = floor < 2 ? 1 : 2;
    for (let i = 0; i < n; i++) units.push({ team: 1, tank: r.pick(TANKS).id, ai: Math.max(0, lvl - i), hpMul: 0.75 + floor * 0.06 });
  }
  return { map, seed: seed + floor * 7919, units, obj: kind === 'boss' ? { type: 'boss' } : { type: 'destroy' }, turnTime, mode: 'expedition', ascension: asc };
}

// ---------- 아레나 ----------
export interface ArenaSetup { mode: '1v1' | '2v2' | 'ffa' | 'hotseat'; map: string; ai: number; tank: string; tank2: string; items: string[] }
export function arenaConfig(a: ArenaSetup, seed: number, turnTime = 20): MatchConfig {
  const r = new Rng(seed);
  const foe = () => r.pick(TANKS).id;
  let units: UnitSpec[];
  switch (a.mode) {
    case '1v1': units = [{ team: 0, tank: a.tank, ai: -1, items: a.items }, { team: 1, tank: foe(), ai: a.ai, items: ['repair', 'barrier'] }]; break;
    case '2v2': units = [{ team: 0, tank: a.tank, ai: -1, items: a.items }, { team: 0, tank: foe(), ai: a.ai, name: 'Ally' }, { team: 1, tank: foe(), ai: a.ai }, { team: 1, tank: foe(), ai: a.ai }]; break;
    case 'ffa': units = [{ team: 0, tank: a.tank, ai: -1, items: a.items }, { team: 1, tank: foe(), ai: a.ai }, { team: 2, tank: foe(), ai: a.ai }, { team: 3, tank: foe(), ai: a.ai }]; break;
    case 'hotseat': units = [{ team: 0, tank: a.tank, ai: -1, player: 1, items: a.items }, { team: 1, tank: a.tank2, ai: -1, player: 2, items: a.items }]; break;
  }
  return { map: a.map, seed, units, obj: { type: 'destroy' }, turnTime, mode: 'arena' };
}
