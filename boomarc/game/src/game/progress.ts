// 성장: 경기 보상, 계정 레벨, 마스터리 패스, 탱크 숙련, 퀘스트, 업적, 해금
import type { SaveData, QuestState } from '../core/save';
import type { Stats, Match } from '../sim/match';
import { PASS, PASS_XP_PER_TIER, MASTERY_XP, LEVEL_XP, QUESTS, ACHIEVEMENTS } from '../data/progress';
import { TANKS, TANK_BY_ID } from '../data/tanks';
import { STAGES } from '../data/campaign';
import { CARDS } from '../data/cards';
import { Rng, hashStr, todayStr } from '../core/rng';
import type { Reward } from '../data/types';

export interface MatchReward {
  xp: number; gold: number; passXp: number; masteryXp: number;
  stars: boolean[] | null; newStars: number;
  levelUp: boolean; masteryUp: number; passTiers: number[]; unlocks: string[];
  achievements: string[]; lines: { label: [string, string]; xp: number; gold: number }[];
  questsDone: string[];
}

export function masteryLevel(xp: number): number { let lv = 1; for (let i = 0; i < MASTERY_XP.length; i++) if (xp >= MASTERY_XP[i]) lv = i + 1; return Math.min(10, lv); }
export function masteryProgress(xp: number): number { const lv = masteryLevel(xp); if (lv >= 10) return 1; const a = MASTERY_XP[lv - 1], b = MASTERY_XP[lv]; return (xp - a) / (b - a); }
export function passTier(s: SaveData): number { return Math.min(30, Math.floor(s.passXp / PASS_XP_PER_TIER)); }

export function weekStr(): string {
  const d = new Date(); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day);
  return 'W' + todayStr(0).slice(0, 4) + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

export function ensureQuests(s: SaveData) {
  const today = todayStr();
  if (s.qDay !== today) {
    const r = new Rng(hashStr('q' + today));
    const pool = QUESTS.filter((q) => q.kind === 'daily');
    s.qDaily = r.shuffle([...pool]).slice(0, 3).map((q) => ({ id: q.id, base: s.stats[q.stat] ?? 0, claimed: false }));
    s.qDay = today;
  }
  const wk = weekStr();
  if (s.qWeek !== wk) {
    const r = new Rng(hashStr('w' + wk));
    const pool = QUESTS.filter((q) => q.kind === 'weekly');
    s.qWeekly = r.shuffle([...pool]).slice(0, 3).map((q) => ({ id: q.id, base: s.stats[q.stat] ?? 0, claimed: false }));
    s.qWeek = wk;
  }
}

export function questProgress(s: SaveData, q: QuestState): { cur: number; n: number; done: boolean } {
  const d = QUESTS.find((x) => x.id === q.id)!;
  const cur = Math.max(0, (s.stats[d.stat] ?? 0) - q.base);
  return { cur: Math.min(cur, d.n), n: d.n, done: cur >= d.n };
}

export function claimQuest(s: SaveData, q: QuestState): boolean {
  const p = questProgress(s, q);
  if (!p.done || q.claimed) return false;
  const d = QUESTS.find((x) => x.id === q.id)!;
  q.claimed = true; s.gold += d.gold; addXp(s, d.xp); s.passXp += d.xp;
  return true;
}

export function addXp(s: SaveData, xp: number): boolean {
  s.xp += xp; let up = false;
  while (s.xp >= LEVEL_XP(s.level)) { s.xp -= LEVEL_XP(s.level); s.level++; up = true; }
  return up;
}

export function stat(s: SaveData, k: string, n = 1) { s.stats[k] = (s.stats[k] ?? 0) + n; }

export function totalStars(s: SaveData): number { return Object.values(s.stages).reduce((a, b) => a + b.filter(Boolean).length, 0); }
export function chaptersCleared(s: SaveData): number { let n = 0; for (let ch = 1; ch <= 6; ch++) if (s.stages[`c${ch}s5`]?.[0]) n = ch; return n; }
export function stageUnlocked(s: SaveData, id: string): boolean {
  const i = STAGES.findIndex((x) => x.id === id);
  if (i <= 0) return true;
  return !!s.stages[STAGES[i - 1].id]?.[0];
}
export function nextStage(s: SaveData) { return STAGES.find((x) => !s.stages[x.id]?.[0]) ?? STAGES[STAGES.length - 1]; }

