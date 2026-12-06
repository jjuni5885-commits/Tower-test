// 슬라임 분열 전쟁: 화면 뼈대(제목, 전투, 섬 사이, 결과)
import { Battle, Layout, makeLayout, wrap } from './ui/battle';
import { COL, drawSlime } from './render/art';
import { tr, setTouch, touchMode } from './core/i18n';
import { load, store, Save } from './core/save';
import { newRun, advance, choose, ISLANDS, fromRows } from './game/run';
import { PUZZLES } from './game/levels';
import type { Key } from './core/i18n';
import { ALLY, enemyMut } from './game/mutations';
import { COVER } from './render/cover_data';
const coverImg = new Image(); coverImg.src = COVER;
import type { RunSave } from './core/save';
import { SFX, unlock, muted, setMuted } from './core/sfx';
import { bgmPlay } from './core/bgm';

const cv = document.getElementById('game') as HTMLCanvasElement;
const ctx = cv.getContext('2d')!;
let L: Layout = makeLayout(innerWidth, innerHeight);
let scale = 1, ox = 0, oy = 0;
let VR = { x: 0, y: 0, w: 1, h: 1 }; // 화면 전체(논리 좌표): 남는 띠까지 배경으로 채움

// 화면 크기: 휴대폰 주소창이 들어가고 나와도 보이는 영역(innerWidth/innerHeight)에 정확히 맞춘다
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight;
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  L = makeLayout(W, H);
  scale = Math.min(cv.width / L.LW, cv.height / L.LH);
  ox = (cv.width - L.LW * scale) / 2; oy = (cv.height - L.LH * scale) / 2;
  VR = { x: -ox / scale, y: -oy / scale, w: cv.width / scale, h: cv.height / scale };
}
addEventListener('resize', resize);
window.visualViewport?.addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

type Scene = 'title' | 'battle' | 'reward' | 'end' | 'pclear';
let scene: Scene = 'title';
const save: Save = load();
let run: RunSave | null = save.run;
let battle: Battle | null = null;
let regenShown = 0;
let endWon = false, endIsland = 0, endTurns = 0;
let titleBtns: { id: string; x: number; y: number; w: number; h: number }[] = [];

function persist() { save.run = run; store(save); }

// ---------- 퍼즐 모드(기본): 적 차례 없음 ----------
let pzIndex = -1, pzUsed = 0, pzStars = 0;
const HINTS: Key[] = ['pzH1', 'pzH2', 'pzH3', 'pzH4', 'pzH5'];
const stars = () => (save.pz || []).reduce((a, b) => a + (b || 0), 0);
const solved = () => (save.pz || []).filter((b) => b > 0).length;
function nextPuzzle(): number { const i = PUZZLES.findIndex((_, k) => !(save.pz?.[k])); return i < 0 ? PUZZLES.length - 1 : i; }
function startPuzzle(i: number) {
  pzIndex = i;
  const P = PUZZLES[i];
  battle = new Battle(fromRows(P.rows, 1), false, () => {}, onPuzzleResult, { par: P.par, limit: P.par + 1, hint: HINTS[i] ?? null });
  // 1~2판: 손가락 안내(누를 슬라임 → 적의 때릴 쪽, 왼쪽에서)
  if (i === 0) battle.coach = { ax: 2, ay: 2, ex: 4, ey: 2, side: 1 };
  if (i === 1) battle.coach = { ax: 1, ay: 2, ex: 3, ey: 2, side: 1 };
  if (i === 0) battle.intro = true;
  scene = 'battle';
}
function onPuzzleResult(r: 1 | 2) {
  if (!battle) return;
  if (r === 2) { SFX.lose(); battle.retry(); return; }
  pzUsed = battle.used; pzStars = pzUsed <= PUZZLES[pzIndex].par ? 3 : 2;
  save.pz = save.pz || [];
  save.pz[pzIndex] = Math.max(save.pz[pzIndex] || 0, pzStars);
  SFX.win();
  battle = null; scene = 'pclear';
  persist();
}
function afterClear() { if (pzIndex + 1 < PUZZLES.length) startPuzzle(pzIndex + 1); else scene = 'title'; }
function goHome() { battle = null; scene = 'title'; }

