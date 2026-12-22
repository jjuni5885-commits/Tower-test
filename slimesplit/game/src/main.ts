/// <reference types="vite/client" />
// 슬라임 분열 전쟁: 화면 뼈대(제목, 전투, 섬 사이, 결과)
import { Battle, Layout, makeLayout, wrap } from './ui/battle';
import { COL, HF, THEMES, drawSlime, bumpFont, fontEpoch } from './render/art';
import { FONT } from './render/font_data';
import { tr, setTouch, touchMode } from './core/i18n';
import { load, store, Save } from './core/save';
import { newRun, advance, choose, ISLANDS, fromRows } from './game/run';
import { PUZZLES } from './game/levels';
import { DAILY } from './game/daily';
import type { Key } from './core/i18n';
import { ALLY, enemyMut } from './game/mutations';
import { COVER } from './render/cover_data';
const VERSION = '0.8.0';
const coverImg = new Image(); coverImg.src = COVER;
// 전투 화면 배경: 표지를 아주 작게 줄였다 늘려 흐릿하게(분위기만)
let coverBlur: HTMLCanvasElement | null = null;
coverImg.onload = () => { const c = document.createElement('canvas'); c.width = 48; c.height = 27; c.getContext('2d')!.drawImage(coverImg, 0, 0, 48, 27); coverBlur = c; };
// 제목, 단추 글꼴(게임에 나오는 글자만 담음). 못 읽으면 기기 글꼴
try { const ff = new FontFace('SSD', `url(${FONT})`); ff.load().then((f) => { (document as unknown as { fonts: { add(f: FontFace): void } }).fonts.add(f); bumpFont(); }).catch(() => { /* 기기 글꼴 */ }); } catch { /* 기기 글꼴 */ }
document.addEventListener('visibilitychange', () => audioHidden(document.hidden));
import type { RunSave } from './core/save';
import { SFX, unlock, muted, setMuted, audioHidden } from './core/sfx';
import { bgmPlay } from './core/bgm';

// 옛 사파리(iOS 15 이하)에는 roundRect가 없다: 없으면 채워 넣는다(없으면 화면이 통째로 안 그려짐)
{
  const P = CanvasRenderingContext2D.prototype as unknown as { roundRect?: (x: number, y: number, w: number, h: number, r?: number) => void };
  if (!P.roundRect) P.roundRect = function (this: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 0) {
    const q = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + q, y); this.lineTo(x + w - q, y); this.arcTo(x + w, y, x + w, y + q, q); this.lineTo(x + w, y + h - q); this.arcTo(x + w, y + h, x + w - q, y + h, q);
    this.lineTo(x + q, y + h); this.arcTo(x, y + h, x, y + h - q, q); this.lineTo(x, y + q); this.arcTo(x, y, x + q, y, q); this.closePath();
  };
}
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

type Scene = 'title' | 'battle' | 'reward' | 'end' | 'pclear' | 'levels';
let scene: Scene = 'title';
let sceneT = 0; // 지금 화면에 들어온 뒤 흐른 시간
function go(s: Scene) { scene = s; sceneT = 0; }
const save: Save = load();
let run: RunSave | null = save.run;
let battle: Battle | null = null;
let regenShown = 0;
let endWon = false, endIsland = 0, endTurns = 0;
let titleBtns: { id: string; x: number; y: number; w: number; h: number }[] = [];
let logoCv: HTMLCanvasElement | null = null, logoKey = '';

function persist() { save.run = run; store(save); }

