// 첫 섬 따라 하기. 한 단계에 누를 곳 하나만 밝히고 나머지는 막는다
import type { State, Action } from '../sim/rules';
import type { Key } from '../core/i18n';

export type Target = { kind: 'unit'; x: number; y: number } | { kind: 'cell'; x: number; y: number } | { kind: 'button'; id: string } | null;
export interface Step {
  text: Key;
  target: Target;
  act?: Action | ((S: State) => Action | null); // 이 칸을 누르면 할 행동(방향까지 고정)
  sel?: boolean;   // 이 단계는 고르기만
}

const at = (S: State, x: number, y: number) => S.units.find((u) => u.x === x && u.y === y);

export const STEPS: Step[] = [
  { text: 'g1', target: { kind: 'unit', x: 1, y: 2 }, sel: true },
  { text: 'g2', target: { kind: 'cell', x: 3, y: 2 }, act: (S) => { const u = at(S, 1, 2); return u ? { k: 'act', id: u.id, to: 2 * S.w + 2, atk: 1 } : null; } },
  { text: 'g3', target: { kind: 'unit', x: 4, y: 3 }, sel: true },
  { text: 'g4', target: { kind: 'cell', x: 4, y: 1 }, act: (S) => { const u = at(S, 4, 3); return u ? { k: 'act', id: u.id, to: 2 * S.w + 4, atk: 0 } : null; } },
  { text: 'g5', target: { kind: 'button', id: 'end' } },
  { text: 'g6', target: { kind: 'unit', x: 0, y: 3 }, sel: true },
  { text: 'g7', target: { kind: 'cell', x: 2, y: 3 }, act: (S) => { const u = at(S, 0, 3); return u ? { k: 'act', id: u.id, to: 3 * S.w + 2, atk: -1 } : null; } },
  { text: 'g8', target: { kind: 'button', id: 'end' } },
  { text: 'g9', target: null },
];
