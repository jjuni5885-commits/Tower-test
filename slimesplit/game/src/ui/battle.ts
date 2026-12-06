// 전투 화면: 입력, 미리보기, 단계별 재생
import { State, Unit, Ev, Action, clone, apply, endTurn, reach, unitAt, mass, DX, DY, actionsOf, puzzleApply } from '../sim/rules';
import { ALLY, ENEMY } from '../game/mutations';
import { RULES } from '../sim/config';
import { COL, drawTile, drawSlime, arrow, drawHand, slimeRadius } from '../render/art';
import { tr, touchMode, Key } from '../core/i18n';
import { SFX } from '../core/sfx';
import { STEPS, Target } from './guide';

export interface Layout { LW: number; LH: number; bx: number; by: number; cell: number; px: number; py: number; pw: number; ph: number; portrait: boolean; fs: number }
export function makeLayout(w: number, h: number): Layout {
  if (h > w * 1.05) {
    const LH = Math.round(Math.max(1100, Math.min(1700, (720 * h) / w)));
    return { LW: 720, LH, bx: 24, by: 130, cell: 84, px: 24, py: 668, pw: 672, ph: LH - 690, portrait: true, fs: 1.45 };
  }
  // 가로 폰(낮은 화면)은 옆 글자를 조금 키운다
  return { LW: 1280, LH: 720, bx: 44, by: 96, cell: 88, px: 800, py: 56, pw: 440, ph: 620, portrait: false, fs: h < 500 ? 1.15 : 1 };
}

interface Seg { from: Unit[]; to: Unit[]; evs: Ev[]; dur: number }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; r: number }
interface Btn { id: string; x: number; y: number; w: number; h: number }
interface Plan { from: number; to: number; strikes: { dir: number; dst: number }[] }

export class Battle {
  S: State;
  hist: State[] = [];
  sel = -1;
  ghost = -1;
  splitMode = false;
  cursor = -1;
  lastDir = 1;
  hoverCell = -1;
  hoverSub = { x: 0, y: 0 };
  pending: { eid: number; atk: number } | null = null; // 터치: 첫 터치는 미리보기, 같은 곳 다시 터치하면 공격
  anim: { segs: Seg[]; i: number; t: number; done: () => void } | null = null;
  parts: Particle[] = [];
  plans: Plan[] = [];
  doomed = new Set<number>();
  loss = 0;
  doom = false;
  buttons: Btn[] = [];
  shake = 0;
  hitStop = 0;
  clock = 0;
  wob = new Map<number, number>();   // 출렁임 시작 시각
  hurt = new Map<number, number>();  // 맞아서 하얗게 번쩍인 시각
  glows: { x: number; y: number; t: number; color: string }[] = [];
  intro = false; // 첫 섬 목표 카드
  pops: { x: number; y: number; t: number; text: string; color: string; n?: number }[] = [];
  flash: { x: number; y: number; t: number }[] = [];
  tutorial: boolean;
  foeCats = false; // 이 섬 적 변이가 촉매 폭주
  step = -1; // 첫 섬 따라 하기 단계(-1 끝)
  onTurnStart: () => void;
  onResult: (r: 1 | 2) => void;
  // 퍼즐 모드: 적 차례 없음, 수 제한
  puzzle: { par: number; limit: number; hint: Key | null } | null = null;
  start: State | null = null;
  failed = false;
  coach: { ax: number; ay: number; ex: number; ey: number; side: number } | null = null; // 퍼즐 1~2판: 손가락으로 누를 곳

  constructor(S: State, tutorial: boolean, onTurnStart: () => void, onResult: (r: 1 | 2) => void, puzzle?: { par: number; limit: number; hint: Key | null }) {
    this.S = S; this.tutorial = tutorial; this.onTurnStart = onTurnStart; this.onResult = onResult;
    this.S.ev = null;
    if (puzzle) { this.puzzle = puzzle; this.S.actionsLeft = 99; this.start = clone(S); }
    if (tutorial && S.turn === 1) { this.step = 0; this.intro = true; }
    this.computePreview();
  }

  // ---------- 규칙 연결 ----------
  private play(before: Unit[], evs: Ev[], done: () => void) {
    const segs: Seg[] = [];
    let prev = before, acc: Ev[] = [];
    for (const e of evs) {
      if (e.t === 'snap') {
        const big = acc.some((a) => a.t === 'split' || a.t === 'piece' || a.t === 'gone');
        segs.push({ from: prev, to: e.units, evs: acc, dur: big ? 0.42 : acc.some((a) => a.t === 'move') ? 0.24 : 0.18 });
        prev = e.units; acc = [];
      } else acc.push(e);
    }
    segs.push({ from: prev, to: this.S.units.map((u) => ({ ...u })), evs: acc, dur: acc.some((e) => e.t !== 'phase' && e.t !== 'intent') ? 0.2 : 0.01 });
    this.anim = { segs, i: 0, t: 0, done };
    this.startSeg();
  }

  private act(a: Action) {
    if (this.anim || this.S.result) return;
    const before = this.S.units.map((u) => ({ ...u }));
    const snap = clone(this.S); snap.ev = null;
    this.S.ev = [];
    if (!(this.puzzle ? puzzleApply(this.S, a) : apply(this.S, a))) { this.S.ev = null; return; }
    this.hist.push(snap);
    if (this.step >= 0 && !STEPS[this.step]?.target) this.step = -1;
    const evs = this.S.ev; this.S.ev = null;
    this.sel = -1; this.ghost = -1; this.splitMode = false;
    this.play(before, evs, () => this.afterChange());
  }

  get used() { return this.S.turn - 1; }

  retry() {
    if (!this.start || this.anim) return;
    this.S = clone(this.start); this.S.ev = null;
    this.hist = []; this.failed = false; this.sel = -1; this.ghost = -1; this.splitMode = false; this.pending = null;
  }

  endTurn() {
    if (this.puzzle) return;
    if (this.anim || this.S.result) return;
    const before = this.S.units.map((u) => ({ ...u }));
    this.S.ev = [];
    endTurn(this.S);
    const evs = this.S.ev; this.S.ev = null;
    this.sel = -1; this.ghost = -1; this.splitMode = false; this.hist = [];
    this.plans = []; this.doomed.clear();
    this.play(before, evs, () => {
      this.afterChange();
      if (!this.S.result) this.onTurnStart();
    });
  }

  undo() {
    if (this.anim || !this.hist.length) return;
    this.S = this.hist.pop()!;
    this.failed = false;
    this.sel = -1; this.ghost = -1; this.splitMode = false;
    this.computePreview();
  }