/** 해금 확인(패스 티어, 스테이지 클리어) */
export function applyUnlocks(s: SaveData): string[] {
  const out: string[] = [];
  const tier = passTier(s);
  while (s.passClaimed < tier) {
    s.passClaimed++;
    const r = PASS[s.passClaimed - 1]?.reward;
    if (r) out.push(grant(s, r));
  }
  for (const t of TANKS) {
    if (s.tanksOwned.includes(t.id)) continue;
    if (t.unlock.kind === 'stage' && s.stages[t.unlock.stage]?.[0]) { s.tanksOwned.push(t.id); out.push('tank:' + t.id); }
  }
  // 통계 기반 업적용 값 갱신
  s.stats.tanksOwned = s.tanksOwned.length;
  s.stats.stars = totalStars(s);
  s.stats.chapters = chaptersCleared(s);
  s.stats.cardsSeen = s.cardsSeen.length;
  s.stats.bossKinds = s.bossesBeaten.length;
  s.stats.maxMastery = Math.max(0, ...Object.values(s.mastery).map((m) => masteryLevel(m.xp)));
  return out;
}

export function grant(s: SaveData, r: Reward): string {
  switch (r.kind) {
    case 'gold': s.gold += r.n; return 'gold:' + r.n;
    case 'tank': if (!s.tanksOwned.includes(r.id)) s.tanksOwned.push(r.id); return 'tank:' + r.id;
    case 'skin': if (!s.skinsOwned.includes(r.id)) s.skinsOwned.push(r.id); return 'skin:' + r.id;
    case 'trail': if (!s.trailsOwned.includes(r.id)) s.trailsOwned.push(r.id); return 'trail:' + r.id;
    case 'title': if (!s.titlesOwned.includes(r.id)) s.titlesOwned.push(r.id); if (!s.titleSel) s.titleSel = r.id; return 'title:' + r.id;
    case 'item': if (!s.itemsOwned.includes(r.id)) s.itemsOwned.push(r.id); return 'item:' + r.id;
  }
}

export function checkAchievements(s: SaveData): string[] {
  const out: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (s.achClaimed.includes(a.id)) continue;
    if ((s.stats[a.stat] ?? 0) >= a.n) { s.achClaimed.push(a.id); s.gold += 100; out.push(a.id); }
  }
  return out;
}