function startBattle() {
  if (!run) return;
  if (run.offer && run.offer.length) { scene = 'reward'; return; }
  battle = new Battle(run.state, run.island === 1, () => { if (run && battle) { run.state = battle.S; persist(); SFX.yourTurn(); } }, onResult);
  battle.foeCats = enemyMut(run.seed, run.island)?.id === 'cats';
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
  const kx = cv.width / r.width, ky = cv.height / r.height; // 가로세로 따로(늘어난 화면에서도 누른 곳이 맞게)
  return { x: ((e.clientX - r.left) * kx - ox) / scale, y: ((e.clientY - r.top) * ky - oy) / scale };
}
cv.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' && !touchMode) setTouch(true);
  if (e.pointerType === 'mouse' && touchMode) setTouch(false);
  const p = toLogical(e);
  cv.focus();
  unlock(); bgmPlay(muted);
  const near = (b: { x: number; y: number; w: number; h: number }, pad = 18) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;
  if (near(muteBtn)) { setMuted(!muted); bgmPlay(muted); SFX.button(); return; }
  if (scene !== 'title' && near(homeBtn)) { SFX.button(); goHome(); return; }
  if (scene === 'title') {
    for (const b of titleBtns) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { SFX.button(); if (b.id === 'chal') begin(false); else startPuzzle(nextPuzzle()); return; }
    startPuzzle(nextPuzzle()); // 단추 밖 아무 곳이나 눌러도 퍼즐 시작
  } else if (scene === 'pclear') { if (near(pcRetry, 0)) { SFX.button(); startPuzzle(pzIndex); } else afterClear(); }
  else if (scene === 'battle' && battle) {
    if (e.button === 2) { battle.key('Escape'); return; }
    battle.hover(L, p.x, p.y);
    battle.click(L, p.x, p.y);
  } else if (scene === 'reward') { const i = cardBtns.findIndex((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h); if (i >= 0) pickCard(i); }
  else if (scene === 'end') scene = 'title';
});
cv.addEventListener('pointermove', (e) => { if (scene === 'battle' && battle && e.pointerType === 'mouse') { const p = toLogical(e); battle.hover(L, p.x, p.y); } });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  unlock(); bgmPlay(muted);
  if (e.key === 'm' || e.key === 'M') { setMuted(!muted); bgmPlay(muted); return; }
  if (['Tab', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
  if (scene === 'battle' && battle) battle.key(e.key);
  else if (e.key === 'Enter' || e.key === ' ') {
    if (scene === 'title') startPuzzle(nextPuzzle());
    else if (scene === 'pclear') afterClear();
    else if (scene === 'reward') { /* 카드를 골라야 함 */ }
    else if (scene === 'end') scene = 'title';
  } else if ((e.key === 'n' || e.key === 'N') && scene === 'title') begin(true);
  else if ((e.key === 'c' || e.key === 'C') && scene === 'title') begin(false);
  else if ((e.key === 'r' || e.key === 'R') && scene === 'pclear') startPuzzle(pzIndex);
  else if (e.key === 'Escape' && scene !== 'title') goHome();
  else if (scene === 'reward' && ['1', '2', '3'].includes(e.key)) pickCard(Number(e.key) - 1);
});

// ---------- 그리기 ----------
function bg(time: number) {
  const g = ctx.createRadialGradient(L.LW * 0.4, L.LH * 0.4, 50, L.LW * 0.5, L.LH * 0.5, Math.max(L.LW, L.LH));
  g.addColorStop(0, COL.bg1); g.addColorStop(1, COL.bg0);
  ctx.fillStyle = g; ctx.fillRect(VR.x, VR.y, VR.w, VR.h);
  ctx.strokeStyle = 'rgba(216,192,138,0.05)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(L.LW * 0.5, L.LH * 0.5, 260 + i * 140 + Math.sin(time * 0.3 + i) * 6, 0, Math.PI * 2); ctx.stroke(); }
}

function center(text: string, y: number, font: string, color: string) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, L.LW / 2, y); ctx.textAlign = 'left';
}