  private afterChange() {
    if (this.S.result) { const r = this.S.result; setTimeout(() => this.onResult(r as 1 | 2), 500); return; }
    if (this.puzzle && this.used >= this.puzzle.limit) { this.failed = true; SFX.deny(); }
    this.computePreview();
  }

  // 지금 턴을 끝내면 적이 무엇을 하는지(결정적이라 실제와 같다)
  computePreview() {
    if (this.puzzle) { this.plans = []; this.doomed.clear(); this.loss = 0; this.doom = false; return; }
    const p = clone(this.S); p.ev = [];
    endTurn(p);
    const plans = new Map<number, Plan>();
    const pos = new Map(this.S.units.map((u) => [u.id, u.y * this.S.w + u.x]));
    this.doomed.clear();
    for (const e of p.ev!) {
      if (e.t === 'move') {
        const pl = plans.get(e.id) ?? { from: e.path[0], to: e.path[1], strikes: [] };
        pl.to = e.path[1]; plans.set(e.id, pl);
      } else if (e.t === 'hit' && e.src > 0) {
        const src = this.S.units.find((u) => u.id === e.src);
        if (!src || src.side !== 1) continue;
        const pl = plans.get(e.src) ?? { from: pos.get(e.src)!, to: pos.get(e.src)!, strikes: [] };
        pl.strikes.push({ dir: e.dir, dst: e.dst });
        plans.set(e.src, pl);
        if (pos.has(e.dst)) this.doomed.add(e.dst);
      }
    }
    this.plans = [...plans.values()];
    this.loss = mass(this.S, 0) - mass(p, 0);
    this.doom = p.result === 2;
  }

  // ---------- 입력 ----------
  private cellOf(L: Layout, x: number, y: number): number {
    const cx = Math.floor((x - L.bx) / L.cell), cy = Math.floor((y - L.by) / L.cell);
    if (cx < 0 || cy < 0 || cx >= this.S.w || cy >= this.S.h) return -1;
    return cy * this.S.w + cx;
  }

  private sideFromSub(sx: number, sy: number): number {
    // 적 칸 안에서 누른 위치 → 때리는 쪽(공격 방향은 그 반대편으로)
    if (Math.abs(sx) > Math.abs(sy)) return sx > 0 ? 3 : 1;
    return sy > 0 ? 0 : 2;
  }

  attackPlan(u: Unit, e: Unit, pref: number): { to: number; atk: number } | null {
    const R = new Set(reach(this.S, u));
    const cur = u.y * this.S.w + u.x;
    const cands: { to: number; atk: number; score: number }[] = [];
    for (let atk = 0; atk < 4; atk++) {
      const ax = e.x - DX[atk], ay = e.y - DY[atk];
      if (ax < 0 || ay < 0 || ax >= this.S.w || ay >= this.S.h) continue;
      const c = ay * this.S.w + ax;
      if (!R.has(c)) continue;
      cands.push({ to: c, atk, score: (atk === pref ? 100 : 0) + (c === this.ghost ? 50 : 0) + (c === cur ? 30 : 0) });
    }
    cands.sort((a, b) => b.score - a.score);
    return cands[0] ?? null;
  }

  private mySel(): Unit | undefined { return this.S.units.find((u) => u.id === this.sel && u.side === 0 && !u.acted); }

  private guideTarget(): Target { return this.step >= 0 && STEPS[this.step] ? STEPS[this.step].target : null; }

  // 따라 하기 중: 정해진 곳만 받는다. 처리했으면 true
  private guideClick(c: number, btn: string | null): boolean {
    const st = STEPS[this.step];
    if (!st || !st.target) return false;
    const t = st.target;
    if (t.kind === 'button') { if (btn === t.id) { this.step++; this.button(btn); } return true; }
    if (btn || c !== t.y * this.S.w + t.x) return true;
    if (st.sel) { const u = unitAt(this.S, t.x, t.y); if (u) { this.sel = u.id; this.step++; SFX.select(); } return true; }
    const a = typeof st.act === 'function' ? st.act(this.S) : st.act;
    if (a) { this.step++; this.act(a); }
    return true;
  }

  click(L: Layout, x: number, y: number, prefDir = -1) {
    if (this.intro) { this.intro = false; return; }
    if (this.anim || this.S.result) return;
    if (this.guideTarget()) {
      const b = this.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      this.guideClick(this.cellOf(L, x, y), b ? b.id : null);
      return;
    }
    for (const b of this.buttons) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { this.button(b.id); return; }
    if (this.failed) return;
    const c = this.cellOf(L, x, y);
    if (c < 0) { this.sel = -1; this.ghost = -1; this.splitMode = false; return; }
    const sx = (x - L.bx) / L.cell - (c % this.S.w) - 0.5, sy = (y - L.by) / L.cell - Math.floor(c / this.S.w) - 0.5;
    this.cellAction(c, prefDir >= 0 ? prefDir : this.sideFromSub(sx, sy));
  }

  cellAction(c: number, prefAtk: number) {
    const x = c % this.S.w, y = (c / this.S.w) | 0;
    const t = unitAt(this.S, x, y);
    const u = this.mySel();
    if (!t || t.side !== 1) this.pending = null;
    if (this.splitMode && u) {
      const dx = x - u.x, dy = y - u.y;
      if (Math.abs(dx) + Math.abs(dy) === 1) { this.act({ k: 'split', id: u.id, axis: dx !== 0 ? 0 : 1 }); return; }
      this.splitMode = false;
    }
    if (t && t.side === 0) {
      this.sel = t.acted ? -1 : t.id; this.ghost = -1; this.splitMode = false;
      if (!t.acted) SFX.select((t.x / (this.S.w - 1)) * 1.6 - 0.8);
      return;
    }
    if (!u) return;
    if (t && t.side === 1) {
      const p = this.attackPlan(u, t, prefAtk);
      if (!p) return;
      this.pending = null;
      this.act({ k: 'act', id: u.id, to: p.to, atk: p.atk });
      return;
    }
    if (reach(this.S, u).includes(c)) this.act({ k: 'act', id: u.id, to: c, atk: -1 }); // 한 번 누르면 이동(되돌리기 있음)
    else { this.sel = -1; this.ghost = -1; }
  }

  button(id: string) {
    SFX.button();
    if (id === 'end') this.endTurn();
    else if (id === 'undo') this.undo();
    else if (id === 'retry') this.retry();
    else if (id === 'split') this.toggleSplit();
  }

