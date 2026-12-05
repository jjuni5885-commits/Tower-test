// 슬라임 분열 전쟁: 화면 뼈대(제목, 전투, 섬 사이, 결과)
import { Battle, Layout, makeLayout, wrap } from './ui/battle';
import { COL, drawSlime } from './render/art';
import { tr, setTouch, touchMode } from './core/i18n';
import { load, store, Save } from './core/save';
import { newRun, advance, ISLANDS } from './game/run';
import type { RunSave } from './core/save';
import { SFX, unlock, muted, setMuted } from './core/sfx';

const cv = document.getElementById('game') as HTMLCanvasElement;
const ctx = cv.getContext('2d')!;
let L: Layout = makeLayout(innerWidth, innerHeight);
let scale = 1, ox = 0, oy = 0;

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  L = makeLayout(innerWidth, innerHeight);
  scale = Math.min(cv.width / L.LW, cv.height / L.LH);
  ox = (cv.width - L.LW * scale) / 2; oy = (cv.height - L.LH * scale) / 2;
}
addEventListener('resize', resize);
resize();

type Scene = 'title' | 'battle' | 'reward' | 'end';
let scene: Scene = 'title';
const save: Save = load();
let run: RunSave | null = save.run;
let battle: Battle | null = null;
let regenShown = 0;
let endWon = false, endIsland = 0, endTurns = 0;
let titleBtns: { id: string; x: number; y: number; w: number; h: number }[] = [];

function persist() { save.run = run; store(save); }

function startBattle() {
  if (!run) return;
  battle = new Battle(run.state, run.island === 1, () => { if (run && battle) { run.state = battle.S; persist(); SFX.yourTurn(); } }, onResult);
  scene = 'battle';
  persist();
}

function onResult(r: 1 | 2) {
  if (!run || !battle) return;
  run.state = battle.S;
  if (r === 1) SFX.win(); else SFX.lose();
  if (r === 1) {
    regenShown = advance(run);
    if (run.island > ISLANDS) {
      endWon = true; endIsland = ISLANDS; endTurns = run.turns;
      save.clears++; save.best = ISLANDS + 1; run = null; scene = 'end';
    } else { save.best = Math.max(save.best, run.island); scene = 'reward'; }
  } else {
    endWon = false; endIsland = run.island; endTurns = run.turns + run.state.turn;
    save.best = Math.max(save.best, run.island); run = null; scene = 'end';
  }
  battle = null;
  persist();
}

function begin(fresh: boolean) {
  if (fresh || !run) { run = newRun((Date.now() ^ (Math.random() * 1e9)) >>> 0); save.runs++; }
  startBattle();
}

// ---------- 입력 ----------
function toLogical(e: PointerEvent) {
  const r = cv.getBoundingClientRect();
  const dpr = cv.width / r.width;
  return { x: ((e.clientX - r.left) * dpr - ox) / scale, y: ((e.clientY - r.top) * dpr - oy) / scale };
}
cv.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' && !touchMode) setTouch(true);
  if (e.pointerType === 'mouse' && touchMode) setTouch(false);
  const p = toLogical(e);
  cv.focus();
  unlock();
  if (p.x >= muteBtn.x && p.x <= muteBtn.x + muteBtn.w && p.y >= muteBtn.y && p.y <= muteBtn.y + muteBtn.h) { setMuted(!muted); SFX.button(); return; }
  if (scene === 'title') {
    for (const b of titleBtns) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { begin(true); return; }
    begin(false);
  } else if (scene === 'battle' && battle) {
    if (e.button === 2) { battle.key('Escape'); return; }
    battle.hover(L, p.x, p.y);
    battle.click(L, p.x, p.y);
  } else if (scene === 'reward') startBattle();
  else if (scene === 'end') scene = 'title';
});
cv.addEventListener('pointermove', (e) => { if (scene === 'battle' && battle && e.pointerType === 'mouse') { const p = toLogical(e); battle.hover(L, p.x, p.y); } });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  unlock();
  if (e.key === 'm' || e.key === 'M') { setMuted(!muted); return; }
  if (['Tab', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
  if (scene === 'battle' && battle) battle.key(e.key);
  else if (e.key === 'Enter' || e.key === ' ') {
    if (scene === 'title') begin(false);
    else if (scene === 'reward') startBattle();
    else if (scene === 'end') scene = 'title';
  } else if ((e.key === 'n' || e.key === 'N') && scene === 'title') begin(true);
});

// ---------- 그리기 ----------
function bg(time: number) {
  const g = ctx.createRadialGradient(L.LW * 0.4, L.LH * 0.4, 50, L.LW * 0.5, L.LH * 0.5, Math.max(L.LW, L.LH));
  g.addColorStop(0, COL.bg1); g.addColorStop(1, COL.bg0);
  ctx.fillStyle = g; ctx.fillRect(0, 0, L.LW, L.LH);
  ctx.strokeStyle = 'rgba(216,192,138,0.05)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(L.LW * 0.5, L.LH * 0.5, 260 + i * 140 + Math.sin(time * 0.3 + i) * 6, 0, Math.PI * 2); ctx.stroke(); }
}

function center(text: string, y: number, font: string, color: string) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, L.LW / 2, y); ctx.textAlign = 'left';
}