// ---------- 퍼즐 모드(기본): 적 차례 없음 ----------
let pzIndex = -1, pzUsed = 0, pzStars = 0;
const HINTS: Key[] = ['pzH1', 'pzH2', 'pzH3', 'pzH4', 'pzH5'];
const stars = () => (save.pz || []).reduce((a, b) => a + (b || 0), 0);
const solved = () => (save.pz || []).filter((b) => b > 0).length;
function nextPuzzle(): number { const i = PUZZLES.findIndex((_, k) => !(save.pz?.[k])); return i < 0 ? PUZZLES.length - 1 : i; }
const frontier = () => { const i = PUZZLES.findIndex((_, k) => !(save.pz?.[k])); return i < 0 ? PUZZLES.length : i; };
const unlocked = (i: number) => i <= frontier() + 2; // 막히면 두 판까지 건너뛸 수 있다
const allDone = () => frontier() >= PUZZLES.length;
// 첫 화면 큰 단추: 다음 퍼즐. 다 깬 사람은 판 고르기(별 모으기)로
function mainPlay() { if (allDone()) openLevels(); else startPuzzle(nextPuzzle()); }
// ---------- 오늘의 퍼즐: 날마다 하나, 이어서 깨면 연속 일수가 쌓인다 ----------
let dailyMode = false, curPar = 1;
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
const dailyOpen = () => solved() >= 5; // 처음 온 사람 화면은 단순하게: 5판 깬 뒤부터 보인다
const dailyDone = () => save.daily?.day === today();
const streak = () => (save.daily && save.daily.day >= today() - 1 ? save.daily.streak : 0);
function startDaily() {
  const P = DAILY[today() % DAILY.length];
  dailyMode = true; curPar = P.par;
  battle = new Battle(fromRows(P.rows, 1), false, () => {}, onPuzzleResult, { par: P.par, limit: P.par + 1, hint: null });
  battle.theme = 4; battle.sol = P.sol;
  go('battle');
}
function restart() { if (dailyMode) startDaily(); else startPuzzle(pzIndex); }
function startPuzzle(i: number) {
  pzIndex = i; dailyMode = false;
  const P = PUZZLES[i]; curPar = P.par;
  battle = new Battle(fromRows(P.rows, 1), false, () => {}, onPuzzleResult, { par: P.par, limit: P.par + 1, hint: HINTS[i] ?? null });
  battle.theme = Math.floor(i / 10);
  battle.sol = P.sol ?? null;
  // 1~2판: 손가락 안내(누를 슬라임 → 적의 때릴 쪽)
  if (i <= 1 && P.sol) { battle.autoCoach = true; battle.coach = P.sol[0]; }
  if (i === 0 && !save.pz?.[0]) battle.intro = true;
  go('battle');
}
let confetti: { x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; col: string; life: number }[] = [];
let starHeard = 0;
function onPuzzleResult(r: 1 | 2) {
  if (!battle) return;
  if (r === 2) { SFX.lose(); battle.retry(); return; }
  pzUsed = battle.used; pzStars = pzUsed <= curPar && !battle.hinted ? 3 : 2;
  if (dailyMode) {
    const d = save.daily, t = today();
    if (d && d.day === t) d.stars = Math.max(d.stars, pzStars);
    else save.daily = { day: t, stars: pzStars, streak: (d && d.day === t - 1 ? d.streak : 0) + 1 };
  } else {
    save.pz = save.pz || [];
    save.pz[pzIndex] = Math.max(save.pz[pzIndex] || 0, pzStars);
  }
  SFX.win();
  battle = null; go('pclear'); starHeard = 0;
  confetti = [];
  const cols = [COL.ally, '#ffe14d', '#ff9a4d', '#ffffff', '#b58cff'];
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1, a = (-Math.PI / 2) + side * (0.25 + Math.random() * 0.7), sp = 500 + Math.random() * 700;
    confetti.push({ x: L.LW / 2 + side * L.LW * 0.3, y: L.LH * 0.75, vx: -Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 5 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, col: cols[i % cols.length], life: 0 });
  }
  persist();
}
function afterClear() { if (dailyMode) goHome(); else if (pzIndex + 1 < PUZZLES.length) startPuzzle(pzIndex + 1); else openLevels(); }
function goHome() { battle = null; go('title'); }
let lvCur = 0;
let lvBtns: { i: number; x: number; y: number; w: number; h: number }[] = [];
function openLevels() { battle = null; dailyMode = false; lvCur = Math.min(PUZZLES.length - 1, pzIndex >= 0 ? pzIndex : nextPuzzle()); go('levels'); }

