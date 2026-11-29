// 저장: localStorage 'boomarc.v1'(키는 절대 바꾸지 않음). 안의 v 숫자로 판 올림, JSON 백업과 복구
import { DEFAULT_LOADOUT } from '../data/items';
import { todayStr } from './rng';

export const SAVE_KEY = 'boomarc.v1';
export const SAVE_VERSION = 2;

export interface QuestState { id: string; base: number; claimed: boolean }
export interface ExpeditionState {
  floor: number; asc: number; seed: number; tank: string; cards: string[]; hp: number; gold: number;
  choices: string[] | null; shop: string[] | null; done: boolean; lost: boolean;
}
export interface SaveData {
  v: number;
  lang: 'ko' | 'en' | null;
  tutorialDone: boolean;
  gold: number;
  xp: number; level: number;
  passXp: number; passClaimed: number;
  tanksOwned: string[]; selTank: string;
  loadout: string[]; itemsOwned: string[];
  mastery: Record<string, { xp: number; trait: number; }>;
  skinsOwned: string[]; skinSel: Record<string, string>;
  trailsOwned: string[]; trailSel: string;
  titlesOwned: string[]; titleSel: string;
  stages: Record<string, boolean[]>;
  stats: Record<string, number>;
  achClaimed: string[];
  qDay: string; qDaily: QuestState[]; qWeek: string; qWeekly: QuestState[];
  dailyBest: Record<string, number>; dailyLast: string; dailyStreak: number;
  exp: ExpeditionState | null;
  ascUnlocked: number;
  cardsSeen: string[]; bossesBeaten: string[];
  settings: { turnTime: number; master: number; sfx: number; music: number; shake: boolean; guide: boolean };
  lastPlay: string;
  matches: number;
}

export function freshSave(): SaveData {
  return {
    v: SAVE_VERSION, lang: null, tutorialDone: false, gold: 300, xp: 0, level: 1, passXp: 0, passClaimed: 0,
    tanksOwned: ['vulcan', 'swarm'], selTank: 'vulcan', loadout: [...DEFAULT_LOADOUT], itemsOwned: [...DEFAULT_LOADOUT],
    mastery: {}, skinsOwned: [], skinSel: {}, trailsOwned: ['basic'], trailSel: 'basic', titlesOwned: [], titleSel: '',
    stages: {}, stats: {}, achClaimed: [], qDay: '', qDaily: [], qWeek: '', qWeekly: [],
    dailyBest: {}, dailyLast: '', dailyStreak: 0, exp: null, ascUnlocked: 0, cardsSeen: [], bossesBeaten: [],
    settings: { turnTime: 20, master: 0.8, sfx: 0.9, music: 0.55, shake: true, guide: true }, lastPlay: todayStr(), matches: 0,
  };
}

/** 예전 판 저장을 현재 판으로 올린다(빠진 칸은 기본값, 타입이 다르면 기본값) */
export function migrate(raw: unknown): SaveData {
  const base = freshSave();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  const out = { ...base } as Record<string, unknown>;
  for (const k of Object.keys(base)) {
    const bv = (base as unknown as Record<string, unknown>)[k];
    const rv = r[k];
    if (rv === undefined || rv === null) { if (k === 'lang' || k === 'exp') out[k] = rv ?? null; continue; }
    if (Array.isArray(bv)) out[k] = Array.isArray(rv) ? rv : bv;
    else if (typeof bv === 'object' && bv !== null) out[k] = typeof rv === 'object' && !Array.isArray(rv) ? { ...(bv as object), ...(rv as object) } : bv;
    else if (bv === null) out[k] = rv;
    else out[k] = typeof rv === typeof bv ? rv : bv;
  }
  const s = out as unknown as SaveData;
  // v1 → v2: 탱크 숙련 구조(숫자 → 객체)
  for (const [k, m] of Object.entries(s.mastery)) if (typeof m === 'number') s.mastery[k] = { xp: m as unknown as number, trait: -1 };
  if (!s.tanksOwned.includes('vulcan')) s.tanksOwned.unshift('vulcan');
  if (!s.tanksOwned.includes(s.selTank)) s.selTank = 'vulcan';
  s.loadout = s.loadout.filter((x) => s.itemsOwned.includes(x)).slice(0, 4);
  while (s.loadout.length < 4) { const f = s.itemsOwned.find((x) => !s.loadout.includes(x)); if (!f) break; s.loadout.push(f); }
  if (s.exp && (typeof s.exp !== 'object' || typeof s.exp.floor !== 'number')) s.exp = null;
  s.gold = Math.max(0, Math.floor(Number.isFinite(s.gold) ? s.gold : 0));
  s.v = SAVE_VERSION;
  return s;
}

export function loadSave(): SaveData {
  try {
    const txt = localStorage.getItem(SAVE_KEY);
    if (!txt) return freshSave();
    return migrate(JSON.parse(txt));
  } catch {
    // 깨진 저장은 예비 칸에서 복구 시도
    try { const b = localStorage.getItem(SAVE_KEY + '.bak'); if (b) return migrate(JSON.parse(b)); } catch { /* 없음 */ }
    return freshSave();
  }
}

let lastWrite = 0;
export function writeSave(s: SaveData) {
  try {
    const txt = JSON.stringify(s);
    localStorage.setItem(SAVE_KEY, txt);
    const now = Date.now();
    if (now - lastWrite > 60000) { localStorage.setItem(SAVE_KEY + '.bak', txt); lastWrite = now; }
  } catch { /* 저장 공간 없음: 게임은 계속 */ }
}

export function exportSave(s: SaveData): string { return btoa(unescape(encodeURIComponent(JSON.stringify(s)))); }
export function importSave(code: string): SaveData | null {
  try { const txt = decodeURIComponent(escape(atob(code.trim()))); return migrate(JSON.parse(txt)); } catch { return null; }
}
