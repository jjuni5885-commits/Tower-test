// 앱 뼈대: 캔버스, 고정 시간 간격 루프, 입력, 장면 전환, 저장
import { Ui } from '../ui/kit';
import { loadSave, writeSave, type SaveData } from '../core/save';
import { audio } from '../core/audio';
import { LANG, setLang } from '../core/i18n';
import { assets } from '../core/assets';
import { BattleScene, type BattleCtx } from '../ui/battle';
import { MenuScene, TitleScene } from '../ui/menus';
import { STAGE_BY_ID, STAGES } from '../data/campaign';
import { buildStageConfig, tutorialConfig, dailyConfig, dailyOp, expeditionConfig, arenaConfig, type ArenaSetup, EXP_FLOORS } from './modes';
import { CARD_BY_ID, CARDS } from '../data/cards';
import { applyUnlocks, ensureQuests, stat } from './progress';
import { todayStr, Rng } from '../core/rng';
import { L, tr } from '../core/i18n';
import type { MatchConfig } from '../sim/match';
import { ACHIEVEMENTS } from '../data/progress';

export interface Scene { update(dt: number): void; draw(ctx: CanvasRenderingContext2D): void }

export class App {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  ui = new Ui();
  save: SaveData;
  scene!: Scene;
  W = 1280; H = 720;
  scale = 1; dpr = 1;
  toasts: { text: string; t: number; color: string }[] = [];
  private last = 0;
  private fpsAcc = 0;
  lang: 'ko' | 'en' = LANG;
  portrait = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.save = loadSave();
    if (this.save.lang) setLang(this.save.lang);
    this.lang = this.save.lang ?? LANG;
    audio.vol = { master: this.save.settings.master, sfx: this.save.settings.sfx, music: this.save.settings.music };
    ensureQuests(this.save);
    applyUnlocks(this.save);
    // 연속 접속(일일 작전 연속)
    this.save.lastPlay = todayStr();
    this.persist();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindInput();
    this.scene = new TitleScene(this);
    audio.setMood('menu', 0);
    void assets.init();
    requestAnimationFrame((t) => this.frame(t));
  }

  setLanguage(l: 'ko' | 'en') { setLang(l); this.lang = l; this.save.lang = l; this.persist(); }

  persist() { writeSave(this.save); }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.dpr = Math.min(2.5, window.devicePixelRatio || 1);
    this.portrait = h > w * 1.05;
    // 논리 해상도: 높이 720 기준, 폭은 화면비에 맞춤(1100~1700)
    const aspect = w / Math.max(1, h);
    this.H = 720;
    this.W = Math.round(Math.max(1100, Math.min(1700, 720 * aspect)));
    this.scale = Math.min(w / this.W, h / this.H);
    this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
  }

  private toLogical(cx: number, cy: number): [number, number] {
    const w = window.innerWidth, h = window.innerHeight;
    const ox = (w - this.W * this.scale) / 2, oy = (h - this.H * this.scale) / 2;
    return [(cx - ox) / this.scale, (cy - oy) / this.scale];
  }

  private bindInput() {
    const c = this.canvas, ui = this.ui;
    let activeId = -1;
    c.addEventListener('pointerdown', (e) => {
      audio.unlock();
      if (e.pointerType === 'touch' && !ui.touchUI) ui.touchUI = true;
      if (activeId !== -1 && e.pointerId !== activeId) return;
      activeId = e.pointerId;
      try { c.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
      const [x, y] = this.toLogical(e.clientX, e.clientY);
      ui.down = true; ui.downX = x; ui.downY = y; ui.mx = x; ui.my = y;
      e.preventDefault();
    });
    c.addEventListener('pointermove', (e) => {
      if (activeId !== -1 && e.pointerId !== activeId) return;
      const [x, y] = this.toLogical(e.clientX, e.clientY); ui.mx = x; ui.my = y;
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return;
      activeId = -1;
      const [x, y] = this.toLogical(e.clientX, e.clientY);
      ui.mx = x; ui.my = y;
      if (ui.down && Math.hypot(x - ui.downX, y - ui.downY) < 24) ui.taps.push({ x: ui.downX, y: ui.downY, used: false });
      ui.down = false;
      if (e.pointerType === 'touch') { ui.mx = -999; ui.my = -999; }
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => {
      audio.unlock();
      if (!ui.keys.has(e.key)) ui.pressed.add(e.key);
      ui.keys.add(e.key);
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { ui.keys.delete(e.key); });
    window.addEventListener('blur', () => { ui.keys.clear(); ui.down = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.persist(); });
    window.addEventListener('wheel', (e) => { ui.wheel += e.deltaY; }, { passive: true });
  }

  toast(text: string, color = '#ffcf3a') { this.toasts.push({ text, t: 0, color }); if (this.toasts.length > 7) this.toasts.shift(); }

  private frame(t: number) {
    const dt = Math.min(0.1, Math.max(0, (t - (this.last || t)) / 1000));
    this.last = t;
    this.fpsAcc += dt;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#120e18'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const w = window.innerWidth, h = window.innerHeight;
    const ox = (w - this.W * this.scale) / 2, oy = (h - this.H * this.scale) / 2;
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, ox * this.dpr, oy * this.dpr);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, this.W, this.H); ctx.clip();
    this.ui.begin(ctx, this.W, this.H, dt);
    try {
      this.scene.update(dt);
      this.scene.draw(ctx);
    } catch (err) {
      // 화면 오류가 나도 멈추지 않게: 기록하고 메뉴로
      console.error(err);
      this.toast(tr('오류가 나서 메뉴로 돌아왔어요', 'Something went wrong, back to menu'), '#ff8a8a');
      this.scene = new MenuScene(this);
    }
    this.drawToasts(ctx, dt);
    ctx.restore();
    if (this.portrait) this.rotateHint(ctx, w, oy + this.H * this.scale, h);
    this.ui.end();
    this.canvas.style.cursor = this.ui.cursor;
    requestAnimationFrame((tt) => this.frame(tt));
  }

  /** 세로로 든 휴대폰: 아래 빈 곳에 가로로 돌리라는 안내(돌아가는 휴대폰 그림) */
  private rotateHint(ctx: CanvasRenderingContext2D, w: number, top: number, h: number) {
    if (h - top < 90) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const cx = w / 2, cy = top + Math.min(110, (h - top) / 2);
    const k = (this.fpsAcc % 2.4) / 2.4;
    const a = k < 0.2 ? 0 : k < 0.6 ? ((k - 0.2) / 0.4) : 1;
    const e = a * a * (3 - 2 * a);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-e * Math.PI / 2);
    ctx.fillStyle = '#1A1423'; ctx.beginPath(); ctx.roundRect(-21, -36, 42, 72, 9); ctx.fill();
    ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#4aa3ff'; ctx.beginPath(); ctx.roundRect(-15, -27, 30, 50, 3); ctx.fill();
    ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(0, 29, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.font = '800 17px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(tr('휴대폰을 가로로 돌리면 크게 보여요', 'Rotate your phone for a bigger view'), cx, cy + 66, w - 24);
  }

  private drawToasts(ctx: CanvasRenderingContext2D, dt: number) {
    // 결과 창이 떠 있을 때는 창 위 빈 띠에 한 번에 하나씩(별, 보상 글자를 가리지 않게)
    const queue = this.scene instanceof BattleScene && this.scene.settled;
    let y = queue ? 27 : 130;
    for (const t of queue ? this.toasts.slice(0, 1) : this.toasts) {
      t.t += dt * (queue ? 1.7 : 1);
      const a = t.t < 0.2 ? t.t / 0.2 : t.t > 2.6 ? Math.max(0, 1 - (t.t - 2.6) / 0.4) : 1;
      ctx.globalAlpha = a;
      ctx.font = `800 20px system-ui`;
      const tw = Math.min(this.W - 40, ctx.measureText(t.text).width + 40);
      ctx.fillStyle = '#1A1423'; ctx.beginPath(); ctx.roundRect(this.W / 2 - tw / 2, y - 20 + 4, tw, 40, 14); ctx.fill();
      ctx.fillStyle = t.color; ctx.beginPath(); ctx.roundRect(this.W / 2 - tw / 2, y - 20, tw, 40, 14); ctx.fill();
      ctx.strokeStyle = '#1A1423'; ctx.lineWidth = 3; ctx.stroke();
      this.ui.text(t.text, this.W / 2, y, 19, '#1A1423', 'center', 800, tw - 20);
      ctx.globalAlpha = 1;
      y += 50;
    }
    this.toasts = this.toasts.filter((t) => t.t < 3);
  }

  // ---------- 장면 전환 ----------
  goHub(page = 'hub') { audio.setMood('menu', 0); this.scene = new MenuScene(this, page); }

  battle(cfg: MatchConfig, ctx: BattleCtx) {
    cfg.turnTime = this.save.settings.turnTime;
    this.scene = new BattleScene(this, cfg, ctx);
  }

  startTutorial() {
    this.battle(tutorialConfig(), { mode: 'tutorial', tank: 'vulcan', title: tr('첫 발', 'First Shot'), onExit: () => { /* 결과 화면에서 처리 */ } });
  }

  startStage(id: string) {
    const st = STAGE_BY_ID[id] ?? STAGES[0];
    const s = this.save;
    const tank = s.selTank;
    const cfg = buildStageConfig(st, tank, [...s.loadout], this.traitMods(tank));
    const idx = STAGES.indexOf(st);
    const next = STAGES[idx + 1];
    this.battle(cfg, {
      mode: 'campaign', stageId: st.id, tank, title: `${st.ch}-${st.n}  ${L(st.name)}`, sub: L(st.intro),
      onExit: (win, r) => { if (r) this.announce(r); void win; },
      onRetry: () => this.startStage(id),
      onNext: next ? () => (s.stages[st.id]?.[0] ? this.startStage(next.id) : this.startStage(id)) : () => this.goHub('campaign'),
      nextLabel: next ? tr('다음 스테이지', 'Next Stage') : tr('캠페인', 'Campaign'),
    });
  }

  traitMods(tank: string) {
    const ms = this.save.mastery[tank];
    const t = TANKS_TRAIT(tank, ms?.trait ?? -1);
    return t ? [t] : [];
  }

  announce(r: import('./progress').MatchReward) {
    for (const u of r.unlocks) {
      const [k, v] = u.split(':');
      if (k === 'tank') this.toast(tr('새 탱크 해금!', 'New tank unlocked!'), '#7bd84a');
      else if (k === 'gold') this.toast(tr(`패스 보상: 골드 ${v}`, `Pass reward: ${v} gold`));
      else this.toast(tr('패스 보상 획득!', 'Pass reward unlocked!'), '#c4a0ff');
    }
    for (const a of r.achievements) {
      const d = ACHIEVEMENTS.find((x) => x.id === a);
      this.toast(d ? tr(`업적: ${d.name.ko} +100 골드`, `Achievement: ${d.name.en} +100 gold`) : tr('업적 달성! +100 골드', 'Achievement! +100 gold'), '#8fd8ff');
    }
    if (r.questsDone.length) this.toast(tr('미션 완료! 퀘스트에서 받기', 'Mission complete! Claim in Quests'), '#ffcf3a');
  }

  startDaily() {
    const s = this.save, op = dailyOp(todayStr());
    const cfg = dailyConfig(op, s.selTank, [...s.loadout]);
    cfg.units[0].mods = this.traitMods(s.selTank);
    this.battle(cfg, {
      mode: 'daily', tank: s.selTank, title: tr('일일 특수 작전', 'Daily Special Op'), sub: op.rules.map((r) => L(r.name)).join(' + '),
      onExit: (_w, r) => {
        const sc = (this.scene as BattleScene).dailyScore;
        const today = todayStr();
        if (sc > (s.dailyBest[today] ?? 0)) s.dailyBest[today] = sc;
        if (s.dailyLast !== today) { s.dailyStreak = s.dailyLast === todayStr(-1) ? s.dailyStreak + 1 : 1; s.dailyLast = today; s.gold += 100 + Math.min(7, s.dailyStreak) * 20; this.toast(tr(`일일 작전 연속 ${s.dailyStreak}일! 보너스 골드`, `Daily streak ${s.dailyStreak}! Bonus gold`)); }
        this.persist();
        if (r) this.announce(r);
      },
      onRetry: () => this.startDaily(),
    });
  }

  // ---------- 원정 ----------
  startExpedition(asc: number) {
    const s = this.save;
    s.exp = { floor: 0, asc, seed: Math.floor(Math.random() * 1e9), tank: s.selTank, cards: [], hp: 1, gold: 0, choices: null, shop: null, done: false, lost: false };
    this.persist();
    this.goHub('expedition');
  }

  expeditionFight() {
    const s = this.save, e = s.exp; if (!e) return;
    const mods = [...e.cards.map((id) => CARD_BY_ID[id]?.mods ?? {}), ...this.traitMods(e.tank)];
    const cfg: MatchConfig = expeditionConfig(e.floor, e.asc, e.seed, e.tank, [...s.loadout], mods, e.hp);
    const kind = EXP_FLOORS[e.floor];
    this.battle(cfg, {
      mode: 'expedition', tank: e.tank, title: tr(`원정 ${e.floor + 1}층`, `Expedition Floor ${e.floor + 1}`), sub: kind === 'boss' ? tr('보스전!', 'BOSS FIGHT!') : kind === 'elite' ? tr('정예전', 'Elite fight') : tr('전투', 'Battle'),
      onExit: (win, r, m) => {
        const me = m.units.find((u) => u.ai < 0)!;
        if (r) this.announce(r);
        if (!win) { e.lost = true; this.persist(); return; }
        e.gold += 40 + e.floor * 12;
        e.hp = Math.min(1, Math.max(0.3, me.hp / me.maxHp + 0.2));
        if (kind === 'boss') {
          e.done = true;
          s.ascUnlocked = Math.max(s.ascUnlocked, Math.min(10, e.asc + 1));
          stat(s, 'expClears');
          s.stats.ascension = Math.max(s.stats.ascension ?? 0, e.asc);
          s.gold += 300 + e.asc * 100;
        } else {
          e.choices = this.rollCards(e, kind === 'elite');
          e.floor++;
          if (e.floor === 5) stat(s, 'expFloor5');
        }
        this.persist();
      },
      onRetry: undefined,
      onNext: () => this.goHub('expedition'),
      nextLabel: tr('원정 계속', 'Continue'),
    });
  }

  rollCards(e: NonNullable<SaveData['exp']>, elite: boolean): string[] {
    const r = new Rng(e.seed + e.floor * 31 + e.cards.length * 7);
    const pick = (): string => {
      const roll = r.next();
      const rar = roll < (elite ? 0.18 : 0.06) ? 'legend' : roll < (elite ? 0.6 : 0.36) ? 'rare' : 'common';
      const pool = CARDS.filter((c) => c.rarity === rar);
      return pool[r.int(0, pool.length - 1)].id;
    };
    const out = new Set<string>();
    let guard = 0;
    while (out.size < 3 && guard++ < 50) out.add(pick());
    return [...out];
  }

  startArena(a: ArenaSetup) {
    const seed = Math.floor(Math.random() * 1e9);
    const cfg = arenaConfig(a, seed);
    if (cfg.units[0]) cfg.units[0].mods = this.traitMods(a.tank);
    this.battle(cfg, { mode: 'arena', tank: a.tank, title: a.mode === 'hotseat' ? tr('로컬 2인 대전', 'Local Versus') : tr('커스텀 아레나', 'Custom Arena'), onExit: (_w, r) => { if (r) this.announce(r); }, onRetry: () => this.startArena(a) });
  }
}

import { TANK_BY_ID } from '../data/tanks';
function TANKS_TRAIT(tank: string, trait: number) {
  const t = TANK_BY_ID[tank]; if (!t || trait < 0) return null;
  return t.traits[trait]?.mods ?? null;
}
