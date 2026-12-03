// 영어 기본, 브라우저 언어가 한국어면 한국어
const EN = {
  title: 'SLIME SPLIT',
  subtitle: 'Hit them and they split. Touch and they merge.',
  play: '{c} to play',
  cont: '{c} to continue: island {n}',
  newRun: 'New run',
  island: 'Island {n}/8',
  turn: 'Turn {n}',
  moves: 'Moves',
  endTurn: 'End turn',
  undo: 'Undo',
  split: 'Split',
  you: 'You',
  enemy: 'Enemy',
  safe: 'Enemy turn: safe',
  hits: 'Enemy turn: {n} hit, no mass lost',
  loss: 'Enemy turn: you lose {n}',
  doom: 'Enemy turn: you are wiped out',
  cleared: 'Island cleared!',
  regen: 'Your slimes regrow +{n}',
  next: '{c} for the next island',
  lost: 'All your slimes are gone',
  won: 'All 8 islands cleared!',
  reached: 'Reached island {n} in {t} turns',
  again: '{c} to play again',
  best: 'Best: island {n}',
  bestClear: 'Runs cleared: {n}',
  keys1: '{c} a slime, then a cell to move or the side of an enemy to hit',
  keys2: 'Space end turn  ·  Z undo  ·  S split  ·  Tab / arrows / Enter',
  hintHit: '{c} the enemy',
  hintEnd: 'End your turn',
  hintSplitAxis: 'Pick a direction to split',
  click: 'Click',
  tap: 'Tap',
  clickL: 'click',
  tapL: 'tap',
};
const KO: typeof EN = {
  title: '슬라임 분열 전쟁',
  subtitle: '맞으면 갈라지고, 닿으면 합쳐진다',
  play: '{c}해서 시작',
  cont: '{c}해서 이어하기: {n}번 섬',
  newRun: '새로 시작',
  island: '섬 {n}/8',
  turn: '{n}턴',
  moves: '행동',
  endTurn: '턴 끝',
  undo: '되돌리기',
  split: '분열',
  you: '나',
  enemy: '적',
  safe: '적 차례: 안전',
  hits: '적 차례: {n}번 맞음, 질량은 그대로',
  loss: '적 차례: 내 질량 -{n}',
  doom: '적 차례: 전멸',
  cleared: '섬 정복!',
  regen: '슬라임이 +{n} 자랐다',
  next: '{c}해서 다음 섬',
  lost: '슬라임이 모두 사라졌다',
  won: '8개 섬을 모두 정복했다!',
  reached: '{n}번 섬까지, {t}턴',
  again: '{c}해서 다시 하기',
  best: '최고 기록: {n}번 섬',
  bestClear: '정복한 런: {n}',
  keys1: '슬라임을 {c}하고, 갈 칸이나 적의 때릴 쪽을 {c}',
  keys2: 'Space 턴 끝  ·  Z 되돌리기  ·  S 분열  ·  Tab / 화살표 / Enter',
  hintHit: '적을 {c}',
  hintEnd: '턴을 끝내세요',
  hintSplitAxis: '갈라질 방향을 고르세요',
  click: '클릭',
  tap: '터치',
  clickL: '클릭',
  tapL: '터치',
};
export type Key = keyof typeof EN;
export const isKo = typeof navigator !== 'undefined' && /^ko\b/i.test(navigator.language || '');
const D = isKo ? KO : EN;
export let touchMode = false;
export function setTouch(v: boolean) { touchMode = v; }
export function tr(k: Key, p: Record<string, string | number> = {}): string {
  let s: string = D[k];
  const c = touchMode ? D.tap : D.click;
  const cl = touchMode ? D.tapL : D.clickL;
  s = s.replace(/\{c\}/, c).replace(/\{c\}/g, cl);
  for (const [a, b] of Object.entries(p)) s = s.replace(`{${a}}`, String(b));
  return s;
}