/** 경기 끝: 승패와 무관하게 경험치, 골드, 숙련, 패스가 오른다 */
export function settleMatch(s: SaveData, m: Match, ctx: { mode: string; stageId?: string; tank: string; win: boolean; dailyScore?: number }): MatchReward {
  const me = m.units.find((u) => u.ai < 0 && u.team === 0) ?? m.units[0];
  const st: Stats = m.stats[me.id];
  const lines: MatchReward['lines'] = [];
  const line = (ko: string, en: string, xp: number, gold: number) => { if (xp || gold) lines.push({ label: [ko, en], xp: Math.round(xp), gold: Math.round(gold) }); };
  line('전투 참가', 'Battle', 40, 25);
  line(`피해 ${st.damage}`, `Damage ${st.damage}`, st.damage / 40, st.damage / 60);
  if (st.terrain > 0) line('지형 파괴', 'Terrain wrecked', Math.min(40, st.terrain / 2500), Math.min(30, st.terrain / 4000));
  if (st.highAngle) line(`고각샷 x${st.highAngle}`, `High angle x${st.highAngle}`, st.highAngle * 15, st.highAngle * 10);
  if (st.bungee) line(`번지 킬 x${st.bungee}`, `Bungee kill x${st.bungee}`, st.bungee * 30, st.bungee * 20);
  if (st.direct) line(`직격 x${st.direct}`, `Direct hit x${st.direct}`, st.direct * 10, st.direct * 6);
  if (st.trick) line(`트릭샷 x${st.trick}`, `Trick shot x${st.trick}`, st.trick * 12, st.trick * 8);
  if (st.kills) line(`격파 x${st.kills}`, `Kills x${st.kills}`, st.kills * 25, st.kills * 20);
  if (st.shots > 0) { const acc = st.hits / st.shots; if (acc >= 0.4) line(`명중률 ${Math.round(acc * 100)}%`, `Accuracy ${Math.round(acc * 100)}%`, 20, 15); }
  if (ctx.win) line('승리', 'Victory', 60, 50);
  let stars: boolean[] | null = null, newStars = 0;
  if (ctx.mode === 'campaign' && ctx.stageId) {
    const sd = STAGES.find((x) => x.id === ctx.stageId)!;
    const hpPct = (me.hp / me.maxHp) * 100;
    stars = sd.stars.map((r) => {
      if (!ctx.win) return false;
      switch (r.type) {
        case 'win': return true;
        case 'turns': return m.playerTurns <= r.n;
        case 'hp': return me.alive && hpPct >= r.pct;
        case 'highAngle': return st.highAngle > 0;
        case 'bungee': return st.bungee > 0;
        case 'noItem': return st.itemsUsed === 0;
        case 'direct': return st.direct >= r.n;
      }
    });
    const old = s.stages[sd.id] ?? [false, false, false];
    const merged = old.map((v, i) => v || stars![i]);
    newStars = merged.filter(Boolean).length - old.filter(Boolean).length;
    if (ctx.win && !old[0]) line('첫 클리어', 'First clear', sd.xp, sd.gold);
    if (newStars > 0) line(`새 별 x${newStars}`, `New stars x${newStars}`, newStars * 20, newStars * 30);
    s.stages[sd.id] = merged;
    if (ctx.win) { stat(s, 'stagesWon'); if (sd.enemies.some((e) => e.boss)) { stat(s, 'bosses'); const b = sd.enemies.find((e) => e.boss)!.boss!; if (!s.bossesBeaten.includes(b)) s.bossesBeaten.push(b); } }
  }
  if (ctx.mode === 'expedition' && ctx.win) stat(s, 'expWins');
  if (ctx.mode === 'daily') stat(s, 'dailyOps');
  const goldMul = 1 + me.mods.goldGain;
  let xp = lines.reduce((a, l) => a + l.xp, 0), gold = Math.round(lines.reduce((a, l) => a + l.gold, 0) * goldMul);
  xp = Math.round(xp);
  // 기록
  stat(s, 'battles'); if (ctx.win) stat(s, 'wins');
  stat(s, 'damage', st.damage); stat(s, 'terrain', st.terrain); stat(s, 'highAngle', st.highAngle); stat(s, 'bungee', st.bungee);
  stat(s, 'direct', st.direct); stat(s, 'trick', st.trick); stat(s, 'double', st.double); stat(s, 'kills', st.kills); stat(s, 'ults', st.ults); stat(s, 'crates', st.crates);
  if (ctx.mode === 'arena' && m.units.filter((u) => u.ai < 0).length > 1) stat(s, 'hotseat');
  s.matches++;
  s.gold += gold;
  const levelUp = addXp(s, xp);
  const ms = s.mastery[ctx.tank] ?? { xp: 0, trait: -1 };
  const before = masteryLevel(ms.xp);
  ms.xp += xp; s.mastery[ctx.tank] = ms;
  const after = masteryLevel(ms.xp);
  const tierBefore = passTier(s);
  s.passXp += xp;
  const tierAfter = passTier(s);
  const unlocks = applyUnlocks(s);
  const passTiers: number[] = []; for (let t = tierBefore + 1; t <= tierAfter; t++) passTiers.push(t);
  const questsDone: string[] = [];
  ensureQuests(s);
  for (const q of [...s.qDaily, ...s.qWeekly]) if (!q.claimed && questProgress(s, q).done) questsDone.push(q.id);
  const achievements = checkAchievements(s);
  return { xp, gold, passXp: xp, masteryXp: xp, stars, newStars, levelUp, masteryUp: after > before ? after : 0, passTiers, unlocks, achievements, lines, questsDone };
}

/** "다음 보상까지 N판" 계산 */
export function nextRewardHint(s: SaveData, lastXp: number): { tier: number; reward: Reward; games: number; k: number } | null {
  const tier = passTier(s);
  if (tier >= 30) return null;
  const need = (tier + 1) * PASS_XP_PER_TIER - s.passXp;
  const per = Math.max(60, lastXp || 150);
  return { tier: tier + 1, reward: PASS[tier].reward, games: Math.max(1, Math.ceil(need / per)), k: (s.passXp % PASS_XP_PER_TIER) / PASS_XP_PER_TIER };
}

export function codexPercent(s: SaveData) {
  const tanks = s.tanksOwned.length / TANKS.length;
  const bosses = s.bossesBeaten.length / 6;
  const cards = s.cardsSeen.length / CARDS.length;
  const ach = s.achClaimed.length / ACHIEVEMENTS.length;
  return { tanks, bosses, cards, ach, total: (tanks + bosses + cards + ach) / 4 };
}

export function tankName(id: string) { return TANK_BY_ID[id]?.name; }

/** 진행 숫자 표시(지형 픽셀처럼 큰 수는 퍼센트로) */
export function progText(cur: number, n: number) { return n >= 10000 ? `${Math.floor((cur / n) * 100)}%` : `${cur}/${n}`; }