function startBattle() {
  if (!run) return;
  if (run.offer && run.offer.length) { go('reward'); return; }
  battle = new Battle(run.state, run.island === 1, () => { if (run && battle) { run.state = battle.S; persist(); SFX.yourTurn(); } }, onResult);
  battle.foeCats = enemyMut(run.seed, run.island)?.id === 'cats';
  battle.theme = Math.floor((run.island - 1) / 2) + 1;
  go('battle');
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
      save.clears++; save.best = ISLANDS + 1; run = null; go('end');
    } else { save.best = Math.max(save.best, run.island); go('reward'); }
  } else {
    endWon = false; endIsland = run.island; endTurns = run.turns + run.state.turn;
    save.best = Math.max(save.best, run.island); run = null; go('end');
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
    for (const b of titleBtns) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { SFX.button(); if (b.id === 'chal') begin(false); else if (b.id === 'lv') openLevels(); else if (b.id === 'daily') startDaily(); else mainPlay(); return; }
    mainPlay(); // 단추 밖 아무 곳이나 눌러도 퍼즐 시작
  } else if (scene === 'pclear') {
    if (sceneT < 0.35) return; // 마지막 수를 누른 손이 그대로 다음 판으로 넘기지 않게
    if (near(pcRetry, 0)) { SFX.button(); restart(); } else if (near(pcLevels, 0)) { SFX.button(); openLevels(); } else { SFX.button(); afterClear(); }
  } else if (scene === 'levels') {
    const b = lvBtns.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (b) { if (unlocked(b.i)) { SFX.button(); startPuzzle(b.i); } else SFX.deny(); }
  }
  else if (scene === 'battle' && battle) {
    if (e.button === 2) { battle.key('Escape'); return; }
    // 터치: 적을 누르고 있으면 미리보기, 떼면 공격
    if (e.pointerType !== 'mouse' && battle.touchDown(L, p.x, p.y)) { holdId = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* 없어도 됨 */ } return; }
    battle.hover(L, p.x, p.y);
    battle.click(L, p.x, p.y);
  } else if (scene === 'reward') { const i = cardBtns.findIndex((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h); if (i >= 0) pickCard(i); }
  else if (scene === 'end') go('title');
});
let holdId = -1;
const mouse = { x: -1, y: -1 };
const inB = (b: { x: number; y: number; w: number; h: number }) => !touchMode && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
cv.addEventListener('pointermove', (e) => {
  const p = toLogical(e);
  if (e.pointerId === holdId) { if (battle) battle.touchMove(L, p.x, p.y); return; }
  if (e.pointerType !== 'mouse') return;
  mouse.x = p.x; mouse.y = p.y;
  if (scene === 'battle' && battle) battle.hover(L, p.x, p.y);
  // 누를 수 있는 곳 위에서는 손 모양
  let hot = inB(muteBtn) || (scene !== 'title' && inB(homeBtn));
  if (scene === 'title') hot = true;
  else if (scene === 'battle' && battle) hot = hot || battle.overButton() || battle.hoverCell >= 0;
  else if (scene === 'levels') hot = hot || lvBtns.some((b) => inB(b) && unlocked(b.i));
  else if (scene === 'reward') hot = hot || cardBtns.some(inB);
  else hot = true;
  cv.style.cursor = hot ? 'pointer' : 'default';
});
addEventListener('pointerup', (e) => { if (e.pointerId === holdId) { holdId = -1; if (battle) battle.touchUp(true); } });
addEventListener('pointercancel', (e) => { if (e.pointerId === holdId) { holdId = -1; if (battle) battle.touchUp(false); } });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  unlock(); bgmPlay(muted);
  if (e.key === 'm' || e.key === 'M') { setMuted(!muted); bgmPlay(muted); return; }
  if (['Tab', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
  if (scene === 'battle' && battle) { if (e.key === 'Escape' && battle.sel < 0 && !battle.splitMode && !battle.intro) goHome(); else battle.key(e.key); }
  else if (scene === 'levels') {
    const cols = lvCols(), n = PUZZLES.length;
    const mv: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols };
    if (e.key in mv) { const t = lvCur + mv[e.key]; if (t >= 0 && t < n) { lvCur = t; SFX.select(); } }
    else if (e.key === 'Enter' || e.key === ' ') { if (unlocked(lvCur)) { SFX.button(); startPuzzle(lvCur); } else SFX.deny(); }
    else if (e.key === 'Escape') goHome();
  }
  else if (e.key === 'Enter' || e.key === ' ') {
    if (scene === 'title') mainPlay();
    else if (scene === 'pclear') { if (sceneT > 0.35) afterClear(); }
    else if (scene === 'reward') { /* 카드를 골라야 함 */ }
    else if (scene === 'end') go('title');
  } else if ((e.key === 'n' || e.key === 'N') && scene === 'title') begin(true);
  else if ((e.key === 'l' || e.key === 'L') && (scene === 'title' || scene === 'pclear')) openLevels();
  else if ((e.key === 'c' || e.key === 'C') && scene === 'title') begin(false);
  else if ((e.key === 'r' || e.key === 'R') && scene === 'pclear') restart();
  else if ((e.key === 'd' || e.key === 'D') && scene === 'title' && dailyOpen()) startDaily();
  else if (e.key === 'Escape' && scene !== 'title') goHome();
  else if (scene === 'reward' && ['1', '2', '3'].includes(e.key)) pickCard(Number(e.key) - 1);
});

