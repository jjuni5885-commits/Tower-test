// 시뮬레이션용 플레이어 봇. 규칙 균형(이기는 수가 하나로 굳는지)을 숫자로 보려고 쓴다
import { State, Action, clone, apply, legalActions, endTurn, mass, count, Stats, Side } from './rules';

export type Bot = (s: State) => Action[]; // 이번 턴에 할 행동들(마지막은 end)

export interface Weights { pMass: number; eMass: number; pCount: number; eCount: number; big: number; approach: number }
export const W_BALANCED: Weights = { pMass: 30, eMass: 40, pCount: 2, eCount: 6, big: 0, approach: 1 };
export const W_CLUMP: Weights = { pMass: 30, eMass: 40, pCount: -8, eCount: 6, big: 12, approach: 1 };
export const W_SPREAD: Weights = { pMass: 30, eMass: 40, pCount: 10, eCount: 6, big: -6, approach: 1 };

function staticEval(s: State, w: Weights): number {
  if (s.result === 1) return 1e6 - s.turn * 1000 + mass(s, 0) * 100;
  if (s.result === 2) return -1e6 + mass(s, 1);
  let v = w.pMass * mass(s, 0) - w.eMass * mass(s, 1) + w.pCount * count(s, 0) - w.eCount * count(s, 1);
  let dsum = 0;
  for (const u of s.units) {
    if (u.side !== 0) continue;
    if (u.size === 4) v += w.big;
    let best = 99;
    for (const e of s.units) if (e.side === 1) best = Math.min(best, Math.abs(e.x - u.x) + Math.abs(e.y - u.y));
    dsum += best;
  }
  return v - w.approach * dsum;
}

// 지금 턴을 끝내면 적이 무엇을 하는지까지 본 값(화면 미리보기와 같은 계산)
function evalNow(s: State, w: Weights): number {
  if (s.result) return staticEval(s, w);
  const p = clone(s); p.ev = null;
  endTurn(p);
  return staticEval(p, w);
}

function key(s: State): string {
  return s.units.map((u) => `${u.side}${u.size}${u.x}${u.y}${u.acted ? 1 : 0}`).sort().join('|') + s.tiles.join('');
}

export function greedyBot(w: Weights = W_BALANCED, beam = 3): Bot {
  return (s0: State) => {
    type Node = { s: State; acts: Action[]; v: number };
    let frontier: Node[] = [{ s: s0, acts: [], v: evalNow(s0, w) }];
    let best: Node = frontier[0];
    while (frontier.length) {
      const next: Node[] = [];
      const seen = new Set<string>();
      for (const n of frontier) {
        for (const a of legalActions(n.s)) {
          if (a.k === 'end') continue;
          const c = clone(n.s); c.ev = null;
          if (!apply(c, a)) continue;
          const k = key(c);
          if (seen.has(k)) continue;
          seen.add(k);
          const node = { s: c, acts: [...n.acts, a], v: evalNow(c, w) };
          next.push(node);
          if (node.v > best.v) best = node;
        }
      }
      next.sort((a, b) => b.v - a.v);
      frontier = next.slice(0, beam).filter((n) => !n.s.result);
    }
    return [...best.acts, { k: 'end' }];
  };
}

export function randomBot(seed: number): Bot {
  let r = seed >>> 0 || 1;
  const rnd = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  return (s0: State) => {
    const c = clone(s0); c.ev = null;
    const out: Action[] = [];
    while (!c.result && c.actionsLeft > 0) {
      const acts = legalActions(c).filter((a) => a.k !== 'end');
      if (!acts.length) break;
      const a = acts[Math.floor(rnd() * acts.length)];
      apply(c, a); out.push(a);
    }
    out.push({ k: 'end' });
    return out;
  };
}

export interface GameResult { result: 0 | 1 | 2; turns: number; stats: Stats; pMassEnd: number; kinds: Record<string, number>; survivors: number[] }

// 한 행동의 결과 종류(지배 전략 분석용)
function kindOf(before: Stats, after: Stats, a: Action): string {
  if (a.k === 'split') return 'selfSplit';
  if (a.k === 'end') return 'end';
  if (after.crush + after.fall > before.crush + before.fall) return 'hazardSplit';
  if (after.pop > before.pop) return 'pop';
  if (after.splitHits > before.splitHits) return 'openSplit';
  if (after.cats > before.cats) return 'catalyst';
  return 'move';
}

export function playGame(s: State, bot: Bot): GameResult {
  const kinds: Record<string, number> = {};
  while (!s.result) {
    const acts = bot(s);
    for (const a of acts) {
      const before = { ...s.stats };
      if (!apply(s, a)) { if (a.k !== 'end') throw new Error('bot gave illegal action ' + JSON.stringify(a)); }
      const k = kindOf(before, s.stats, a);
      if (k !== 'end') kinds[k] = (kinds[k] || 0) + 1;
      if (s.result) break;
    }
  }
  return { result: s.result, turns: s.turn, stats: s.stats, pMassEnd: mass(s, 0 as Side), kinds, survivors: s.units.filter((u) => u.side === 0).map((u) => u.size) };
}