function drawTitle(time: number) {
  const cy = L.LH * (L.portrait ? 0.14 : 0.16);
  // 장식 슬라임
  if (coverImg.complete && coverImg.naturalWidth) {
    // Gemini 표지를 화면에 꽉 차게, 천천히 숨쉬듯 확대
    const k = Math.max(VR.w / coverImg.naturalWidth, VR.h / coverImg.naturalHeight) * (1.03 + 0.02 * Math.sin(time * 0.4));
    const w = coverImg.naturalWidth * k, h = coverImg.naturalHeight * k;
    ctx.drawImage(coverImg, VR.x + (VR.w - w) / 2, VR.y + (VR.h - h) / 2 + (L.portrait ? L.LH * 0.08 : 0), w, h);
    const g = ctx.createLinearGradient(0, VR.y, 0, VR.y + VR.h);
    g.addColorStop(0, 'rgba(8,10,16,0.85)'); g.addColorStop(0.35, 'rgba(8,10,16,0.25)'); g.addColorStop(0.7, 'rgba(8,10,16,0.2)'); g.addColorStop(1, 'rgba(8,10,16,0.9)');
    ctx.fillStyle = g; ctx.fillRect(VR.x, VR.y, VR.w, VR.h);
  } else {
    const demo: [number, number, number, 0 | 1][] = [[-260, 40, 4, 0], [-120, 80, 2, 0], [150, 60, 3, 1], [270, 100, 1, 1], [40, 120, 1, 0]];
    for (const [dx, dy, s, side] of demo) drawSlime(ctx, L.LW / 2 + dx * (L.portrait ? 0.7 : 1), cy + 120 + dy, 110, s, side, { time, phase: dx });
  }
  ctx.save(); ctx.shadowColor = 'rgba(47,224,200,0.8)'; ctx.shadowBlur = 24;
  center(tr('title'), cy - 20, `900 ${L.portrait ? 64 : 84}px system-ui, sans-serif`, COL.text);
  ctx.restore();
  center(tr('subtitle'), cy + 30, '600 24px system-ui, sans-serif', COL.text);
  const k = 0.6 + 0.4 * Math.sin(time * 4);
  titleBtns = [];
  const pill = (id: string, t: string, py: number, main: boolean) => {
    ctx.font = `800 ${main ? 30 : 22}px system-ui, sans-serif`; const tw = ctx.measureText(t).width + (main ? 70 : 50), h = main ? 62 : 50;
    titleBtns.push({ id, x: L.LW / 2 - tw / 2, y: py - h + 20, w: tw, h });
    ctx.save(); ctx.fillStyle = 'rgba(6,10,16,0.82)';
    if (main) { ctx.shadowColor = COL.ally; ctx.shadowBlur = 12 + 10 * k; }
    ctx.beginPath(); ctx.roundRect(L.LW / 2 - tw / 2, py - h + 20, tw, h, h / 2); ctx.fill();
    ctx.strokeStyle = main ? `rgba(47,224,200,${0.5 + 0.5 * k})` : 'rgba(255,140,80,0.7)'; ctx.lineWidth = main ? 3 : 2; ctx.stroke(); ctx.restore();
    center(t, py - (main ? 0 : 3), `800 ${main ? 30 : 22}px system-ui, sans-serif`, main ? COL.ally : '#ffb37a');
  };
  pill('play', tr('pzPlay', { n: nextPuzzle() + 1 }), L.LH * 0.74, true);
  pill('chal', run ? tr('chalCont', { n: run.island }) : tr('chal'), L.LH * 0.85, false);
  const info = [tr('pzProg', { n: solved(), t: PUZZLES.length, s: stars() })];
  if (save.best > 0) info.push(save.best > ISLANDS ? tr('bestClear', { n: save.clears }) : tr('best', { n: save.best }));
  center(info.join('   ·   '), L.LH * 0.95, '18px system-ui, sans-serif', COL.dim);
}

function drawHeader() {
  const y = L.portrait ? 90 : 50;
  if (battle && battle.puzzle) {
    ctx.font = `800 ${L.portrait ? 42 : 30}px system-ui, sans-serif`; ctx.fillStyle = COL.text; ctx.textAlign = 'left';
    ctx.fillText(tr('pzTitle', { n: pzIndex + 1 }) + ` / ${PUZZLES.length}`, L.bx - 8 + homeW(), y);
    return;
  }
  if (!run || !battle) return;
  ctx.font = `800 ${L.portrait ? 42 : 30}px system-ui, sans-serif`; ctx.fillStyle = COL.text; ctx.textAlign = 'left';
  ctx.fillText(tr('island', { n: run.island }), L.bx - 8 + homeW(), y);
  ctx.font = `600 ${L.portrait ? 32 : 22}px system-ui, sans-serif`; ctx.fillStyle = COL.dim; ctx.textAlign = 'right';
  ctx.fillText(tr('turn', { n: battle.S.turn }), L.bx + battle.S.w * L.cell + 8, y);
  ctx.textAlign = 'left';
}