// ---------- 그리기 ----------
// 배경(제목: 표지 그림 / 그 밖: 흐린 표지와 고리, 둘 다 가장자리 어둡게)은 안 변하니 화면 크기마다 한 번만 그려 두고 붙여 넣는다
const backs: Record<string, { cv: HTMLCanvasElement; key: string }> = {};
function bg(time: number) {
  const kind = scene === 'title' ? 't' : 'g', hasCover = coverImg.complete && coverImg.naturalWidth > 0;
  const key = cv.width + 'x' + cv.height + (coverBlur ? 'c' : 'n') + (hasCover ? 'i' : '');
  let bk = backs[kind];
  if (!bk || bk.key !== key) {
    bk = backs[kind] = { cv: bk?.cv ?? document.createElement('canvas'), key };
    bk.cv.width = cv.width; bk.cv.height = cv.height;
    const c = bk.cv.getContext('2d')!;
    c.setTransform(scale, 0, 0, scale, ox, oy);
    const g = c.createRadialGradient(L.LW * 0.4, L.LH * 0.4, 50, L.LW * 0.5, L.LH * 0.5, Math.max(L.LW, L.LH));
    g.addColorStop(0, COL.bg1); g.addColorStop(1, COL.bg0);
    c.fillStyle = g; c.fillRect(VR.x, VR.y, VR.w, VR.h);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (kind === 't') {
      if (hasCover) { // Gemini 표지를 화면에 꽉 차게, 위아래는 글자가 읽히게 어둡게
        const k = Math.max(VR.w / coverImg.naturalWidth, VR.h / coverImg.naturalHeight) * 1.04;
        const w = coverImg.naturalWidth * k, h = coverImg.naturalHeight * k;
        c.drawImage(coverImg, VR.x + (VR.w - w) / 2, VR.y + (VR.h - h) / 2 + (L.portrait ? L.LH * 0.08 : 0), w, h);
        const tg = c.createLinearGradient(0, VR.y, 0, VR.y + VR.h);
        tg.addColorStop(0, 'rgba(8,10,16,0.85)'); tg.addColorStop(0.35, 'rgba(8,10,16,0.25)'); tg.addColorStop(0.7, 'rgba(8,10,16,0.2)'); tg.addColorStop(1, 'rgba(8,10,16,0.9)');
        c.fillStyle = tg; c.fillRect(VR.x, VR.y, VR.w, VR.h);
      }
    } else {
      if (coverBlur) {
        const k = Math.max(VR.w / 48, VR.h / 27) * 1.1, w = 48 * k, h = 27 * k;
        c.save(); c.globalAlpha = 0.34;
        c.drawImage(coverBlur, VR.x + (VR.w - w) / 2, VR.y + (VR.h - h) / 2, w, h);
        c.restore();
        c.fillStyle = 'rgba(9,11,18,0.45)'; c.fillRect(VR.x, VR.y, VR.w, VR.h);
      }
      c.strokeStyle = 'rgba(216,192,138,0.06)'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(L.LW * 0.5, L.LH * 0.5, 260 + i * 140, 0, Math.PI * 2); c.stroke(); }
    }
    const vg = c.createRadialGradient(L.LW / 2, L.LH / 2, Math.min(L.LW, L.LH) * 0.35, L.LW / 2, L.LH / 2, Math.max(L.LW, L.LH) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = vg; c.fillRect(VR.x, VR.y, VR.w, VR.h);
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bk.cv, 0, 0); ctx.restore();
  // 떠다니는 빛 알갱이
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const sx = ((i * 197.3) % 1) + i * 0.618, px = VR.x + ((sx * 0.37 + time * (0.004 + (i % 5) * 0.002)) % 1) * VR.w;
    const py = VR.y + VR.h - (((i * 0.137 + time * (0.012 + (i % 7) * 0.004)) % 1) * VR.h);
    const r = 1.5 + (i % 4), al = 0.10 + 0.08 * Math.sin(time * 1.3 + i);
    ctx.fillStyle = i % 3 ? `rgba(47,224,200,${al})` : `rgba(255,150,70,${al})`;
    ctx.beginPath(); ctx.arc(px + Math.sin(time * 0.6 + i) * 14, py, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function center(text: string, y: number, font: string, color: string) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, L.LW / 2, y); ctx.textAlign = 'left';
}