function drawTitle(time: number) {
  const cy = L.LH * 0.36;
  // 장식 슬라임
  const demo: [number, number, number, 0 | 1][] = [[-260, 40, 4, 0], [-120, 80, 2, 0], [150, 60, 3, 1], [270, 100, 1, 1], [40, 120, 1, 0]];
  for (const [dx, dy, s, side] of demo) drawSlime(ctx, L.LW / 2 + dx * (L.portrait ? 0.7 : 1), cy + 120 + dy, 110, s, side, { time, phase: dx });
  center(tr('title'), cy - 20, `900 ${L.portrait ? 64 : 84}px system-ui, sans-serif`, COL.text);
  center(tr('subtitle'), cy + 30, '500 24px system-ui, sans-serif', COL.dim);
  const k = 0.6 + 0.4 * Math.sin(time * 4);
  center(run ? tr('cont', { n: run.island }) : tr('play'), L.LH * 0.78, `700 30px system-ui, sans-serif`, `rgba(47,224,200,${k})`);
  titleBtns = [];
  if (run) {
    const w = 220, h = 54, x = L.LW / 2 - w / 2, y = L.LH * 0.84;
    titleBtns.push({ id: 'new', x, y, w, h });
    ctx.fillStyle = '#1b202c'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = '#3c4660'; ctx.lineWidth = 2; ctx.stroke();
    center(tr('newRun'), y + 35, '600 22px system-ui, sans-serif', COL.text);
  }
  if (save.best > 0) center(save.best > ISLANDS ? tr('bestClear', { n: save.clears }) : tr('best', { n: save.best }), L.LH * 0.96, '18px system-ui, sans-serif', COL.dim);
}

function drawHeader() {
  if (!run || !battle) return;
  const y = L.portrait ? 90 : 50;
  ctx.font = `800 ${L.portrait ? 42 : 30}px system-ui, sans-serif`; ctx.fillStyle = COL.text; ctx.textAlign = 'left';
  ctx.fillText(tr('island', { n: run.island }), L.bx - 8, y);
  ctx.font = `600 ${L.portrait ? 32 : 22}px system-ui, sans-serif`; ctx.fillStyle = COL.dim; ctx.textAlign = 'right';
  ctx.fillText(tr('turn', { n: battle.S.turn }), L.bx + battle.S.w * L.cell + 8, y);
  ctx.textAlign = 'left';
}

function drawReward(time: number) {
  center(tr('cleared'), L.LH * 0.3, '900 60px system-ui, sans-serif', COL.ally);
  center(tr('regen', { n: regenShown }), L.LH * 0.4, '600 26px system-ui, sans-serif', COL.text);
  if (run) {
    const n = run.roster.length, gap = 130;
    run.roster.forEach((s, i) => drawSlime(ctx, L.LW / 2 + (i - (n - 1) / 2) * gap, L.LH * 0.56, 120, s, 0, { time, phase: i * 2 }));
  }
  center(tr('next'), L.LH * 0.78, '700 28px system-ui, sans-serif', `rgba(47,224,200,${0.6 + 0.4 * Math.sin(time * 4)})`);
}

function drawEnd(time: number) {
  center(endWon ? tr('won') : tr('lost'), L.LH * 0.34, `900 ${L.portrait ? 40 : 54}px system-ui, sans-serif`, endWon ? COL.ally : COL.enemy);
  center(tr('reached', { n: endIsland, t: endTurns }), L.LH * 0.44, '600 26px system-ui, sans-serif', COL.text);
  drawSlime(ctx, L.LW / 2, L.LH * 0.58, 140, endWon ? 4 : 1, endWon ? 0 : 1, { time, phase: 0 });
  center(tr('again'), L.LH * 0.8, '700 28px system-ui, sans-serif', `rgba(47,224,200,${0.6 + 0.4 * Math.sin(time * 4)})`);
}

let muteBtn = { x: 0, y: 0, w: 0, h: 0 };
// 소리 켜고 끄기 단추(오른쪽 위)
function drawMute() {
  const s = L.portrait ? 64 : 44;
  muteBtn = { x: L.LW - s - 14, y: 10, w: s, h: s };
  const x = muteBtn.x + s / 2, y = muteBtn.y + s / 2, k = s / 44;
  ctx.save();
  ctx.fillStyle = 'rgba(20,24,34,0.8)'; ctx.beginPath(); ctx.arc(x, y, s / 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = muted ? COL.dim : COL.text; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2.5 * k; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 11 * k, y - 5 * k); ctx.lineTo(x - 5 * k, y - 5 * k); ctx.lineTo(x + 2 * k, y - 11 * k); ctx.lineTo(x + 2 * k, y + 11 * k); ctx.lineTo(x - 5 * k, y + 5 * k); ctx.lineTo(x - 11 * k, y + 5 * k); ctx.closePath(); ctx.fill();
  if (muted) { ctx.beginPath(); ctx.moveTo(x + 7 * k, y - 6 * k); ctx.lineTo(x + 15 * k, y + 6 * k); ctx.moveTo(x + 15 * k, y - 6 * k); ctx.lineTo(x + 7 * k, y + 6 * k); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(x + 3 * k, y, 7 * k, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 3 * k, y, 12 * k, -0.8, 0.8); ctx.stroke(); }
  ctx.restore();
}
// 가장자리 어둡게
function vignette() {
  const g = ctx.createRadialGradient(L.LW / 2, L.LH / 2, Math.min(L.LW, L.LH) * 0.35, L.LW / 2, L.LH / 2, Math.max(L.LW, L.LH) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, L.LW, L.LH);
}

let last = performance.now(), time = 0;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
  if (battle) battle.update(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COL.bg0; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  bg(time);
  if (scene === 'title') drawTitle(time);
  else if (scene === 'battle' && battle) { drawHeader(); battle.draw(ctx, L, time); }
  else if (scene === 'reward') drawReward(time);
  else drawEnd(time);
  vignette();
  drawMute();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 시험용 손잡이(포털판 빌드에서 뺀다)
(window as unknown as { __ss: unknown }).__ss = { get battle() { return battle; }, get scene() { return scene; }, get run() { return run; }, L: () => L, wrap };
