// 저장: localStorage 'slimesplit.v1' (키를 바꾸지 않는다). 실패해도 게임은 계속된다
import type { State } from '../sim/rules';

export interface RunSave { seed: number; island: number; roster: number[]; turns: number; state: State; muts?: Record<string, number>; offer?: string[] | null }
export interface Save { v: 1; run: RunSave | null; best: number; clears: number; runs: number; pz?: number[]; daily?: { day: number; stars: number; streak: number } } // pz: 퍼즐별 별 수, daily: 오늘의 퍼즐(날짜 번호, 별, 연속 일수)

const KEY = 'slimesplit.v1';
const fresh = (): Save => ({ v: 1, run: null, best: 0, clears: 0, runs: 0 });

export function load(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const d = JSON.parse(raw);
    if (!d || d.v !== 1) return fresh();
    return { ...fresh(), ...d };
  } catch { return fresh(); }
}

export function store(s: Save) {
  try {
    const copy: Save = { ...s, run: s.run ? { ...s.run, state: { ...s.run.state, ev: null } } : null };
    localStorage.setItem(KEY, JSON.stringify(copy));
  } catch { /* 저장 공간이 없거나 막힘: 무시 */ }
}