  toggleSplit() {
    const u = this.mySel();
    if (!u || u.size < 2) return;
    this.splitMode = !this.splitMode; this.ghost = -1;
  }

  hover(L: Layout, x: number, y: number) {
    this.hoverCell = this.cellOf(L, x, y);
    if (this.hoverCell >= 0) {
      this.hoverSub = { x: (x - L.bx) / L.cell - (this.hoverCell % this.S.w) - 0.5, y: (y - L.by) / L.cell - Math.floor(this.hoverCell / this.S.w) - 0.5 };
    }
  }

  key(k: string) {
    if (this.intro) { if (k === ' ' || k === 'Enter') this.intro = false; return; }
    if (this.anim) return;
    const gt = this.guideTarget();
    if (gt) { if ((k === ' ' || k === 'Enter') && gt.kind === 'button') this.guideClick(-1, gt.id); return; }
    const S = this.S;
    if (this.puzzle && (k === 'r' || k === 'R' || (k === ' ' && this.failed))) { this.retry(); return; }
    if (this.failed && k !== 'z' && k !== 'Z') return;
    if (k === ' ') { this.endTurn(); return; }
    if (k === 'z' || k === 'Z') { this.undo(); return; }
    if (k === 's' || k === 'S') { this.toggleSplit(); return; }
    if (k === 'Escape') { this.sel = -1; this.ghost = -1; this.splitMode = false; return; }
    if (k === 'Tab') {
      const mine = S.units.filter((u) => u.side === 0 && !u.acted).sort((a, b) => a.id - b.id);
      if (!mine.length) return;
      const i = mine.findIndex((u) => u.id === this.sel);
      const n = mine[(i + 1) % mine.length];
      this.sel = n.id; this.ghost = -1; this.cursor = n.y * S.w + n.x; SFX.select();
      return;
    }
    const dirs: Record<string, number> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
    if (k in dirs) {
      const d = dirs[k];
      const u = this.mySel();
      if (this.splitMode && u) { this.act({ k: 'split', id: u.id, axis: d === 1 || d === 3 ? 0 : 1 }); return; }
      if (this.cursor < 0) this.cursor = u ? u.y * S.w + u.x : 0;
      const x = (this.cursor % S.w) + DX[d], y = ((this.cursor / S.w) | 0) + DY[d];
      if (x >= 0 && y >= 0 && x < S.w && y < S.h) { this.cursor = y * S.w + x; this.lastDir = d; }
      return;
    }
    if (k === 'Enter' && this.cursor >= 0) this.cellAction(this.cursor, this.lastDir);
  }

  // ---------- 재생 ----------
  private startSeg() {
    const a = this.anim!;
    const seg = a.segs[a.i];
    if (!seg) return;
    if (a.i > 0) this.landed(a.segs[a.i - 1]);
    const pan = (cx: number) => (cx / (this.S.w - 1)) * 1.6 - 0.8;
    for (const e of seg.evs) {
      if (e.t === 'move') { const d = seg.from.find((u) => u.id === e.id); SFX.move(d ? pan(d.x) : 0); }
      else if (e.t === 'hit') { const d = seg.from.find((u) => u.id === e.dst), sr = seg.from.find((u) => u.id === e.src); if (d) { SFX.hit(pan(d.x), (sr?.size ?? 1) >= 3); this.hurt.set(d.id, this.clock); this.wob.set(d.id, this.clock); this.glows.push({ x: d.x, y: d.y, t: 0, color: d.side ? COL.enemy : COL.ally }); } if (sr) this.wob.set(sr.id, this.clock); }
      else if (e.t === 'split') { const d = seg.from.find((u) => u.id === e.id); if (d) SFX.split(pan(d.x)); }
      else if (e.t === 'gone') { const gx = e.at % this.S.w; if (e.why === 'fall') SFX.fall(pan(gx)); else if (e.why === 'pop') SFX.pop(pan(gx)); else SFX.splat(pan(gx)); }
      else if (e.t === 'merge') { const h = seg.to.find((u) => u.id === e.into); if (h) { SFX.merge(pan(h.x)); this.wob.set(h.id, this.clock + 0.15); } }
      else if (e.t === 'phase' && e.p === 'enemy') SFX.enemyTurn();
    }
    for (const e of seg.evs) {
      if (e.t === 'hit') {
        const d = seg.from.find((u) => u.id === e.dst);
        if (d) { this.flash.push({ x: d.x, y: d.y, t: 0 }); this.shake = Math.max(this.shake, 0.26); this.hitStop = 0.09; }
      } else if (e.t === 'gone') {
        const x = e.at % this.S.w, y = (e.at / this.S.w) | 0;
        this.burst(x, y, e.side, e.why === 'fall' ? 8 : 16 + e.size * 6, e.why === 'fall');
        if (e.side === 1) this.pop(x, y, tr(e.why === 'fall' ? 'fxPit' : 'fxPop'), '#ffe14d');
      } else if (e.t === 'split') {
        const d = seg.from.find((u) => u.id === e.id);
        if (d) { this.burst(d.x, d.y, d.side, 10, false); if (d.side === 1) this.pop(d.x, d.y, tr('fxSplit'), '#ffb37a'); }
      } else if (e.t === 'merge') {
        const h = seg.to.find((u) => u.id === e.into);
        if (h && h.side === 0) { this.pop(h.x, h.y, tr('fxMerge'), COL.ally); this.burst(h.x, h.y, 0, 14, false); }
      }
    }
  }

  // 같은 순간 같은 글이면 하나로 모아 가운데에 띄운다
  // 앞 구간에서 움직였던 슬라임이 내려앉음: 출렁
  private landed(seg: Seg) {
    for (const b of seg.to) {
      const a = seg.from.find((u) => u.id === b.id);
      if (!a || a.x !== b.x || a.y !== b.y) this.wob.set(b.id, this.clock);
    }
  }
  wobble(id: number) {
    const t0 = this.wob.get(id); if (t0 === undefined) return 0;
    const t = this.clock - t0; if (t < 0) return 0;
    if (t > 1) { this.wob.delete(id); return 0; }
    return 0.3 * Math.exp(-5 * t) * Math.cos(17 * t);
  }
  hurtK(id: number) { const t0 = this.hurt.get(id); if (t0 === undefined) return 0; const t = this.clock - t0; return t < 0.25 ? 1 - t / 0.25 : 0; }