function drawTitle(time: number) {
  const cy = L.LH * (L.portrait ? 0.14 : 0.16);
  if (!(coverImg.complete && coverImg.naturalWidth)) { // 표지를 못 읽었을 때만: 장식 슬라임
    const demo: [number, number, number, 0 | 1][] = [[-260, 40, 4, 0], [-120, 80, 2, 0], [150, 60, 3, 1], [270, 100, 1, 1], [40, 120, 1, 0]];
    for (const [dx, dy, s, side] of demo) drawSlime(ctx, L.LW / 2 + dx * (L.portrait ? 0.7 : 1), cy + 120 + dy, 110, s, side, { time, phase: dx });
  }
  // 제목 로고: 굵은 글꼴, 어두운 테두리, 청록 빛. 빛 번짐이 무거워서 한 번 그려 두고 붙여 넣는다
  {
    const key = [fontEpoch, cv.width, cv.height, L.LW].join('|');
    const lw = L.LW, lh = L.portrait ? 250 : 240;
    if (key !== logoKey || !logoCv) {
      logoCv = logoCv ?? document.createElement('canvas'); logoKey = key;
      logoCv.width = Math.ceil(lw * scale); logoCv.height = Math.ceil(lh * scale);
      const c = logoCv.getContext('2d')!; c.setTransform(scale, 0, 0, scale, 0, 0);
      const t = tr('title'); let fz = L.portrait ? 92 : 108;
      c.font = HF(fz); while (c.measureText(t).width > L.LW - 70 && fz > 40) c.font = HF(fz -= 4);
      const ty = 130;
      c.textAlign = 'center'; c.lineJoin = 'round';
      c.shadowColor = 'rgba(47,224,200,0.9)'; c.shadowBlur = 34 * scale;
      c.strokeStyle = '#061a1c'; c.lineWidth = fz * 0.16; c.strokeText(t, lw / 2, ty);
      c.shadowBlur = 0;
      const tg = c.createLinearGradient(0, ty - fz * 0.8, 0, ty + fz * 0.1);
      tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.45, '#bff7ee'); tg.addColorStop(1, '#39e3cc');
      c.fillStyle = tg; c.fillText(t, lw / 2, ty);
      c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = 8 * scale;
      c.font = `700 ${L.portrait ? 26 : 25}px system-ui, sans-serif`; c.fillStyle = '#f2f5fa';
      c.fillText(tr('subtitle'), lw / 2, ty + (L.portrait ? 52 : 54));
    }
    ctx.drawImage(logoCv, 0, cy + 6 - 130 + Math.sin(time * 1.4) * 3, lw, lh);
  }
  const k = 0.6 + 0.4 * Math.sin(time * 4);
  titleBtns = [];
  const pill = (id: string, t: string, cx: number, py: number, main: boolean, col: string) => {
    ctx.font = HF(main ? 38 : 24); const tw = ctx.measureText(t).width + (main ? 96 : 52), h = main ? 84 : 58;
    const x = cx - tw / 2, y = py - h / 2;
    titleBtns.push({ id, x, y, w: tw, h });
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.roundRect(x, y + 6, tw, h, h / 2); ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    if (main) {
      g.addColorStop(0, '#5ff2de'); g.addColorStop(1, '#17a895');
      for (let i = 3; i >= 1; i--) { ctx.strokeStyle = `rgba(47,224,200,${(0.10 + 0.10 * k) / i})`; ctx.lineWidth = i * 9; ctx.beginPath(); ctx.roundRect(x, y, tw, h, h / 2); ctx.stroke(); }
    } else { g.addColorStop(0, 'rgba(30,36,52,0.95)'); g.addColorStop(1, 'rgba(14,17,26,0.95)'); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, tw, h, h / 2); ctx.fill();
    if (inB({ x, y, w: tw, h })) { ctx.fillStyle = main ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.10)'; ctx.fill(); }
    ctx.strokeStyle = main ? '#d9fff8' : col; ctx.lineWidth = main ? 3 : 2; ctx.stroke();
    ctx.restore();
    ctx.font = HF(main ? 38 : 24); ctx.textAlign = 'center'; ctx.fillStyle = main ? '#06302b' : col;
    ctx.fillText(t, cx, py + (main ? 13 : 8)); ctx.textAlign = 'left';
    return tw;
  };
  const py0 = L.LH * (L.portrait ? 0.72 : 0.7);
  pill('play', '▶  ' + (allDone() ? tr('pzSelect') : tr('pzPlay', { n: nextPuzzle() + 1 })), L.LW / 2, py0, true, COL.ally);
  const small: [string, string, string][] = [];
  if (dailyOpen()) small.push(['daily', dailyDone() ? tr('dailyDone') : tr('daily'), dailyDone() ? '#9aa3b8' : '#7df5e4']);
  if (!allDone()) small.push(['lv', tr('pzSelect'), '#ffe14d']);
  small.push(['chal', run ? tr('chalContShort', { n: run.island }) : tr('chalShort'), '#ffb37a']);
  ctx.font = HF(24); const gap = 14, ws = small.map((q) => ctx.measureText(q[1]).width + 52);
  const py1 = py0 + (L.portrait ? 100 : 88); let sx0 = L.LW / 2 - (ws.reduce((a, b) => a + b, 0) + gap * (small.length - 1)) / 2;
  small.forEach((q, i) => {
    pill(q[0], q[1], sx0 + ws[i] / 2, py1, false, q[2]);
    if (q[0] === 'daily' && !dailyDone()) { // 아직 안 깬 오늘의 퍼즐: 빨간 점
      ctx.fillStyle = '#ff5a6a'; ctx.beginPath(); ctx.arc(sx0 + ws[i] - 10, py1 - 24, 8 + Math.sin(time * 5), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
    sx0 += ws[i] + gap;
  });
  const info = [tr('pzProg', { n: solved(), t: PUZZLES.length, s: stars() })];
  if (streak() > 0) info.push(tr('streak', { n: streak() }));
  if (save.best > 0) info.push(save.best > ISLANDS ? tr('bestClear', { n: save.clears }) : tr('best', { n: save.best }));
  ctx.save(); ctx.font = '600 19px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(6,8,13,0.85)'; ctx.lineWidth = 5; ctx.strokeText(info.join('   ·   '), L.LW / 2, py1 + (L.portrait ? 78 : 62));
  ctx.restore();
  center(info.join('   ·   '), py1 + (L.portrait ? 78 : 62), '600 19px system-ui, sans-serif', '#c3cadb');
  ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = 'rgba(200,210,230,0.45)'; ctx.textAlign = 'right';
  ctx.fillText('v' + VERSION, VR.x + VR.w - 12, VR.y + VR.h - 10); ctx.textAlign = 'left';
}

// ---------- 퍼즐 고르기 ----------
const lvCols = () => (L.portrait ? 5 : 10);
function drawLevels(time: number) {
  const n = PUZZLES.length, cols = lvCols(), rows = Math.ceil(n / cols), gap = L.portrait ? 16 : 14;
  const top = L.portrait ? 210 : 132, bot = L.portrait ? 70 : 56;
  const cs = Math.min((L.LW - (L.portrait ? 56 : 150) - gap * (cols - 1)) / cols, (L.LH - top - bot - gap * (rows - 1)) / rows);
  const gx = (L.LW - (cols * cs + (cols - 1) * gap)) / 2;
  center(tr('pzSelTitle'), L.portrait ? 126 : 66, HF(L.portrait ? 52 : 44), COL.text);
  center(tr('pzStars', { s: stars(), t: n * 3 }), L.portrait ? 172 : 104, HF(L.portrait ? 28 : 24), '#ffe14d');
  const fr = Math.min(n - 1, frontier());
  lvBtns = [];
  for (let i = 0; i < n; i++) {
    const x = gx + (i % cols) * (cs + gap), y = top + Math.floor(i / cols) * (cs + gap);
    lvBtns.push({ i, x, y, w: cs, h: cs });
    const st = save.pz?.[i] || 0, open = unlocked(i), T = THEMES[Math.floor(i / 10) % THEMES.length];
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.roundRect(x, y + 5, cs, cs, cs * 0.18); ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + cs);
    if (open) { g.addColorStop(0, T[0]); g.addColorStop(1, T[1]); } else { g.addColorStop(0, '#1a1e2a'); g.addColorStop(1, '#141722'); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, cs, cs, cs * 0.18); ctx.fill();
    const cur = i === fr && !st, kb = i === lvCur && !touchMode;
    if (open && inB({ x, y, w: cs, h: cs })) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); }
    if (cur) { ctx.shadowColor = COL.ally; ctx.shadowBlur = 12 + 8 * Math.sin(time * 4); }
    ctx.strokeStyle = cur ? COL.ally : st === 3 ? '#e9c95a' : open ? 'rgba(255,255,255,0.22)' : '#232838'; ctx.lineWidth = cur ? 3.5 : 2; ctx.stroke();
    ctx.shadowBlur = 0;
    if (kb) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.roundRect(x - 5, y - 5, cs + 10, cs + 10, cs * 0.2); ctx.stroke(); ctx.setLineDash([]); }
    ctx.textAlign = 'center';
    if (open) {
      ctx.font = HF(cs * 0.42); ctx.fillStyle = st ? '#ffffff' : '#dfe6f5';
      ctx.fillText(String(i + 1), x + cs / 2, y + cs * 0.52);
      ctx.font = `${Math.round(cs * 0.2)}px system-ui, sans-serif`;
      for (let k = 0; k < 3; k++) { ctx.fillStyle = k < st ? '#ffe14d' : 'rgba(0,0,0,0.35)'; ctx.fillText('★', x + cs / 2 + (k - 1) * cs * 0.24, y + cs * 0.84); }
    } else {
      // 자물쇠
      const cx = x + cs / 2, cy = y + cs / 2, u = cs * 0.1;
      ctx.strokeStyle = '#4a526a'; ctx.lineWidth = u * 0.7; ctx.beginPath(); ctx.arc(cx, cy - u * 0.8, u * 1.3, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#4a526a'; ctx.beginPath(); ctx.roundRect(cx - u * 2, cy - u * 0.8, u * 4, u * 3.2, u * 0.6); ctx.fill();
    }
    ctx.restore();
  }
  ctx.textAlign = 'left';
  if (!touchMode) center(tr('pzSelKeys'), L.LH - 22, '600 17px system-ui, sans-serif', COL.dim);
}