let cardBtns: { x: number; y: number; w: number; h: number }[] = [];
function pickCard(i: number) {
  if (!run || !run.offer || !run.offer[i]) return;
  SFX.merge(0);
  choose(run, run.offer[i]);
  persist();
  startBattle();
}

function drawReward(time: number) {
  const P = L.portrait;
  center(tr('cleared'), L.LH * (P ? 0.1 : 0.12), `900 ${P ? 52 : 50}px system-ui, sans-serif`, COL.ally);
  center(tr('regen', { n: regenShown }), L.LH * (P ? 0.15 : 0.19), '600 24px system-ui, sans-serif', COL.text);
  if (run) {
    const n = run.roster.length, gap = 90;
    run.roster.forEach((s, i) => drawSlime(ctx, L.LW / 2 + (i - (n - 1) / 2) * gap, L.LH * (P ? 0.22 : 0.29), 86, s, 0, { time, phase: i * 2 }));
  }
  center(tr('pick'), L.LH * (P ? 0.31 : 0.42), `800 ${P ? 36 : 30}px system-ui, sans-serif`, '#ffe14d');
  cardBtns = [];
  const ids = run?.offer || [];
  const cw = P ? L.LW - 80 : 300, ch = P ? 150 : 190, gap = 24;
  ids.forEach((id, i) => {
    const m = ALLY.find((a) => a.id === id); if (!m) return;
    const x = P ? 40 : L.LW / 2 - (ids.length * cw + (ids.length - 1) * gap) / 2 + i * (cw + gap);
    const y = P ? L.LH * 0.34 + i * (ch + 18) : L.LH * 0.47;
    cardBtns.push({ x, y, w: cw, h: ch });
    const k = 0.5 + 0.5 * Math.sin(time * 3 + i);
    ctx.save();
    ctx.fillStyle = '#141a26'; ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 18); ctx.fill();
    ctx.shadowColor = COL.ally; ctx.shadowBlur = 10 + 8 * k;
    ctx.strokeStyle = COL.ally; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COL.dim; ctx.font = '700 18px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(String(i + 1), x + 16, y + 30);
    ctx.textAlign = 'center';
    ctx.fillStyle = COL.ally; ctx.font = `900 ${P ? 34 : 32}px system-ui, sans-serif`; ctx.fillText(tr(m.name), x + cw / 2, y + (P ? 58 : 70));
    ctx.fillStyle = COL.text; ctx.font = `600 ${P ? 24 : 19}px system-ui, sans-serif`;
    wrapC(tr(m.desc), x + cw / 2, y + (P ? 98 : 112), cw - 36, P ? 30 : 26);
    ctx.textAlign = 'left';
  });
  if (run) {
    const foe = enemyMut(run.seed, run.island);
    const t = foe ? tr('nextFoe', { n: tr(foe.name) + ' (' + tr(foe.desc) + ')' }) : tr('noFoe');
    center(t, L.LH * (P ? 0.9 : 0.84), `700 ${P ? 24 : 21}px system-ui, sans-serif`, foe ? COL.enemy : COL.dim);
  }
  center(tr('pickKeys'), L.LH * (P ? 0.95 : 0.91), '600 18px system-ui, sans-serif', COL.dim);
}

function wrapC(text: string, cx: number, y: number, w: number, lh: number) {
  let line = '';
  for (const wd of text.split(' ')) { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > w && line) { ctx.fillText(line, cx, y); y += lh; line = wd; } else line = t; }
  if (line) ctx.fillText(line, cx, y);
}

function drawEnd(time: number) {
  center(endWon ? tr('won') : tr('lost'), L.LH * 0.34, `900 ${L.portrait ? 40 : 54}px system-ui, sans-serif`, endWon ? COL.ally : COL.enemy);
  center(tr('reached', { n: endIsland, t: endTurns }), L.LH * 0.44, '600 26px system-ui, sans-serif', COL.text);
  drawSlime(ctx, L.LW / 2, L.LH * 0.58, 140, endWon ? 4 : 1, endWon ? 0 : 1, { time, phase: 0 });
  center(tr('again'), L.LH * 0.8, '700 28px system-ui, sans-serif', `rgba(47,224,200,${0.6 + 0.4 * Math.sin(time * 4)})`);
}