  private pop(x: number, y: number, text: string, color: string) {
    const o = this.pops.find((q) => q.t === 0 && q.text === text);
    if (o) { o.n = (o.n || 1) + 1; o.x += (x - o.x) / o.n; o.y += (y - o.y) / o.n; return; }
    this.pops = this.pops.filter((q) => Math.abs(q.x - x) + Math.abs(q.y - y) > 1.5); // 가까운 옛 글은 새 글에 자리를 내줌
    this.pops.push({ x, y, t: 0, text, color });
  }

  private L: Layout | null = null;
  private burst(cx: number, cy: number, side: 0 | 1, n: number, fall: boolean) {
    const L = this.L; if (!L) return;
    const x = L.bx + (cx + 0.5) * L.cell, y = L.by + (cy + 0.5) * L.cell;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (fall ? 20 : 80 + Math.random() * 160);
      this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (fall ? 0 : 60), life: 0, max: 0.4 + Math.random() * 0.4, color: side === 0 ? COL.ally : COL.enemy, r: 2 + Math.random() * 4 });
    }
  }

  update(dt: number) {
    if (this.hitStop > 0) { this.hitStop -= dt; dt = Math.min(dt, 0.004); }
    this.clock += dt;
    for (const g of this.glows) g.t += dt;
    this.glows = this.glows.filter((g) => g.t < 0.6);
    for (const q of this.pops) q.t += dt;
    this.pops = this.pops.filter((q) => q.t < 1);
    if (this.anim) {
      const a = this.anim;
      a.t += this.hitStop > 0 ? 0 : dt;
      while (this.anim && a.t >= a.segs[a.i].dur) {
        a.t -= a.segs[a.i].dur;
        a.i++;
        if (a.i >= a.segs.length) { this.landed(a.segs[a.segs.length - 1]); this.anim = null; a.done(); break; }
        this.startSeg();
      }
    }
    for (const p of this.parts) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.vx *= 0.96; }
    this.parts = this.parts.filter((p) => p.life < p.max);
    for (const f of this.flash) f.t += dt;
    this.flash = this.flash.filter((f) => f.t < 0.3);
    this.shake = Math.max(0, this.shake - dt);
  }

  // ---------- 그리기 ----------
  draw(ctx: CanvasRenderingContext2D, L: Layout, time: number) {
    this.L = L;
    const S = this.S, c = L.cell;
    const sh = this.shake > 0 ? (Math.random() - 0.5) * 14 * this.shake / 0.26 : 0;
    ctx.save();
    ctx.translate(sh, sh * 0.6);
    // 금속 연금 링 테두리
    const bw = S.w * c, bh = S.h * c;
    ctx.fillStyle = '#0a0c12';
    ctx.beginPath(); ctx.roundRect(L.bx - 14, L.by - 14, bw + 28, bh + 28, 18); ctx.fill();
    const mg = ctx.createLinearGradient(L.bx, L.by - 14, L.bx + bw, L.by + bh);
    mg.addColorStop(0, COL.metalHi); mg.addColorStop(0.5, COL.metal); mg.addColorStop(1, '#4a3f2c');
    ctx.strokeStyle = mg; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(L.bx - 10, L.by - 10, bw + 20, bh + 20, 14); ctx.stroke();
    for (let i = 0; i < S.w * S.h; i++) drawTile(ctx, S.tiles[i], L.bx + (i % S.w) * c, L.by + ((i / S.w) | 0) * c, c, i * 7 + 3, time);

    const cc = (cell: number) => ({ x: L.bx + ((cell % S.w) + 0.5) * c, y: L.by + (((cell / S.w) | 0) + 0.5) * c });
    const u = this.mySel();

    // 갈 수 있는 칸
    if (u && !this.anim) {
      ctx.fillStyle = 'rgba(47,224,200,0.13)';
      for (const r of reach(S, u)) { const x = r % S.w, y = (r / S.w) | 0; ctx.fillRect(L.bx + x * c + 3, L.by + y * c + 3, c - 6, c - 6); }
    }
    if (this.cursor >= 0 && !this.anim) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.strokeRect(L.bx + (this.cursor % S.w) * c + 2, L.by + ((this.cursor / S.w) | 0) * c + 2, c - 4, c - 4); ctx.setLineDash([]);
    }

    // 적 차례 미리보기(빨간 길과 공격)
    if (!this.anim && !S.result) {
      for (const p of this.plans) {
        const a = cc(p.from), b = cc(p.to);
        if (p.from !== p.to) arrow(ctx, a.x, a.y, b.x, b.y, 'rgba(255,77,94,0.55)', 3, true);
        for (const st of p.strikes) {
          const ex = b.x + DX[st.dir] * c * 0.62, ey = b.y + DY[st.dir] * c * 0.62;
          arrow(ctx, b.x + DX[st.dir] * c * 0.2, b.y + DY[st.dir] * c * 0.2, ex, ey, COL.danger, 5);
        }
      }
    }

    // 코어 빛이 석판에 비침
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const v of S.units) {
      const p = cc(v.y * S.w + v.x), r = c * (0.7 + 0.1 * v.size);
      const g = ctx.createRadialGradient(p.x, p.y + c * 0.15, 0, p.x, p.y + c * 0.15, r);
      g.addColorStop(0, v.side ? 'rgba(255,122,47,0.16)' : 'rgba(47,224,200,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y + c * 0.15 - r, r * 2, r * 2);
    }
    for (const gl of this.glows) {
      const p = cc(gl.y * S.w + gl.x), r = c * (0.4 + gl.t * 2.2), al = (1 - gl.t / 0.6) * 0.5;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(0.4, gl.color + '55'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }
    ctx.restore();

    // 슬라임
    this.drawUnits(ctx, L, time);

    // 위험 표시(이번 적 차례에 맞을 아군)
    if (!this.anim) {
      for (const id of this.doomed) {
        const t = S.units.find((v) => v.id === id); if (!t) continue;
        const p = cc(t.y * S.w + t.x), r = slimeRadius(c, t.size) * 1.25;
        ctx.strokeStyle = `rgba(255,77,94,${0.5 + 0.4 * Math.sin(time * 8)})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // 고른 슬라임 표시, 유령 이동, 공격 미리보기
    if (u && !this.anim) {
      const p = cc(u.y * S.w + u.x);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, slimeRadius(c, u.size) * 1.3 + Math.sin(time * 6) * 2, 0, Math.PI * 2); ctx.stroke();
      const pk = (time * 1.2) % 1;
      ctx.strokeStyle = `rgba(47,224,200,${0.6 * (1 - pk)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, slimeRadius(c, u.size) * (1.3 + pk * 0.9), 0, Math.PI * 2); ctx.stroke();
      if (this.ghost >= 0) { const g = cc(this.ghost); drawSlime(ctx, g.x, g.y, c, u.size, 0, { time, phase: 0, ghost: true }); }
      if (this.splitMode) {
        for (const ax of [0, 1] as const) {
          const t = clone(S); t.ev = null;
          if (!apply(t, { k: 'split', id: u.id, axis: ax })) continue;
          const ds = ax === 0 ? [1, 3] : [0, 2];
          for (const d of ds) arrow(ctx, p.x, p.y, p.x + DX[d] * c * 0.85, p.y + DY[d] * c * 0.85, COL.ally, 4);
        }
      } else {
        if (this.puzzle) this.drawSides(ctx, L, u, time);
        this.drawAttackPreview(ctx, L, u, time);
      }
    }

    // 효과
    for (const f of this.flash) {
      const p = cc(f.y * S.w + f.x);
      ctx.strokeStyle = `rgba(255,255,255,${1 - f.t / 0.3})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, c * (0.25 + f.t * 1.6), 0, Math.PI * 2); ctx.stroke();
    }
    for (const q of this.parts) {
      ctx.globalAlpha = 1 - q.life / q.max; ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const q of this.pops) {
      const p = { x: L.bx + (q.x + 0.5) * c, y: L.by + (q.y + 0.5) * c }, k = q.t;
      const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.6 : 1.2 - Math.min(0.2, (k - 0.15));
      ctx.save();
      ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      ctx.translate(p.x, p.y - c * 0.5 - k * c * 0.6); ctx.scale(sc, sc);
      ctx.font = `900 ${Math.round(c * 0.36)}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.shadowColor = q.color; ctx.shadowBlur = 18;
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,10,16,0.9)'; ctx.strokeText(q.text, 0, 0);
      ctx.fillStyle = q.color; ctx.fillText(q.text, 0, 0);
      ctx.restore();
    }

    // 퍼즐: 수를 다 씀
    if (this.failed && !this.anim) {
      const bw = S.w * c, bh = S.h * c;
      ctx.fillStyle = 'rgba(6,8,14,0.72)'; ctx.fillRect(L.bx, L.by, bw, bh);
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.round(c * 0.5)}px system-ui, sans-serif`; ctx.fillStyle = '#ffb15e';
      ctx.fillText(tr('pzOut'), L.bx + bw / 2, L.by + bh / 2 - c * 0.1);
      ctx.font = `700 ${Math.round(c * 0.28)}px system-ui, sans-serif`; ctx.fillStyle = `rgba(232,238,247,${0.7 + 0.3 * Math.sin(time * 4)})`;
      ctx.fillText(tr(touchMode ? 'pzOutSubT' : 'pzOutSub'), L.bx + bw / 2, L.by + bh / 2 + c * 0.5);
      ctx.textAlign = 'left';
    }

    ctx.restore();
    this.drawPanel(ctx, L, time);
    this.drawGuide(ctx, L, time);
  }

  // 퍼즐: 고른 슬라임이 때릴 수 있는 적의 옆마다 작은 화살표
  private drawSides(ctx: CanvasRenderingContext2D, L: Layout, u: Unit, time: number) {
    const S = this.S, c = L.cell, R = new Set(reach(S, u));
    const k = 0.55 + 0.45 * Math.sin(time * 5);
    for (const e of S.units) {
      if (e.side !== 1) continue;
      for (let atk = 0; atk < 4; atk++) {
        const ax = e.x - DX[atk], ay = e.y - DY[atk];
        if (ax < 0 || ay < 0 || ax >= S.w || ay >= S.h || !R.has(ay * S.w + ax)) continue;
        const cx = L.bx + (e.x + 0.5) * c - DX[atk] * c * 0.44, cy = L.by + (e.y + 0.5) * c - DY[atk] * c * 0.44;
        const fx = DX[atk], fy = DY[atk], r = c * 0.11;
        ctx.fillStyle = `rgba(255,255,255,${0.45 + 0.45 * k})`;
        ctx.beginPath();
        ctx.moveTo(cx + fx * r, cy + fy * r);
        ctx.lineTo(cx - fx * r - fy * r, cy - fy * r + fx * r);
        ctx.lineTo(cx - fx * r + fy * r, cy - fy * r - fx * r);
        ctx.closePath(); ctx.fill();
      }
    }
  }

  private drawPuzzlePanel(ctx: CanvasRenderingContext2D, L: Layout, time: number) {
    const S = this.S, P = this.puzzle!;
    this.buttons = [];
    const fs = L.fs;
    ctx.save();
    ctx.translate(L.px, L.py); ctx.scale(fs, fs);
    const x = 0, w = L.pw / fs;
    let y = 0;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    // 목표
    ctx.font = '800 24px system-ui, sans-serif'; ctx.fillStyle = COL.enemy;
    y = wrap(ctx, tr('pzGoal'), x, y - 4, w, 30) + 18;
    // 남은 수
    const left = Math.max(0, P.limit - this.used);
    ctx.font = '700 22px system-ui, sans-serif'; ctx.fillStyle = COL.dim;
    ctx.fillText(tr('pzLeft'), x, y + 26);
    const lw2 = ctx.measureText(tr('pzLeft')).width + 16;
    ctx.font = '900 48px system-ui, sans-serif'; ctx.fillStyle = left === 0 ? COL.danger : left === 1 ? '#ffb15e' : COL.ally;
    ctx.fillText(String(left), x + lw2, y + 34);
    for (let i = 0; i < P.limit; i++) {
      ctx.fillStyle = i < left ? COL.ally : '#2a3140';
      ctx.beginPath(); ctx.arc(x + lw2 + 50 + i * 26, y + 18, 9, 0, Math.PI * 2); ctx.fill();
    }
    y += 52;
    ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = '#ffe14d';
    ctx.fillText('★★★ ' + tr('pzPar', { n: P.par }), x, y + 10);
    y += 30;
    // 단추
    const bh = 64;
    const btn = (id: string, bx: number, by: number, bw: number, label: string, on: boolean, main = false) => {
      this.buttons.push({ id, x: L.px + bx * fs, y: L.py + by * fs, w: bw * fs, h: bh * fs });
      const pulse = main && this.failed;
      ctx.fillStyle = main ? (pulse ? `rgba(47,224,200,${0.75 + 0.25 * Math.sin(time * 6)})` : '#1f6f66') : on ? '#2a3244' : '#181c26';
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill();
      ctx.strokeStyle = main ? COL.ally : '#3c4660'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = on ? (pulse ? '#06221f' : COL.text) : '#4b546a';
      ctx.textAlign = 'center'; ctx.font = `700 ${main ? 22 : 19}px system-ui, sans-serif`;
      ctx.fillText(label, bx + bw / 2, by + bh / 2 + 8);
      ctx.textAlign = 'left';
    };
    const third = (w - 20) / 3;
    const su = this.mySel();
    btn('undo', x, y, third, tr('undo'), this.hist.length > 0);
    btn('retry', x + third + 10, y, third, tr('pzRetry'), this.used > 0 || this.failed, this.failed);
    btn('split', x + (third + 10) * 2, y, third, tr('split'), !!su && su.size >= 2);
    y += bh + 22;
    // 이 판 도움말
    const big = L.portrait; // 폰 세로: 글자를 키움(판 아래 자리가 넉넉함)
    if (P.hint) { ctx.font = `700 ${big ? 24 : 20}px system-ui, sans-serif`; ctx.fillStyle = '#ffe14d'; y = wrap(ctx, tr(P.hint), x, y, w, big ? 32 : 27) + 14; }
    ctx.fillStyle = COL.dim; ctx.font = `${big ? 19 : 16}px system-ui, sans-serif`;
    const lines = [this.splitMode ? tr('hintSplitAxis') : tr('pzKeys1')];
    if (!L.portrait && !touchMode) lines.push(tr('pzKeys'));
    for (const ln of lines) { y = wrap(ctx, ln, x, y, w, L.portrait ? 26 : 22) + 8; }
    ctx.restore();
  }

  // 따라 하기: 누를 곳만 밝히고 손가락과 큰 안내 글
  private drawGuide(ctx: CanvasRenderingContext2D, L: Layout, time: number) {
    if (this.intro) { this.drawIntro(ctx, L, time); return; }
    let st: { text: Key; target: Target } | undefined;
    let handAt: { x: number; y: number } | null = null;
    if (this.coach) {
      if (this.anim || this.S.result || this.failed || this.used > 0) return;
      const k = this.coach, u = this.mySel();
      if (!u) st = { text: 'pcSel', target: { kind: 'unit', x: k.ax, y: k.ay } };
      else {
        st = { text: 'pcHit', target: { kind: 'cell', x: k.ex, y: k.ey } };
        handAt = { x: L.bx + (k.ex + 0.5 - DX[k.side] * 0.3) * L.cell, y: L.by + (k.ey + 0.5 - DY[k.side] * 0.3) * L.cell };
      }
    } else {
      if (this.step < 0 || this.anim || this.S.result) return;
      st = STEPS[this.step];
    }
    if (!st) return;
    const S = this.S, c = L.cell, t = st.target;
    let hx = 0, hy = 0;
    if (t) {
      let rx: number, ry: number, rw: number, rh: number;
      if (t.kind === 'button') {
        const b = this.buttons.find((b) => b.id === t.id);
        if (!b) return;
        rx = b.x; ry = b.y; rw = b.w; rh = b.h;
      } else { rx = L.bx + t.x * c; ry = L.by + t.y * c; rw = c; rh = c; }
      // 둘레를 어둡게(구멍 뚫린 덮개)
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.rect(0, 0, L.LW, L.LH);
      ctx.roundRect(rx - 6, ry - 6, rw + 12, rh + 12, 14);
      ctx.fill('evenodd');
      ctx.strokeStyle = `rgba(255,225,77,${0.6 + 0.4 * Math.sin(time * 6)})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(rx - 6, ry - 6, rw + 12, rh + 12, 14); ctx.stroke();
      ctx.restore();
      hx = rx + rw / 2; hy = ry + rh / 2;
      if (handAt) { hx = handAt.x; hy = handAt.y; }
      // 구덩이로 갈라 날리기 단계: 조각이 날아갈 길을 미리 그림
      if (this.step === 3) {
        const p = (x: number, y: number) => ({ x: L.bx + (x + 0.5) * c, y: L.by + (y + 0.5) * c });
        const a = p(4, 1), l = p(3, 1), r = p(5, 1);
        arrow(ctx, a.x, a.y, l.x, l.y, '#ffe14d', 4, true); arrow(ctx, a.x, a.y, r.x, r.y, '#ffe14d', 4, true);
        const f = p(4, 2);
        drawSlime(ctx, f.x, f.y, c, 4, 0, { time, phase: 0, ghost: true });
      }
      if (this.step === 6) { const f = { x: L.bx + 2.5 * c, y: L.by + 3.5 * c }; drawSlime(ctx, f.x, f.y, c, 1, 0, { time, phase: 0, ghost: true }); }
      drawHand(ctx, hx, hy, c * 0.7, time);
    }
    // 안내 글: 판 위쪽에 큰 띠
    const fs = L.portrait ? 30 : 26;
    ctx.font = `800 ${fs}px system-ui, sans-serif`;
    const text = tr(st.text);
    const bw = S.w * c + 20, x = L.bx - 10;
    const lines: string[] = [];
    let line = '';
    for (const w of text.split(' ')) { const tt = line ? line + ' ' + w : w; if (ctx.measureText(tt).width > bw - 40 && line) { lines.push(line); line = w; } else line = tt; }
    if (line) lines.push(line);
    const bh = lines.length * (fs + 10) + 24;
    const y = t && t.kind !== 'button' && hy < L.by + S.h * c * 0.45 ? L.by + S.h * c - bh + 6 : L.by - 6;
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 14); ctx.fill();
    ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffe14d'; ctx.textAlign = 'center';
    lines.forEach((ln, i) => ctx.fillText(ln, x + bw / 2, y + 14 + fs + i * (fs + 10)));
    ctx.textAlign = 'left';
  }

  // 첫 섬 시작 전 목표 카드
  private drawIntro(ctx: CanvasRenderingContext2D, L: Layout, time: number) {
    ctx.save();
    ctx.fillStyle = 'rgba(5,7,12,0.98)'; ctx.fillRect(-2000, -2000, L.LW + 4000, L.LH + 4000);
    const cx = L.LW / 2, cy = L.LH / 2, big = L.portrait ? 40 : 44, sm = L.portrait ? 26 : 24;
    const wrap = (t: string, f: number, maxW: number) => { ctx.font = `800 ${f}px system-ui, sans-serif`; const out: string[] = []; let ln = ''; for (const w of t.split(' ')) { const tt = ln ? ln + ' ' + w : w; if (ctx.measureText(tt).width > maxW && ln) { out.push(ln); ln = w; } else ln = tt; } if (ln) out.push(ln); return out; };
    const maxW = Math.min(L.LW - 60, 900);
    const a = wrap(tr(this.puzzle ? 'pcIntro' : 'goal'), big, maxW), b = wrap(tr(this.puzzle ? 'pcIntro2' : 'goal2'), sm, maxW);
    let y = cy - (a.length * (big + 12) + b.length * (sm + 10) + 70) / 2 + big;
    ctx.textAlign = 'center';
    ctx.font = `900 ${big}px system-ui, sans-serif`; ctx.fillStyle = '#ffe14d'; ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 20;
    for (const ln of a) { ctx.fillText(ln, cx, y); y += big + 12; }
    ctx.shadowBlur = 0;
    ctx.font = `700 ${sm}px system-ui, sans-serif`; ctx.fillStyle = '#e8eef7';
    y += 6;
    for (const ln of b) { ctx.fillText(ln, cx, y); y += sm + 10; }
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 4);
    ctx.font = `700 ${sm}px system-ui, sans-serif`; ctx.fillStyle = COL.ally;
    ctx.fillText(tr('goalGo'), cx, y + 30);
    ctx.restore();
  }

  private drawAttackPreview(ctx: CanvasRenderingContext2D, L: Layout, u: Unit, time: number) {
    const S = this.S, c = L.cell;
    let e: Unit | undefined, pref = -1;
    if (touchMode) {
      if (!this.pending) return;
      e = S.units.find((v) => v.id === this.pending!.eid); pref = this.pending.atk;
    } else {
      if (this.hoverCell < 0) return;
      e = unitAt(S, this.hoverCell % S.w, (this.hoverCell / S.w) | 0);
      pref = this.sideFromSub(this.hoverSub.x, this.hoverSub.y);
    }
    if (!e || e.side !== 1) return;
    const plan = this.attackPlan(u, e, pref);
    if (!plan) return;
    const t = clone(S); t.ev = [];
    apply(t, { k: 'act', id: u.id, to: plan.to, atk: plan.atk });
    const cc = (cell: number) => ({ x: L.bx + ((cell % S.w) + 0.5) * c, y: L.by + (((cell / S.w) | 0) + 0.5) * c });
    const from = cc(plan.to), tgt = cc(e.y * S.w + e.x);
    if (plan.to !== u.y * S.w + u.x) drawSlime(ctx, from.x, from.y, c, u.size, 0, { time, phase: 0, ghost: true });
    arrow(ctx, from.x, from.y, tgt.x - DX[plan.atk] * c * 0.15, tgt.y - DY[plan.atk] * c * 0.15, '#fff', 5);
    for (const ev of t.ev!) {
      if (ev.t === 'piece') { const p = cc(ev.to); drawSlime(ctx, p.x, p.y, c, ev.size, ev.side, { time, phase: 0, ghost: true }); }
      if (ev.t === 'gone') {
        const p = cc(ev.at);
        ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 4;
        const r = c * 0.16;
        ctx.beginPath(); ctx.moveTo(p.x - r, p.y - r); ctx.lineTo(p.x + r, p.y + r); ctx.moveTo(p.x + r, p.y - r); ctx.lineTo(p.x - r, p.y + r); ctx.stroke();
      }
    }
  }

  private drawUnits(ctx: CanvasRenderingContext2D, L: Layout, time: number) {
    const c = L.cell, S = this.S;
    const px = (x: number) => L.bx + (x + 0.5) * c, py = (y: number) => L.by + (y + 0.5) * c;
    if (!this.anim) {
      const list = S.units.slice().sort((a, b) => a.y - b.y);
      for (const u of list) drawSlime(ctx, px(u.x), py(u.y), c, u.size, u.side, { time, phase: u.id * 1.7, dim: u.side === 0 && u.acted, squash: 1 + this.wobble(u.id), flash: this.hurtK(u.id) });
      return;
    }
    const seg = this.anim.segs[this.anim.i];
    const k = Math.min(1, this.anim.t / seg.dur), e = 1 - (1 - k) * (1 - k);
    const toMap = new Map(seg.to.map((u) => [u.id, u]));
    const fromMap = new Map(seg.from.map((u) => [u.id, u]));
    const draws: { y: number; f: () => void }[] = [];
    for (const a of seg.from) {
      const b = toMap.get(a.id);
      if (b) {
        const x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e, sz = a.size + (b.size - a.size) * e;
        const hop = a.x !== b.x || a.y !== b.y ? Math.sin(Math.PI * k) * c * 0.22 : 0;
        const st = hop ? 0.32 * Math.sin(Math.PI * k) * (a.x !== b.x ? 1 : -1) : 0; // 가는 방향으로 늘어남
        draws.push({ y, f: () => drawSlime(ctx, px(x), py(y) - hop, c, sz, a.side, { time, phase: a.id * 1.7, squash: 1 + st + this.wobble(a.id), flash: this.hurtK(a.id) }) });
        continue;
      }
      const mg = seg.evs.find((v) => v.t === 'merge' && v.from === a.id) as Extract<Ev, { t: 'merge' }> | undefined;
      if (mg) {
        const host = toMap.get(mg.into);
        if (host) {
          const x = a.x + (host.x - a.x) * e, y = a.y + (host.y - a.y) * e;
          draws.push({ y, f: () => drawSlime(ctx, px(x), py(y), c, a.size, a.side, { time, phase: a.id, scale: 1 - 0.6 * e, squash: 1.3 }) });
        }
        continue;
      }
      const split = seg.evs.some((v) => v.t === 'split' && v.id === a.id);
      draws.push({ y: a.y, f: () => drawSlime(ctx, px(a.x), py(a.y), c, a.size, a.side, { time, phase: a.id, scale: split ? 1 + 0.4 * e : 1 + e, alpha: 1 - Math.min(1, e * (split ? 2.5 : 1.6)), squash: split ? 1.5 : 1 }) });
    }
    for (const b of seg.to) {
      if (fromMap.has(b.id)) continue;
      const pc = seg.evs.find((v) => v.t === 'piece' && v.id === b.id) as Extract<Ev, { t: 'piece' }> | undefined;
      if (pc) {
        const fx = pc.from % S.w, fy = (pc.from / S.w) | 0;
        const x = fx + (b.x - fx) * e, y = fy + (b.y - fy) * e;
        const arc = Math.sin(Math.PI * k) * c * 0.35;
        for (let g = 3; g >= 1; g--) {
          const kg = Math.max(0, k - g * 0.09), eg = 1 - (1 - kg) * (1 - kg);
          const gx = fx + (b.x - fx) * eg, gy = fy + (b.y - fy) * eg, ga = Math.sin(Math.PI * kg) * c * 0.35;
          if (kg > 0) draws.push({ y: gy - 0.01, f: () => drawSlime(ctx, px(gx), py(gy) - ga, c, b.size, b.side, { time, phase: b.id, scale: 0.6 + 0.4 * eg, alpha: 0.12 * (4 - g) }) });
        }
        draws.push({ y, f: () => drawSlime(ctx, px(x), py(y) - arc, c, b.size, b.side, { time, phase: b.id, squash: 1 + 0.4 * Math.sin(Math.PI * k), scale: 0.6 + 0.4 * e }) });
      } else draws.push({ y: b.y, f: () => drawSlime(ctx, px(b.x), py(b.y), c, b.size, b.side, { time, phase: b.id, alpha: e }) });
    }
    draws.sort((a, b) => a.y - b.y).forEach((d) => d.f());
  }

  private drawPanel(ctx: CanvasRenderingContext2D, L: Layout, time: number) {
    if (this.puzzle) { this.drawPuzzlePanel(ctx, L, time); return; }
    const S = this.S;
    this.buttons = [];
    const fs = L.fs;
    ctx.save();
    ctx.translate(L.px, L.py); ctx.scale(fs, fs);
    const x = 0, w = L.pw / fs;
    let y = 0;
    ctx.textBaseline = 'alphabetic';
    // 질량 막대
    const pm = mass(S, 0), em = mass(S, 1);
    ctx.font = '600 20px system-ui, sans-serif'; ctx.fillStyle = COL.ally; ctx.textAlign = 'left';
    ctx.fillText(`${tr('you')} ${pm}`, x, y + 20);
    ctx.fillStyle = COL.enemy; ctx.textAlign = 'right';
    ctx.fillText(`${tr('enemy')} ${em}`, x + w, y + 20);
    const tot = Math.max(1, pm + em), bar = w * (pm / tot);
    ctx.fillStyle = COL.allyDeep; ctx.fillRect(x, y + 30, bar, 10);
    ctx.fillStyle = COL.enemyDeep; ctx.fillRect(x + bar, y + 30, w - bar, 10);
    y += 70;
    // 행동 수
    ctx.textAlign = 'left'; ctx.fillStyle = COL.dim; ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(tr('moves'), x, y);
    for (let i = 0; i < actionsOf(S); i++) {
      ctx.fillStyle = i < S.actionsLeft ? COL.ally : '#2a3140';
      ctx.beginPath(); ctx.arc(x + 90 + i * 30, y - 6, 10, 0, Math.PI * 2); ctx.fill();
    }
    y += 30;
    // 미리보기 한 줄
    ctx.font = '600 19px system-ui, sans-serif';
    if (!this.anim) {
      const hits = this.doomed.size;
      ctx.fillStyle = this.doom ? COL.danger : this.loss > 0 ? '#ffb15e' : hits ? '#ffe08a' : '#7fe3a8';
      ctx.fillText(this.doom ? tr('doom') : this.loss > 0 ? tr('loss', { n: this.loss }) : hits ? tr('hits', { n: hits }) : tr('safe'), x, y);
    }
    y += 30;
    // 단추
    const bh = 64, pulse = S.actionsLeft === 0 && !this.anim;
    const btn = (id: string, bx: number, by: number, bw: number, label: string, on: boolean, main = false) => {
      this.buttons.push({ id, x: L.px + bx * fs, y: L.py + by * fs, w: bw * fs, h: bh * fs });
      ctx.fillStyle = main ? (pulse ? `rgba(47,224,200,${0.75 + 0.25 * Math.sin(time * 6)})` : '#1f6f66') : on ? '#2a3244' : '#181c26';
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill();
      ctx.strokeStyle = main ? COL.ally : '#3c4660'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = on ? (main && pulse ? '#06221f' : COL.text) : '#4b546a';
      ctx.textAlign = 'center'; ctx.font = `700 ${main ? 24 : 19}px system-ui, sans-serif`;
      ctx.fillText(label, bx + bw / 2, by + bh / 2 + 8);
      ctx.textAlign = 'left';
    };
    btn('end', x, y, w, tr('endTurn'), true, true);
    y += bh + 14;
    const half = (w - 14) / 2;
    const su = this.mySel();
    btn('undo', x, y, half, tr('undo'), this.hist.length > 0);
    btn('split', x + half + 14, y, half, tr('split'), !!su && su.size >= 2);
    y += bh + 26;
    // 안내
    ctx.fillStyle = COL.dim; ctx.font = `${L.portrait ? 19 : 16}px system-ui, sans-serif`;
    const lines = [this.splitMode ? tr('hintSplitAxis') : tr('keys1')];
    if (!L.portrait && !touchMode) lines.push(tr('keys2'));
    for (const ln of lines) { y = wrap(ctx, ln, x, y, w, L.portrait ? 26 : 22) + 8; }
    // 변이 표시
    const tags: [string, string][] = [];
    for (const m of ALLY) { const n = S.mods?.['p.' + m.id] || 0; if (n) tags.push([tr(m.name) + (n > 1 ? ' x' + n : ''), COL.ally]); }
    for (const m of ENEMY) if (S.mods?.['e.' + m.id] || (m.id === 'cats' && this.foeCats)) tags.push([tr(m.name), COL.enemy]);
    if (tags.length) {
      ctx.font = '700 15px system-ui, sans-serif'; let tx = x; y += 12;
      for (const [t, col] of tags) {
        const tw = ctx.measureText(t).width + 20;
        if (tx + tw > x + w) { tx = x; y += 32; }
        ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(tx, y, tw, 26, 13); ctx.stroke();
        ctx.fillStyle = col; ctx.fillText(t, tx + 10, y + 18); tx += tw + 8;
      }
    }
    ctx.restore();
  }
}

export function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, lh: number): number {
  const words = text.split(' ');
  let line = '';
  for (const wd of words) {
    const t = line ? line + ' ' + wd : wd;
    if (ctx.measureText(t).width > w && line) { ctx.fillText(line, x, y + lh); y += lh; line = wd; } else line = t;
  }
  if (line) { ctx.fillText(line, x, y + lh); y += lh; }
  return y;
}

