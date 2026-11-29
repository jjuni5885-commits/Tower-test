import type { Mods } from '../data/types';

export function emptyMods(): Mods {
  return {
    dmg: 0, radius: 0, terrain: 0, hp: 0, armor: 0, gauge: 0, delay: 0, fuel: 0, crit: 0, critMul: 0, highAngle: 0, direct: 0,
    windDmg: 0, burnCrit: 0, frozenDmg: 0, lifesteal: 0, killHeal: 0, craterShield: 0, bungeeTurn: 0, apexSplit: 0, splitFire: 0,
    fireOnHit: 0, freezeChance: 0, extraShell: 0, bounceAdd: 0, regen: 0, startShield: 0, lowHpDmg: 0, thorns: 0, distDmg: 0,
    knock: 0, firstStrike: 0, goldGain: 0, itemCharge: 0, ssStart: 0, homing: 0, poison: 0, shieldBreak: 0, supplyBonus: 0,
  };
}

/** 보정치를 더한다. 비율 항목은 과하게 쌓이지 않게 상한을 둔다 */
export function addMods(a: Mods, b: Partial<Mods> | undefined): Mods {
  if (!b) return a;
  for (const k in b) {
    const key = k as keyof Mods;
    const v = b[key];
    if (typeof v === 'number' && Number.isFinite(v)) a[key] += v;
  }
  return a;
}

export function capMods(m: Mods): Mods {
  m.armor = Math.min(m.armor, 0.6);
  m.delay = Math.min(m.delay, 0.5);
  m.crit = Math.min(m.crit, 0.75);
  m.freezeChance = Math.min(m.freezeChance, 0.6);
  m.lifesteal = Math.min(m.lifesteal, 0.5);
  m.hp = Math.max(-0.5, m.hp);
  m.apexSplit = Math.min(m.apexSplit, 10);
  m.extraShell = Math.min(m.extraShell, 3);
  m.bounceAdd = Math.min(m.bounceAdd, 5);
  m.dmg = Math.min(m.dmg, 3);
  m.radius = Math.min(m.radius, 1.5);
  m.terrain = Math.min(m.terrain, 2);
  m.homing = Math.min(m.homing, 1.5);
  m.regen = Math.min(m.regen, 0.1);
  m.thorns = Math.min(m.thorns, 0.8);
  return m;
}