function drawHeader() {
  const y = L.portrait ? 90 : 50;
  if (battle && battle.puzzle) {
    ctx.font = HF(L.portrait ? 44 : 34); ctx.fillStyle = COL.text; ctx.textAlign = 'left';
    ctx.fillText(dailyMode ? tr('daily') : tr('pzTitle', { n: pzIndex + 1 }) + ` / ${PUZZLES.length}`, L.bx - 8 + homeW(), y + 4);
    return;
  }
  if (!run || !battle) return;
  ctx.font = HF(L.portrait ? 44 : 34); ctx.fillStyle = COL.text; ctx.textAlign = 'left';
  ctx.fillText(tr('island', { n: run.island }), L.bx - 8 + homeW(), y + 4);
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
  center(tr('cleared'), L.LH * (P ? 0.1 : 0.12), HF(P ? 58 : 56), COL.ally);
  center(tr('regen', { n: regenShown }), L.LH * (P ? 0.15 : 0.19), '600 24px system-ui, sans-serif', COL.text);
  if (run) {
    const n = run.roster.length, gap = 90;
    run.roster.forEach((s, i) => drawSlime(ctx, L.LW / 2 + (i - (n - 1) / 2) * gap, L.LH * (P ? 0.22 : 0.29), 86, s, 0, { time, phase: i * 2 }));
  }
  center(tr('pick'), L.LH * (P ? 0.31 : 0.42), HF(P ? 38 : 32), '#ffe14d');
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
    ctx.fillStyle = COL.ally; ctx.font = HF(P ? 36 : 34); ctx.fillText(tr(m.name), x + cw / 2, y + (P ? 58 : 70));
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
  center(endWon ? tr('won') : tr('lost'), L.LH * 0.34, HF(L.portrait ? 44 : 58), endWon ? COL.ally : COL.enemy);
  center(tr('reached', { n: endIsland, t: endTurns }), L.LH * 0.44, '600 26px system-ui, sans-serif', COL.text);
  drawSlime(ctx, L.LW / 2, L.LH * 0.58, 140, endWon ? 4 : 1, endWon ? 0 : 1, { time, phase: 0 });
  center(tr('again'), L.LH * 0.8, HF(30), `rgba(47,224,200,${0.6 + 0.4 * Math.sin(time * 4)})`);
}