let muteBtn = { x: 0, y: 0, w: 0, h: 0 };
let homeBtn = { x: -99, y: -99, w: 0, h: 0 };
let pcRetry = { x: -99, y: -99, w: 0, h: 0 };
const homeW = () => (L.portrait ? 76 : 56);
// 처음 화면으로(왼쪽 위)
function drawHome() {
  const s = L.portrait ? 64 : 44;
  homeBtn = { x: L.bx - 10, y: L.portrait ? 44 : 14, w: s, h: s };
  const x = homeBtn.x + s / 2, y = homeBtn.y + s / 2, k = s / 44;
  ctx.save();
  ctx.fillStyle = 'rgba(20,24,34,0.8)'; ctx.beginPath(); ctx.arc(x, y, s / 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COL.text; ctx.lineWidth = 3 * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x + 5 * k, y - 10 * k); ctx.lineTo(x - 6 * k, y); ctx.lineTo(x + 5 * k, y + 10 * k); ctx.stroke();
  ctx.restore();
}

function drawPClear(time: number) {
  const P = L.portrait;
  center(tr('pzClear'), L.LH * 0.28, `900 ${P ? 52 : 58}px system-ui, sans-serif`, COL.ally);
  ctx.save(); ctx.font = `900 ${P ? 90 : 96}px system-ui, sans-serif`; ctx.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < pzStars ? '#ffe14d' : '#2a3140';
    if (i < pzStars) { ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 20 + 8 * Math.sin(time * 4 + i); } else ctx.shadowBlur = 0;
    ctx.fillText('★', L.LW / 2 + (i - 1) * (P ? 110 : 120), L.LH * 0.46);
  }
  ctx.restore();
  center(tr('pzUsed', { n: pzUsed }) + '   ·   ' + tr('pzPar', { n: PUZZLES[pzIndex]?.par ?? 0 }), L.LH * 0.56, '600 26px system-ui, sans-serif', COL.text);
  drawSlime(ctx, L.LW / 2, L.LH * 0.68, 110, 3, 0, { time, phase: 0 });
  const last = pzIndex + 1 >= PUZZLES.length;
  {
    const t = last ? tr('pzAll') : tr('pzNext') + '  ▶';
    ctx.font = '800 28px system-ui, sans-serif'; const tw = Math.min(L.LW - 40, ctx.measureText(t).width + 70), py = L.LH * 0.84;
    ctx.save(); ctx.fillStyle = 'rgba(6,10,16,0.85)'; ctx.shadowColor = COL.ally; ctx.shadowBlur = 14 + 8 * Math.sin(time * 4);
    ctx.beginPath(); ctx.roundRect(L.LW / 2 - tw / 2, py - 42, tw, 62, 31); ctx.fill();
    ctx.strokeStyle = COL.ally; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    center(t, py, '800 28px system-ui, sans-serif', COL.ally);
  }
  // 다시 하기 단추(누르기 쉽게), 나머지 곳은 다음 퍼즐
  ctx.font = '700 22px system-ui, sans-serif';
  const rt = (touchMode ? '' : 'R  ') + tr('pzRetry'), rw = ctx.measureText(rt).width + 60;
  pcRetry = { x: L.LW / 2 - rw / 2, y: L.LH * 0.9 - 4, w: rw, h: 50 };
  ctx.fillStyle = 'rgba(20,24,34,0.9)'; ctx.beginPath(); ctx.roundRect(pcRetry.x, pcRetry.y, rw, 50, 25); ctx.fill();
  ctx.strokeStyle = '#3c4660'; ctx.lineWidth = 2; ctx.stroke();
  center(rt, pcRetry.y + 33, '700 22px system-ui, sans-serif', COL.text);
}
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
  ctx.fillStyle = g; ctx.fillRect(VR.x, VR.y, VR.w, VR.h);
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
  else if (scene === 'pclear') drawPClear(time);
  else drawEnd(time);
  vignette();
  drawMute();
  if (scene !== 'title') drawHome(); else homeBtn = { x: -99, y: -99, w: 0, h: 0 };
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 시험용 손잡이(포털판 빌드에서 뺀다)
(window as unknown as { __ss: unknown }).__ss = { get battle() { return battle; }, get scene() { return scene; }, get run() { return run; }, L: () => L, wrap };