let muteBtn = { x: 0, y: 0, w: 0, h: 0 };
let homeBtn = { x: -99, y: -99, w: 0, h: 0 };
let pcRetry = { x: -99, y: -99, w: 0, h: 0 };
let pcLevels = { x: -99, y: -99, w: 0, h: 0 };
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

function drawPClear(time: number, dt: number) {
  const P = L.portrait, t = sceneT;
  // 색종이
  for (const c of confetti) {
    c.life += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 900 * dt; c.vx *= 1 - 1.2 * dt; c.rot += c.vr * dt;
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - c.life / 2.6); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.scale(1, Math.cos(c.life * 9 + c.r));
    ctx.fillStyle = c.col; ctx.fillRect(-c.r, -c.r * 0.5, c.r * 2, c.r); ctx.restore();
  }
  confetti = confetti.filter((c) => c.life < 2.6);
  // 제목: 통 하고 커졌다 자리 잡음
  const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); };
  ctx.save(); ctx.translate(L.LW / 2, L.LH * (P ? 0.2 : 0.17)); const ts = ease(t / 0.35); ctx.scale(ts, ts);
  ctx.textAlign = 'center'; ctx.font = HF(P ? 64 : 70); ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(47,224,200,0.8)'; ctx.shadowBlur = 26; ctx.strokeStyle = '#061a1c'; ctx.lineWidth = 10; ctx.strokeText(tr(dailyMode ? 'dailyClear' : 'pzClear'), 0, 0);
  ctx.shadowBlur = 0; ctx.fillStyle = '#c9fbf3'; ctx.fillText(tr(dailyMode ? 'dailyClear' : 'pzClear'), 0, 0); ctx.restore();
  // 별: 하나씩 통통
  const sy = L.LH * (P ? 0.36 : 0.36), sgap = P ? 150 : 160, sr = P ? 58 : 60;
  for (let i = 0; i < 3; i++) {
    const t0 = 0.35 + i * 0.28, on = i < pzStars, k = on ? (t - t0) / 0.3 : 1;
    if (on && t >= t0 && starHeard <= i) { starHeard = i + 1; SFX.star(i); }
    const sc = on ? (k <= 0 ? 0 : ease(k)) : 1;
    ctx.save(); ctx.translate(L.LW / 2 + (i - 1) * sgap, sy + (i === 1 ? -14 : 0)); ctx.rotate((i - 1) * 0.14);
    const star = (r: number) => { ctx.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, rr = j % 2 ? r * 0.46 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); };
    ctx.lineJoin = 'round';
    star(sr); ctx.fillStyle = '#1c2231'; ctx.fill(); ctx.strokeStyle = '#323a50'; ctx.lineWidth = 4; ctx.stroke();
    if (on && sc > 0) {
      ctx.scale(sc, sc);
      ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 26 + 8 * Math.sin(time * 4 + i);
      const g = ctx.createLinearGradient(0, -sr, 0, sr); g.addColorStop(0, '#fff6b0'); g.addColorStop(0.5, '#ffd93b'); g.addColorStop(1, '#f59a12');
      star(sr); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#8a4a00'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(-sr * 0.22, -sr * 0.3, sr * 0.16, sr * 0.09, -0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6;
  center(tr('pzUsed', { n: pzUsed }) + '   ·   ' + tr('pzPar', { n: curPar }), L.LH * (P ? 0.48 : 0.5), '700 26px system-ui, sans-serif', COL.text);
  if (dailyMode) center(tr('streak', { n: streak() }) + '   ·   ' + tr('dailyBack'), L.LH * (P ? 0.48 : 0.5) + 36, '700 21px system-ui, sans-serif', '#ffe14d');
  ctx.restore();
  // 신난 슬라임(통통 뜀)
  const hop = Math.abs(Math.sin(time * 5)), sx = L.LW / 2, sy2 = L.LH * (P ? 0.6 : 0.645) + (dailyMode ? 16 : 0);
  drawSlime(ctx, sx, sy2 - hop * 26, 110, 3, 0, { time, phase: 0, squash: 1 + 0.22 * (0.5 - hop) });
  const last = !dailyMode && pzIndex + 1 >= PUZZLES.length;
  const pill = (txt: string, cx: number, cy: number, main: boolean) => {
    ctx.font = HF(main ? 32 : 22); const tw = Math.min(L.LW - 40, ctx.measureText(txt).width + (main ? 90 : 56)), h = main ? 72 : 52;
    const x = cx - tw / 2, y = cy - h / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.roundRect(x, y + 5, tw, h, h / 2); ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    if (main) { g.addColorStop(0, '#5ff2de'); g.addColorStop(1, '#17a895'); ctx.shadowColor = COL.ally; ctx.shadowBlur = 14 + 10 * Math.sin(time * 4); } else { g.addColorStop(0, '#2c3448'); g.addColorStop(1, '#1b2130'); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, tw, h, h / 2); ctx.fill(); ctx.shadowBlur = 0;
    const hot = inB({ x, y, w: tw, h });
    if (hot) { ctx.fillStyle = main ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.10)'; ctx.fill(); }
    ctx.strokeStyle = main ? '#d9fff8' : hot ? '#ffffff' : '#56648a'; ctx.lineWidth = main ? 3 : 2; ctx.stroke(); ctx.restore();
    ctx.font = HF(main ? 32 : 22); let fz = main ? 32 : 22; while (ctx.measureText(txt).width > tw - 30 && fz > 14) ctx.font = HF(--fz);
    ctx.textAlign = 'center'; ctx.fillStyle = main ? '#06302b' : COL.text; ctx.fillText(txt, cx, cy + fz * 0.34); ctx.textAlign = 'left';
    return { x, y, w: tw, h };
  };
  const by0 = L.LH * (P ? 0.74 : 0.8);
  pill(dailyMode ? tr('home') : last ? tr('pzAll') : tr('pzNext') + '  ▶', L.LW / 2, by0, true);
  const r1 = (touchMode ? '' : 'R  ') + tr('pzRetry'), r2 = (touchMode ? '' : 'L  ') + tr('pzSelect');
  ctx.font = HF(22); const w1 = ctx.measureText(r1).width + 56, w2 = ctx.measureText(r2).width + 56, gp = 16, x0 = L.LW / 2 - (w1 + w2 + gp) / 2, by = by0 + 76;
  pcRetry = pill(r1, x0 + w1 / 2, by, false);
  pcLevels = pill(r2, x0 + w1 + gp + w2 / 2, by, false);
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
let last = performance.now(), time = 0;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt; sceneT += dt;
  if (battle) battle.update(dt);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  bg(time);
  if (scene === 'title') drawTitle(time);
  else if (scene === 'battle' && battle) { drawHeader(); battle.draw(ctx, L, time); }
  else if (scene === 'reward') drawReward(time);
  else if (scene === 'pclear') drawPClear(time, dt);
  else if (scene === 'levels') drawLevels(time);
  else drawEnd(time);
  if (sceneT < 0.22) { ctx.fillStyle = `rgba(6,8,13,${0.7 * (1 - sceneT / 0.22)})`; ctx.fillRect(VR.x, VR.y, VR.w, VR.h); }
  drawMute();
  if (scene !== 'title') drawHome(); else homeBtn = { x: -99, y: -99, w: 0, h: 0 };
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 시험용 손잡이(포털판 빌드 `npm run portal`에서는 넣지 않는다)
if (import.meta.env.MODE !== 'portal') (window as unknown as { __ss: unknown }).__ss = { get battle() { return battle; }, get scene() { return scene; }, get run() { return run; }, L: () => L, wrap, startPuzzle, startDaily, PUZZLES, DAILY, save, btns: () => ({ titleBtns, lvBtns, pcRetry, pcLevels }) };
