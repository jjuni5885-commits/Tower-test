// 전투 장면: 고정 시간 간격 시뮬 + 보간 없는 60Hz 스텝(주사율 무관) + HUD + 결과 화면
import { Match, DT, type MatchConfig, type Unit } from '../sim/match';
import { AiBrain } from '../sim/ai';
import { BattleView } from '../render/battleView';
import { drawBanner } from '../render/fx';
import { drawPortrait } from '../render/tankArt';
import { INK, rr, outlineText, shade, celFill, FONT } from '../render/style';
import { Ui, drawIcon } from './kit';
import { L, tr } from '../core/i18n';
import { audio } from '../core/audio';
import { ITEM_BY_ID } from '../data/items';
import { PASS } from '../data/progress';
import { settleMatch, nextRewardHint, questProgress, type MatchReward } from '../game/progress';
import type { App, Scene } from '../game/app';
import { TANK_BY_ID } from '../data/tanks';
import { QUESTS } from '../data/progress';
import { masteryLevel, progText } from '../game/progress';

export interface BattleCtx {
  mode: 'campaign' | 'expedition' | 'daily' | 'arena' | 'tutorial';
  stageId?: string;
  tank: string;
  title: string;
  sub?: string;
  onExit: (win: boolean, reward: MatchReward | null, m: Match) => void;
  onRetry?: () => void;
  onNext?: () => void;
  nextLabel?: string;
}

export class BattleScene implements Scene {
  m: Match;
  view: BattleView;
  brains: AiBrain[];
  acc = 0;
  paused = false;
  aiming = false;
  charging = false;
  chargeDir = 1;
  overT = 0;
  reward: MatchReward | null = null;
  settled = false;
  tutStep = 0;
  tutT = 0;
  hotseatBanner = 0;
  lastActor = -1;
  dailyScore = 0;
  private resultAnim = 0;
  mood: 'calm' | 'tense' | 'boss' | 'sudden' = 'calm';

  constructor(public app: App, public cfg: MatchConfig, public ctx: BattleCtx) {
    this.m = new Match(cfg);
    this.view = new BattleView(this.m);
    this.view.shakeOn = app.save.settings.shake;
    this.brains = this.m.units.map(() => new AiBrain());
    const me = this.m.units.find((u) => u.ai < 0);
    if (me && me.tank) {
      const ms = app.save.mastery[me.tank.id];
      this.view.setLook(me.id, app.save.trailSel, app.save.skinSel[me.tank.id] ?? '', masteryLevel(ms?.xp ?? 0));
    }
    if (cfg.tutorial) this.setupTutorial();
    audio.setMood('calm', this.m.map.music);
  }

  private setupTutorial() {
    const m = this.m;
    const me = m.units[0], dummy = m.units[1];
    // 연습 상대를 섬 가장자리에 세워 첫 발로 번지 킬이 나게
    dummy.x = me.x + 560;
    for (let i = 0; i < 400; i++) {
      const y = m.t.surface(Math.floor(dummy.x));
      const ahead = m.t.surface(Math.floor(dummy.x + 34));
      if (y < m.hazardY - 20 && ahead >= m.t.h - 5) break;
      dummy.x += 3;
    }
    dummy.x -= 6;
    dummy.y = m.t.surface(Math.floor(dummy.x)); dummy.onGround = true;
    dummy.facing = -1;
    me.facing = 1;
    me.mods.dmg += 0.5; me.mods.knock += 1.6;
    me.angle = 40; me.power = 55;
  }

  get human(): Unit | null { const c = this.m.cur; return c && c.ai < 0 && this.m.phase === 'aim' ? c : null; }

  update(dt: number) {
    const ui = this.app.ui;
    if (ui.key('Escape') || ui.key('p') || ui.key('P')) { if (this.m.phase !== 'over') { this.paused = !this.paused; audio.sfx('click'); } }
    if (this.paused) return;
    // 히트스톱, 슬로모션
    let simDt = dt;
    if (this.view.stopT > 0) { this.view.stopT -= dt; simDt = 0; }
    else if (this.view.slowT > 0) { this.view.slowT -= dt; simDt = dt * 0.35; }
    this.acc += Math.min(simDt, 0.1);
    let steps = 0;
    while (this.acc >= DT && steps < 8) {
      this.acc -= DT; steps++;
      this.controls();
      // 튜토리얼에서 연습 상대는 쏘지 않는다
      if (this.cfg.tutorial && this.m.cur && this.m.cur.ai >= 0 && this.m.phase === 'aim') this.m.skip();
      const c = this.m.cur;
      if (c && c.ai >= 0 && this.m.phase === 'aim') this.brains[c.id]?.update(this.m, false);
      this.m.step();
      this.view.handle(this.m.takeEvents());
    }
    this.view.update(dt, this.app.W, this.app.H);
    // 배경음 분위기
    const me = this.m.units.find((u) => u.ai < 0 && u.team === 0);
    const boss = this.m.units.some((u) => u.boss && u.alive);
    const mood = this.m.sudden ? 'sudden' : boss ? 'boss' : me && me.hp < me.maxHp * 0.35 ? 'tense' : 'calm';
    if (mood !== this.mood) { this.mood = mood; audio.setMood(mood, this.m.map.music); }
    if (this.m.cur && this.m.cur.id !== this.lastActor) {
      this.lastActor = this.m.cur.id;
      if (this.m.units.filter((u) => u.ai < 0).length > 1 && this.m.cur.ai < 0) this.hotseatBanner = 1.6;
    }
    if (this.hotseatBanner > 0) this.hotseatBanner -= dt;
    if (this.m.phase === 'over') {
      this.overT += dt;
      if (!this.settled && this.overT > 1.2) this.settle();
      if (this.settled) this.resultAnim += dt;
    }
    // 시간 경고음
    if (this.human && this.m.turnTimer < 5 && Math.floor(this.m.turnTimer * 2) !== Math.floor((this.m.turnTimer + dt) * 2)) audio.sfx('tick');
    if (this.cfg.tutorial) this.tutT += dt;
  }

  private settle() {
    this.settled = true;
    const win = this.m.result === 'win' || (this.cfg.mode === 'arena' && this.m.winner === 0);
    const s = this.app.save;
    if (this.ctx.mode === 'tutorial') { s.tutorialDone = true; this.app.persist(); this.reward = null; audio.sfx('win'); this.view.fx.confetti(this.view.cam.x, this.view.cam.y - 200, 900); return; }
    const me = this.m.units.find((u) => u.ai < 0 && u.team === 0);
    if (this.ctx.mode === 'daily' && me) {
      const st = this.m.stats[me.id];
      this.dailyScore = Math.round(st.damage + st.highAngle * 300 + st.bungee * 500 + st.direct * 150 + st.trick * 250 + st.kills * 400 + (win ? 2000 : 0) + Math.max(0, 30 - this.m.playerTurns) * 60);
    }
    // 핫시트는 보상을 1번(1P 기준)
    this.reward = settleMatch(s, this.m, { mode: this.ctx.mode, stageId: this.ctx.stageId, tank: this.ctx.tank, win, dailyScore: this.dailyScore });
    this.app.persist();
    audio.sfx(win ? 'win' : 'lose');
    audio.setMood(win ? 'menu' : 'calm', 0);
    if (win) this.view.fx.confetti(this.view.cam.x, this.view.cam.y - 300, 1200);
    this.ctx.onExit(win, this.reward, this.m);
  }

  // ---------- 조작 ----------
  private controls() {
    const ui = this.app.ui, m = this.m, u = this.human;
    if (!u) { this.charging = false; return; }
    if (this.cfg.tutorial && this.tutStep === 0 && (ui.held('ArrowUp') || ui.held('ArrowDown') || this.aiming)) this.tutStep = 1;
    // 이동
    if (!this.cfg.tutorial || this.tutStep >= 2) {
      if (ui.held('ArrowLeft') || ui.held('a') || ui.held('A') || this.touchMove === -1) m.move(-1);
      if (ui.held('ArrowRight') || ui.held('d') || ui.held('D') || this.touchMove === 1) m.move(1);
    }
    const fine = ui.held('Shift') ? 0.3 : 1;
    if (ui.held('ArrowUp') || ui.held('w') || ui.held('W')) m.setAim(u.angle + 40 * DT * fine, u.power);
    if (ui.held('ArrowDown') || ui.held('s') || ui.held('S')) m.setAim(u.angle - 40 * DT * fine, u.power);
    if (ui.held('q') || ui.held('Q')) m.setAim(u.angle, u.power - 35 * DT * fine);
    if (ui.held('e') || ui.held('E')) m.setAim(u.angle, u.power + 35 * DT * fine);
    // 스페이스: 누르고 있으면 힘이 차고, 떼면 발사
    // 손가락: 발사 단추를 누르고 있으면 힘이 차고, 떼면 발사(짧게 톡 치면 취소)
    const W = this.app.W, hy = this.app.H - 128;
    const touchCharge = ui.touchUI && ui.down && ui.downX >= W - 160 && ui.downX <= W - 20 && ui.downY >= hy + 14 && ui.downY <= hy + 110;
    if (ui.held(' ') || touchCharge) {
      if (!this.charging) { this.charging = true; this.chargeT = 0; this.chargeDir = 1; this.chargePrev = u.power; m.setAim(u.angle, 0); audio.sfx('charge'); }
      this.chargeT += DT;
      let p = u.power + (touchCharge ? 42 : 62) * DT * this.chargeDir;
      if (p >= 100) { p = 100; this.chargeDir = -1; } if (p <= 0) { p = 0; this.chargeDir = 1; }
      m.setAim(u.angle, p);
    } else if (this.charging) {
      this.charging = false;
      if (this.chargeT < 0.15) { m.setAim(u.angle, this.chargePrev); this.tapHintT = 2.2; }
      else this.fire();
    }
    if (this.tapHintT > 0) this.tapHintT -= DT;
  }
  touchMove = 0;
  chargeT = 0;
  chargePrev = 60;
  tapHintT = 0;
  dialDrag: { y: number; a: number } | null = null;
  barDrag: { x: number; p: number } | null = null;
  drag0: { x: number; y: number; a: number; p: number } | null = null;
  private holdT: Record<string, number> = {};
  /** 누르고 있으면 계속 바뀌는 미세 조정 단추(처음 한 번, 0.35초 뒤부터 빠르게 반복) */
  private stepBtn(id: string, x: number, y: number, w: number, h: number, label: string, color: string, step: () => void) {
    const ui = this.app.ui;
    const tapped = ui.button(id, x, y, w, h, label, { color, size: 26 });
    const holding = ui.down && ui.downX >= x && ui.downX <= x + w && ui.downY >= y && ui.downY <= y + h;
    if (holding) {
      const t0 = this.holdT[id];
      if (t0 === undefined) { this.holdT[id] = 0; step(); }
      else {
        const t = t0 + 1 / 60; this.holdT[id] = t;
        if (t > 0.35 && Math.floor(t / 0.07) !== Math.floor(t0 / 0.07)) step();
      }
    } else {
      if (tapped && this.holdT[id] === undefined) step();
      delete this.holdT[id];
    }
  }

  private fire() {
    const u = this.human; if (!u) return;
    this.m.fire();
    if (this.cfg.tutorial) this.tutStep = Math.max(this.tutStep, 2);
  }

  // ---------- 그리기 ----------
  draw(ctx: CanvasRenderingContext2D) {
    const app = this.app, ui = app.ui, W = app.W, H = app.H, m = this.m;
    const guide = this.cfg.tutorial ? 1 : m.turnMods.scope ? 0.55 : app.save.settings.guide ? 0.16 : 0.08;
    this.view.draw(ctx, W, H, { guide, showMemory: true });
    this.pointerAim();
    if (m.phase !== 'over') this.drawHud(ctx, W, H);
    // 배너
    // 배너는 화면 가운데(착탄 지점)를 가리지 않게 위쪽에, 작은 배너는 조금 작게
    let by = H * 0.27;
    for (const b of this.view.banners) { const bs = Math.min(1, W / 1280) * (b.big ? 1 : 0.82); drawBanner(ctx, b, W / 2, by, bs); by += b.big ? 118 : 96; }
    if (this.hotseatBanner > 0 && m.cur) outlineText(ctx, tr(`플레이어 ${m.cur.player} 차례`, `PLAYER ${m.cur.player} TURN`), W / 2, H * 0.22, 54, m.cur.player === 1 ? '#ffe14d' : '#ff8fa8', { lw: 10 });
    if (this.cfg.tutorial && m.phase !== 'over') this.drawTutorial(ctx, W, H);
    if (m.phase === 'intro' && !this.cfg.tutorial) {
      ctx.fillStyle = 'rgba(26,20,35,0.45)'; ctx.fillRect(0, H * 0.36, W, 130);
      outlineText(ctx, this.ctx.title, W / 2, H * 0.36 + 48, 50, '#fff', { lw: 10 });
      if (this.ctx.sub) outlineText(ctx, this.ctx.sub, W / 2, H * 0.36 + 98, 24, '#ffe9a8', { lw: 5, maxW: W - 80 });
    }
    if (m.phase === 'over' && this.overT > 1.2) this.drawResults(ctx, W, H);
    if (this.paused) this.drawPause(ctx, W, H);
    void ui;
  }

  private pointerAim() {
    const ui = this.app.ui, m = this.m, u = this.human;
    if (this.paused) return;
    if (!ui.down) { this.dialDrag = null; this.barDrag = null; }
    if (!u) { this.aiming = false; return; }
    const W = this.app.W, H = this.app.H;
    // HUD 영역 밖에서 누르면 조준 시작
    const inHud = ui.downY > H - 150 || (ui.touchUI && ui.downY > H - 128 - 190 && ui.downX > W - 250) || ui.downY < 70 || (ui.downX > W - 250 && ui.downY < 200);
    if (ui.down && !inHud) {
      if (ui.touchUI) {
        // 손가락: 누른 곳 기준으로 조금씩(위아래 = 각도, 앞뒤 = 힘). 손가락이 가려도 미세 조정 가능
        if (!this.aiming) {
          const [tx] = this.view.toScreen(u.x, m.unitCy(u), W, H);
          if (Math.abs(ui.downX - tx) > 40) u.facing = ui.downX > tx ? 1 : -1;
          this.drag0 = { x: ui.mx, y: ui.my, a: u.angle, p: u.power };
        }
        this.aiming = true;
        const d = this.drag0!;
        m.setAim(d.a + (d.y - ui.my) * 0.09, u.power);
        return;
      }
      this.aiming = true;
      const [wx, wy] = this.view.toWorld(ui.mx, ui.my, W, H);
      const [px, py] = [u.x, m.unitCy(u) - 6 * u.scale];
      const dx = wx - px, dy = wy - py;
      if (Math.abs(dx) > 4) u.facing = dx > 0 ? 1 : -1;
      const ang = (Math.atan2(-dy, Math.abs(dx)) * 180) / Math.PI;
      const dist = Math.hypot(ui.mx - this.view.toScreen(px, py, W, H)[0], ui.my - this.view.toScreen(px, py, W, H)[1]);
      m.setAim(ang, (dist / Math.min(W * 0.32, 420)) * 100);
    } else this.aiming = false;
  }

  private drawHud(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const ui = this.app.ui, m = this.m, cur = m.cur;
    // 위쪽: 턴 순서(딜레이 타임라인)
    const order = m.order(7);
    const cw = 62, tx0 = W / 2 - (order.length * cw) / 2;
    ctx.fillStyle = 'rgba(26,20,35,0.55)'; rr(ctx, tx0 - 60, 8, order.length * cw + 76, 66, 18); ctx.fill();
    outlineText(ctx, tr('순서', 'NEXT'), tx0 - 28, 41, 15, '#ffe9a8', { lw: 4 });
    order.forEach((o, i) => {
      const u = m.units[o.unit];
      const x = tx0 + i * cw + cw / 2, y = 41;
      const r = i === 0 ? 27 : 23;
      ctx.fillStyle = u.team === 0 ? '#5fe05a' : ['#5fe05a', '#ff5f5f', '#ffa53a', '#c46bff'][u.team % 4];
      ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.fill();
      drawPortrait(ctx, { shape: u.shape, colors: u.colors, facing: 1, angle: 20, tilt: 0, recoil: 0, crouch: 0, scale: u.scale, face: u.face, time: this.view.time }, x, y, r);
      if (i > 0) outlineText(ctx, `+${Math.round(o.delay)}`, x, y + 27, 12, '#fff', { lw: 3 });
    });
    // 바람
    const wx = 110, wy = 40;
    ctx.fillStyle = 'rgba(26,20,35,0.55)'; rr(ctx, 12, 8, 196, 66, 18); ctx.fill();
    outlineText(ctx, tr('바람', 'WIND'), 46, 26, 15, '#bff0ff', { lw: 4 });
    const wv = m.wind;
    outlineText(ctx, String(Math.abs(wv)), 46, 52, 26, Math.abs(wv) >= 7 ? '#ff8a8a' : '#fff', { lw: 5 });
    ctx.save(); ctx.translate(wx + 30, wy);
    const len = 14 + Math.abs(wv) * 7;
    if (wv !== 0) {
      ctx.scale(Math.sign(wv), 1);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-len / 2, -7); ctx.lineTo(len / 2 - 8, -7); ctx.lineTo(len / 2 - 8, -15); ctx.lineTo(len / 2 + 8, 0); ctx.lineTo(len / 2 - 8, 15); ctx.lineTo(len / 2 - 8, 7); ctx.lineTo(-len / 2, 7); ctx.closePath(); }, Math.abs(wv) >= 7 ? '#ff8a8a' : '#bff0ff', { lw: 3 });
      for (let i = 0; i < 3; i++) { const p = ((this.view.time * 1.5 + i / 3) % 1); ctx.globalAlpha = 1 - p; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-len / 2 - 10 + p * 30, -20 + i * 6); ctx.lineTo(-len / 2 + p * 30, -20 + i * 6); ctx.stroke(); }
      ctx.globalAlpha = 1;
    } else outlineText(ctx, tr('없음', 'CALM'), 0, 0, 16, '#fff', { lw: 4 });
    ctx.restore();
    // 오른쪽 위: 일시정지, 미니맵
    if (ui.button('pause', W - 70, 12, 56, 52, '', { icon: 'pause', color: '#8a7aa8', hotkey: 'Esc' })) this.paused = true;
    this.drawMinimap(ctx, W - 236, 76, 220, 110);
    // 목표
    const obj = m.cfg.obj;
    let objTxt = '';
    if (obj.type === 'survive') objTxt = tr(`생존 ${Math.min(m.playerTurns, obj.turns)}/${obj.turns}턴`, `Survive ${Math.min(m.playerTurns, obj.turns)}/${obj.turns}`);
    else if (obj.type === 'supply') objTxt = tr(`보급품 ${obj.n - m.supplyLeft}/${obj.n}`, `Caches ${obj.n - m.supplyLeft}/${obj.n}`);
    else if (obj.type === 'hill') objTxt = tr(`고지 점령 ${m.hillProgress}/${obj.turns}`, `Hold hill ${m.hillProgress}/${obj.turns}`);
    else if (obj.type === 'boss') objTxt = tr('보스 격파', 'Defeat the boss');
    if (m.sudden) objTxt = tr('서든데스!', 'SUDDEN DEATH!') + (objTxt ? ' / ' + objTxt : '');
    else if (!this.cfg.tutorial) objTxt += (objTxt ? ' / ' : '') + tr(`서든데스까지 ${Math.max(0, m.sdStart - m.turn)}턴`, `Sudden death in ${Math.max(0, m.sdStart - m.turn)}`);
    if (objTxt) { ctx.font = `800 17px ${FONT}`; const tw = ctx.measureText(objTxt).width + 30; ctx.fillStyle = 'rgba(26,20,35,0.6)'; rr(ctx, 12, 82, tw, 32, 12); ctx.fill(); outlineText(ctx, objTxt, 12 + tw / 2, 98, 17, m.sudden ? '#ff8a8a' : '#fff', { lw: 4 }); }
    // 보스 체력바
    const boss = m.units.find((u) => u.boss && u.alive);
    if (boss) {
      const bw = Math.min(560, W * 0.45), bx = W / 2 - bw / 2;
      outlineText(ctx, L(boss.boss!.name) + (boss.phase >= 2 ? '  ' + tr('광폭화!', 'ENRAGED!') : ''), W / 2, 94, 22, boss.phase >= 2 ? '#ff8a8a' : '#fff', { lw: 5 });
      ui.bar(bx, 108, bw, 16, boss.hp / boss.maxHp, boss.phase >= 2 ? '#ff3a5a' : '#ff8a3a');
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx + bw / 2, 105); ctx.lineTo(bx + bw / 2, 127); ctx.stroke();
    }
    // 아래: 현재 탱크 패널
    const u = cur && cur.alive ? cur : m.units.find((x) => x.ai < 0) ?? m.units[0];
    const human = !!this.human;
    const hy = H - 128;
    ctx.fillStyle = INK; rr(ctx, 8, hy + 6, W - 16, 120, 22); ctx.fill();
    const g = ctx.createLinearGradient(0, hy, 0, H);
    g.addColorStop(0, '#3d3352'); g.addColorStop(1, '#251e33');
    ctx.fillStyle = g; rr(ctx, 8, hy, W - 16, 120, 22); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(ctx, 14, hy + 5, W - 28, 10, 5); ctx.fill();
    // 초상화(반응형 표정)
    drawPortrait(ctx, { shape: u.shape, colors: u.colors, facing: 1, angle: 20, tilt: 0, recoil: 0, crouch: 0, scale: u.scale, face: u.face, time: this.view.time }, 70, hy + 60, 48);
    outlineText(ctx, u.tank && !['Dummy', 'Ally', 'Larva'].includes(u.name) ? L(u.tank.name) : u.boss ? L(u.boss.name) : u.name === 'Dummy' ? tr('허수아비', 'Dummy') : u.name, 132, hy + 22, 19, '#fff', { align: 'left', lw: 4, maxW: 200 });
    ui.bar(132, hy + 42, 200, 14, u.hp / u.maxHp, u.hp < u.maxHp * 0.35 ? '#ffcf3a' : '#5fe05a');
    outlineText(ctx, `${Math.max(0, Math.ceil(u.hp))}/${u.maxHp}${u.shield > 0 ? ' +' + Math.round(u.shield) : ''}`, 232, hy + 49, 12, '#fff', { lw: 3 });
    ui.bar(132, hy + 68, 200, 10, u.gauge / 100, u.gauge >= 100 ? '#45f0ff' : '#c46bff');
    outlineText(ctx, u.gauge >= 100 ? tr('궁극기 준비!', 'ULT READY!') : `SS ${Math.floor(u.gauge)}%`, 232, hy + 73, 11, '#fff', { lw: 3 });
    ui.bar(132, hy + 92, 200, 8, u.fuel / Math.max(1, u.maxFuel), '#ffa53a');
    outlineText(ctx, tr('연료', 'FUEL'), 112, hy + 96, 11, '#ffd9a0', { lw: 3 });
    // 무기 3종
    const wx0 = 352;
    const bw = Math.min(124, (W - wx0 - 640) / 3 + 60);
    u.shots.slice(0, 3).forEach((s, i) => {
      const ult = i === 2 && !!u.tank;
      const dis = !human || (ult && u.gauge < 100);
      const sel = m.selShot === i;
      if (ui.button('shot' + i, wx0 + i * (bw + 8), hy + 14, bw, 50, L(s.name), { color: ult ? '#45d6ea' : i === 1 ? '#c44bd8' : '#e8613a', size: 15, disabled: dis && !sel, selected: sel, hotkey: String(i + 1), key: String(i + 1), glow: ult && u.gauge >= 100 && human })) { m.selectShot(i); }
    });
    // 아이템 4칸
    const ix0 = wx0;
    u.items.slice(0, 5).forEach((it, i) => {
      const def = ITEM_BY_ID[it.id];
      const x = ix0 + i * 62, y = hy + 72;
      const used = this.m.turnMods.items.includes(it.id);
      const free = it.id === 'double' && m.cfg.rule?.freeDouble;
      const dis = !human || (it.uses <= 0 && !free) || (used && it.id !== 'windbreak');
      const keyName = ['z', 'x', 'c', 'v', 'b'][i];
      if (ui.button('item' + i, x, y, 54, 42, '', { icon: def?.icon ?? 'gear', color: used ? '#7bd84a' : '#5a4a78', disabled: dis, hotkey: keyName.toUpperCase(), key: keyName })) {
        if (this.cfg.tutorial) return;
        m.useItem(i);
      }
      if (it.uses > 1 || free) outlineText(ctx, free ? '∞' : 'x' + it.uses, x + 46, y + 36, 13, '#fff', { lw: 3 });
      if (ui.over(x, y, 54, 42) && def) this.tip(ctx, L(def.name) + ': ' + L(def.desc), x + 27, y - 12);
    });
    // 선택한 탄 설명
    const sh = u.shots[m.selShot];
    if (sh && human && L(sh.desc)) outlineText(ctx, L(sh.desc), ix0 + 320, hy + 93, 13, '#e8dcff', { align: 'left', lw: 3, maxW: Math.max(100, W - ix0 - 320 - 470) });
    // 각도 다이얼 + 힘 막대 + 발사 단추
    const rx = W - 452;
    this.drawAngleDial(ctx, rx + 62, hy + 86, 52, u, human);
    const px = rx + 132, pw = W - px - 170;
    outlineText(ctx, tr('힘', 'POWER'), px, hy + 22, 15, '#ffe9a8', { align: 'left', lw: 4 });
    outlineText(ctx, String(Math.round(u.power)), px + pw, hy + 22, 22, '#fff', { align: 'right', lw: 5 });
    ui.bar(px, hy + 40, pw, 24, u.power / 100, this.charging ? '#ff8a3a' : '#ffcf3a');
    // 이전 샷 메모리 표시(힘)
    if (u.hasShot) { const lx = px + (u.lastPower / 100) * pw; ctx.fillStyle = '#9fe3ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(lx, hy + 36); ctx.lineTo(lx - 7, hy + 26); ctx.lineTo(lx + 7, hy + 26); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillRect(lx - 1.5, hy + 38, 3, 28); }
    // 힘 막대를 눌러 조절
    const onBar = human && ui.down && ui.downY > hy + 30 && ui.downY < hy + 68 && ui.downX > px - 10 && ui.downX < px + pw + 10;
    if (onBar && ui.touchUI) {
      if (!this.barDrag) this.barDrag = { x: ui.mx, p: u.power };
      m.setAim(u.angle, this.barDrag.p + (ui.mx - this.barDrag.x) * 0.3);
    } else if (onBar) m.setAim(u.angle, ((ui.mx - px) / pw) * 100);
    else this.barDrag = null;
    if (ui.touchUI && human) {
      // 손가락용 각도 미세 조정: 패널 위 오른쪽에 큰 단추 2개(누르고 있으면 계속, 1도씩)
      const bw2 = 132, bh = 62, gx = 8, x0 = W - 14 - bw2, y0 = hy - 8 - bh * 2 - gx;
      ctx.fillStyle = 'rgba(26,20,35,0.55)'; rr(ctx, x0 - 8, y0 - 30, bw2 + 16, bh * 2 + gx + 38, 16); ctx.fill();
      outlineText(ctx, tr(`각도 ${Math.round(u.angle)}°`, `ANGLE ${Math.round(u.angle)}°`), x0 + bw2 / 2, y0 - 14, 17, '#cfe4ff', { lw: 4 });
      this.stepBtn('an+', x0, y0, bw2, bh, '▲', '#3a8ad8', () => m.setAim(Math.round(u.angle) + 1, u.power));
      this.stepBtn('an-', x0, y0 + bh + gx, bw2, bh, '▼', '#3a6aa8', () => m.setAim(Math.round(u.angle) - 1, u.power));
      // 힘 모으는 동안 화면 가운데 큰 힘 막대(지난 샷 표시 포함)
      if (this.charging || this.tapHintT > 0) {
        const gw = Math.min(620, W - 520), gx0 = W / 2 - gw / 2 - 60, gy = hy - 74;
        ctx.fillStyle = 'rgba(26,20,35,0.7)'; rr(ctx, gx0 - 14, gy - 34, gw + 28, 76, 16); ctx.fill();
        if (this.charging) {
          ui.bar(gx0, gy, gw, 30, u.power / 100, '#ff8a3a');
          for (let k = 1; k < 10; k++) { ctx.fillStyle = 'rgba(26,20,35,0.5)'; ctx.fillRect(gx0 + (gw * k) / 10 - 1, gy + 4, 2, 22); }
          if (u.hasShot) { const lx = gx0 + (u.lastPower / 100) * gw; ctx.fillStyle = '#9fe3ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(lx, gy - 2); ctx.lineTo(lx - 9, gy - 15); ctx.lineTo(lx + 9, gy - 15); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillRect(lx - 2, gy, 4, 30); }
          outlineText(ctx, tr(`힘 ${Math.round(u.power)}  손을 떼면 발사`, `POWER ${Math.round(u.power)}  release to fire`), W / 2 - 60, gy - 18, 18, '#fff', { lw: 4 });
        } else outlineText(ctx, tr('발사 단추를 꾹 누르고 있다가 원하는 힘에서 떼세요', 'Hold FIRE to charge, release at the power you want'), W / 2 - 60, gy + 4, 19, '#ffe9a8', { lw: 4, maxW: gw });
      }
    }
    // 조작 안내: 힘 막대 밑 좁은 칸(글자가 6px로 찌그러졌음) 대신 패널 위 가운데에 읽히는 크기로
    if (human && !this.charging && !(this.tapHintT > 0)) {
      const hw = Math.min(780, W - 360);
      ctx.fillStyle = 'rgba(26,20,35,0.55)'; rr(ctx, W / 2 - hw / 2, hy - 32, hw, 30, 15); ctx.fill();
      outlineText(ctx, this.app.ui.touchUI ? tr('발사 꾹: 힘 모으기, 떼면 발사 · 화면 위아래 끌기: 각도', 'Hold FIRE to charge, release to shoot · drag up/down: angle') : tr('끌기/↑↓ 각도, Q/E 힘, ←→ 이동, Space 꾹 눌러 발사', 'Drag or ↑↓ angle, Q/E power, ←→ move, hold Space to fire'), W / 2, hy - 16, 15, '#f1eaff', { lw: 4, maxW: Math.min(760, W - 380) });
    }
    // 남은 시간
    if (human && !this.cfg.tutorial) {
      const tt = Math.max(0, Math.ceil(m.turnTimer));
      outlineText(ctx, String(tt), px + 22, hy + 108, 18, tt <= 5 ? '#ff6a6a' : '#fff', { lw: 4 });
      ui.bar(px + 46, hy + 104, pw - 46, 8, m.turnTimer / m.cfg.turnTime, tt <= 5 ? '#ff6a6a' : '#8fd8ff');
    }
    if (ui.button('fire', W - 160, hy + 14, 140, 96, tr('발사', 'FIRE'), { color: this.charging && ui.touchUI ? '#ff8a3a' : '#ff4d4d', size: 34, disabled: !human, glow: human, hotkey: 'Enter', key: 'Enter' }) && !(ui.touchUI && ui.downX >= W - 160 && ui.downY >= hy + 14)) this.fire();
    // 손가락 조작일 때만 이동 단추
    this.touchMove = 0;
    if (ui.touchUI && human) {
      const by = hy - 84;
      ui.button('mvL', 18, by, 76, 70, '', { icon: 'left', color: '#6a5a8a' });
      ui.button('mvR', 104, by, 76, 70, '', { icon: 'right', color: '#6a5a8a' });
      if (ui.down && ui.downY > by && ui.downY < by + 70) { if (ui.downX > 18 && ui.downX < 94) this.touchMove = -1; else if (ui.downX > 104 && ui.downX < 180) this.touchMove = 1; }
    }
    if (!human && cur && cur.ai >= 0 && m.phase === 'aim') outlineText(ctx, tr(`${cur.tank ? L(cur.tank.name) : cur.name} 조준 중...`, `${cur.tank ? L(cur.tank.name) : cur.name} is aiming...`), W / 2, hy - 30, 22, '#ffd0d0', { lw: 5 });
  }

  private tip(ctx: CanvasRenderingContext2D, s: string, x: number, y: number) {
    ctx.font = `700 15px ${FONT}`; const w = Math.min(420, ctx.measureText(s).width + 24);
    const bx = Math.max(10, Math.min(this.app.W - w - 10, x - w / 2));
    ctx.fillStyle = '#fff3dc'; ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, bx, y - 34, w, 30, 10); ctx.fill(); ctx.stroke();
    this.app.ui.text(s, bx + w / 2, y - 19, 15, INK, 'center', 700, w - 16);
  }

  private drawAngleDial(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, u: Unit, human: boolean) {
    ctx.save();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, r + 5, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2e2640'; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.closePath(); ctx.fill();
    // 쏠 수 있는 범위
    const a0 = (u.angleMin * Math.PI) / 180, a1 = (u.angleMax * Math.PI) / 180;
    ctx.fillStyle = 'rgba(255,207,58,0.25)'; ctx.beginPath(); ctx.moveTo(cx, cy);
    if (u.facing > 0) ctx.arc(cx, cy, r - 4, -a1, -Math.max(0, a0)); else ctx.arc(cx, cy, r - 4, Math.PI + Math.max(0, a0), Math.PI + a1);
    ctx.closePath(); ctx.fill();
    for (let d = 0; d <= 180; d += 15) { const a = Math.PI + (d * Math.PI) / 180; ctx.strokeStyle = '#8a7aa8'; ctx.lineWidth = d % 45 ? 1.5 : 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8)); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke(); }
    const dir = (deg: number) => (u.facing > 0 ? -deg : 180 + deg) * Math.PI / 180;
    // 이전 각도
    if (u.hasShot) { const a = dir(u.lastAngle); ctx.strokeStyle = '#9fe3ff'; ctx.lineWidth = 4; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke(); ctx.setLineDash([]); }
    const a = dir(u.angle);
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2)); ctx.stroke();
    ctx.strokeStyle = '#ffcf3a'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    outlineText(ctx, `${Math.round(u.angle)}°`, cx, cy - 14, 20, '#fff', { lw: 5 });
    // 다이얼을 끌어 각도 조절
    const ui = this.app.ui;
    if (human && ui.down && ui.touchUI && Math.hypot(ui.downX - cx, ui.downY - cy) < r + 10 && ui.downY <= cy + 6) {
      if (!this.dialDrag) this.dialDrag = { y: ui.my, a: u.angle };
      this.m.setAim(this.dialDrag.a + (this.dialDrag.y - ui.my) * 0.2, u.power);
    } else if (human && ui.down && Math.hypot(ui.downX - cx, ui.downY - cy) < r + 10 && ui.downY <= cy + 6) {
      const dx = ui.mx - cx, dy = ui.my - cy;
      u.facing = dx >= 0 ? 1 : -1;
      this.m.setAim((Math.atan2(-dy, Math.abs(dx)) * 180) / Math.PI, u.power);
    }
  }

  private drawMinimap(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    const m = this.m;
    ctx.fillStyle = INK; rr(ctx, x - 4, y - 4, w + 8, h + 8, 12); ctx.fill();
    ctx.fillStyle = 'rgba(30,24,44,0.92)'; rr(ctx, x, y, w, h, 9); ctx.fill();
    ctx.save(); rr(ctx, x, y, w, h, 9); ctx.clip();
    ctx.globalAlpha = 0.95; ctx.drawImage(this.view.tr.canvas, x, y, w, h); ctx.globalAlpha = 1;
    const sx = w / m.t.w, sy = h / m.t.h;
    if (m.map.hazard !== 'void') { ctx.fillStyle = m.map.hazardColor[1]; ctx.fillRect(x, y + m.hazardY * sy, w, h); }
    for (const u of m.units) if (u.alive) { ctx.fillStyle = u.team === 0 ? '#5fe05a' : '#ff5f5f'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + u.x * sx, y + (u.y - 14) * sy, u === m.cur ? 6 : 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    for (const p of m.projs) { ctx.fillStyle = '#fff'; ctx.fillRect(x + p.x * sx - 1.5, y + p.y * sy - 1.5, 3, 3); }
    for (const c of m.crates) { ctx.fillStyle = '#ffcf3a'; ctx.fillRect(x + c.x * sx - 3, y + c.y * sy - 3, 6, 6); }
    // 카메라 영역
    const cam = this.view.cam, W = this.app.W, H = this.app.H;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x + (cam.x - W / 2 / cam.z) * sx, y + (cam.y - H / 2 / cam.z) * sy, (W / cam.z) * sx, (H / cam.z) * sy);
    ctx.restore();
  }

  private drawTutorial(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const m = this.m;
    let msg = '';
    if (m.phase === 'aim' && m.cur?.ai === -1) {
      if (this.tutStep === 0) msg = this.app.ui.touchUI ? tr('화면을 끌어서 적에게 조준하세요', 'Drag on the field to aim at the enemy') : tr('마우스로 끌거나 ↑↓ 키로 조준하세요', 'Drag with the mouse (or ↑↓) to aim');
      else if (this.tutStep === 1) msg = tr('흰 점선이 적에게 닿으면 [발사]!', 'When the dotted line reaches the enemy, press FIRE!');
      else msg = tr('빗나갔어요. 지난 착탄 깃발을 보고 다시!', 'Missed! Use the LAST marker and try again!');
    }
    if (!msg) return;
    // 화면 가운데를 가리지 않는 얇은 띠(위쪽)
    const y = 150;
    ctx.font = `800 22px ${FONT}`;
    const w = Math.min(W - 40, ctx.measureText(msg).width + 56);
    const a = Math.min(1, this.tutT * 3);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(26,20,35,0.86)'; rr(ctx, W / 2 - w / 2, y - 22, w, 44, 22); ctx.fill();
    ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2.5; ctx.stroke();
    outlineText(ctx, msg, W / 2, y, 22, '#fff6d8', { lw: 4, maxW: w - 30 });
    ctx.globalAlpha = 1;
    if (this.tutStep === 1) {
      // 발사 단추 가리키기
      const bx = W - 90, by = H - 160 + Math.sin(this.tutT * 6) * 8;
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(bx - 16, by - 30); ctx.lineTo(bx + 16, by - 30); ctx.lineTo(bx, by); ctx.closePath(); }, '#ffe14d', { lw: 4 });
    }
  }

  private drawPause(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const ui = this.app.ui;
    ctx.fillStyle = 'rgba(26,20,35,0.65)'; ctx.fillRect(0, 0, W, H);
    const pw = 420, ph = 380, px = W / 2 - pw / 2, py = H / 2 - ph / 2;
    ui.panel(px, py, pw, ph, { title: tr('일시정지', 'Paused'), color: '#8a7aa8' });
    if (ui.button('resume', px + 40, py + 80, pw - 80, 64, tr('계속하기', 'Resume'), { color: '#5fc04a', key: 'Enter' })) { this.paused = false; }
    if (!this.cfg.tutorial && ui.button('retry', px + 40, py + 160, pw - 80, 64, tr('다시 시작', 'Restart'), { color: '#ffa53a' })) { this.paused = false; this.ctx.onRetry?.(); }
    if (ui.button('quit', px + 40, py + 240, pw - 80, 64, tr('나가기', 'Quit'), { color: '#e8613a' })) {
      this.paused = false;
      // 그만두면 패배로 처리하되 받은 성장분은 지급
      if (!this.cfg.tutorial) { this.m.finish(1); } else { this.app.save.tutorialDone = true; this.app.persist(); this.app.goHub(); }
    }
    ui.text(tr('설정은 메뉴 화면 톱니바퀴에서', 'More settings on the menu gear'), W / 2, py + ph - 26, 15, '#6a6074', 'center');
  }

  private drawResults(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const ui = this.app.ui, m = this.m, r = this.reward, s = this.app.save;
    const k = Math.min(1, this.resultAnim / 0.4);
    ctx.fillStyle = `rgba(26,20,35,${0.6 * k})`; ctx.fillRect(0, 0, W, H);
    const win = m.result === 'win' || (this.cfg.mode === 'arena' && m.winner === 0);
    const pw = Math.min(900, W - 40), ph = Math.min(620, H - 40), px = W / 2 - pw / 2, py = H / 2 - ph / 2 + (1 - k) * 60;
    if (this.ctx.mode === 'tutorial') {
      ui.panel(px + pw * 0.15, py + 80, pw * 0.7, 380, { title: tr('훌륭해요!', 'Great shot!'), color: '#5fc04a' });
      ui.para(tr('이게 바로 번지 킬! 적 발밑 땅을 날려 떨어뜨리면 한 방에 끝납니다. 이제 진짜 전장으로 가 봅시다.', 'That was a BUNGEE KILL! Blast the ground under a foe and they fall. Now head to the real battlefield.'), px + pw * 0.15 + 40, py + 160, pw * 0.7 - 80, 22, INK);
      if (ui.button('go', W / 2 - 160, py + 360, 320, 72, tr('캠페인 시작', 'Start Campaign'), { color: '#ffa53a', glow: true, key: 'Enter' })) this.app.startStage('c1s1');
      return;
    }
    const title = this.cfg.mode === 'arena' && m.units.filter((u) => u.ai < 0).length > 1 ? (m.winner >= 0 ? tr(`플레이어 ${m.winner + 1} 승리!`, `PLAYER ${m.winner + 1} WINS!`) : tr('무승부', 'DRAW')) : win ? tr('승리!', 'VICTORY!') : tr('패배', 'DEFEAT');
    ui.panel(px, py, pw, ph, { title, color: win ? '#ffa53a' : '#7a6a8a' });
    if (!r) return;
    // 별
    if (r.stars) {
      r.stars.forEach((st, i) => {
        const t = Math.max(0, Math.min(1, (this.resultAnim - 0.4 - i * 0.25) / 0.25));
        const sc = st ? 1 + (1 - t) * 0.8 : 1;
        drawIcon(ctx, st && t > 0 ? 'star' : 'star0', W / 2 + (i - 1) * 76, py + 104, 56 * sc * (st ? Math.max(0.3, t) : 1));
      });
    }
    const top = py + (r.stars ? 146 : 74);
    // 보상 줄(왼쪽)
    const lx = px + 30, lw = pw * 0.52;
    ui.text(tr('이번 경기 보상', 'Rewards'), lx, top + 4, 20, INK, 'left', 800);
    let y = top + 34;
    r.lines.slice(0, 8).forEach((l, i) => {
      const t = this.resultAnim - 0.6 - i * 0.12; if (t < 0) return;
      ui.text(this.app.lang === 'ko' ? l.label[0] : l.label[1], lx, y, 17, '#4a3f55', 'left', 700, lw - 170);
      ui.text(`+${l.xp} XP`, lx + lw - 92, y, 16, '#7a4ad8', 'right', 800);
      ui.coin(lx + lw - 70, y, 9); ui.text(`+${l.gold}`, lx + lw - 56, y, 16, '#b37a12', 'left', 800);
      y += 26;
    });
    ui.text(tr(`합계  +${r.xp} XP   +${r.gold}`, `Total  +${r.xp} XP   +${r.gold}`), lx, y + 10, 20, INK, 'left', 900);
    ui.coin(lx + 250, y + 10, 11);
    // 오른쪽: 다음 보상까지, 미션, 숙련
    const rx = px + pw * 0.56, rw = pw * 0.4;
    const nh = nextRewardHint(s, r.xp);
    let ry = top + 4;
    if (nh) {
      const fill = Math.min(1, (this.resultAnim - 0.5) / 1.2);
      ui.text(tr('마스터리 패스', 'Mastery Pass') + ` ${nh.tier - 1} → ${nh.tier}`, rx, ry, 18, INK, 'left', 800);
      ui.bar(rx, ry + 18, rw, 18, nh.k * fill, '#c46bff');
      ry += 52;
      const rw2 = rewardName(nh.reward);
      ctx.fillStyle = '#fff'; rr(ctx, rx - 4, ry - 16, rw + 8, 58, 12); ctx.fill(); ctx.strokeStyle = '#c46bff'; ctx.lineWidth = 3; ctx.stroke();
      ui.text(nh.games <= 1 ? tr('다음 보상까지 1판 남음!', 'Next reward: 1 more battle!') : tr(`다음 보상까지 ${nh.games}판`, `Next reward in ${nh.games} battles`), rx + 8, ry + 2, 17, '#7a2ad8', 'left', 900, rw - 10);
      ui.text(rw2, rx + 8, ry + 26, 15, '#4a3f55', 'left', 700, rw - 10);
      ry += 62;
    }
    // 일일 미션
    const qs = s.qDaily;
    const done = qs.filter((q) => questProgress(s, q).done).length;
    ui.text(tr(`일일 미션 ${done}/3 달성`, `Daily missions ${done}/3`), rx, ry, 17, INK, 'left', 800);
    ry += 24;
    for (const q of qs) {
      const p = questProgress(s, q); const d = QUESTS.find((x) => x.id === q.id)!;
      ui.text((p.done ? '✔ ' : '') + L(d.name), rx + 4, ry, 14, p.done ? '#3a9a2a' : '#4a3f55', 'left', 700, rw - 70);
      ui.text(progText(p.cur, p.n), rx + rw, ry, 14, '#6a6074', 'right', 700);
      ry += 21;
    }
    // 숙련
    const ms = s.mastery[this.ctx.tank];
    if (ms) { ry += 8; const lv = masteryLevel(ms.xp); ui.text(tr(`${L(TANK_BY_ID[this.ctx.tank]?.name)} 숙련 Lv.${lv}`, `${L(TANK_BY_ID[this.ctx.tank]?.name)} mastery Lv.${lv}`) + (r.masteryUp ? ' ▲' : ''), rx, ry, 16, r.masteryUp ? '#e8613a' : INK, 'left', 800, rw); }
    if (r.levelUp) outlineText(ctx, tr('레벨 업!', 'LEVEL UP!'), px + pw - 90, py + 90, 26, '#ffcf3a', { lw: 6 });
    if (this.dailyScore) outlineText(ctx, tr(`작전 점수 ${this.dailyScore}`, `Op score ${this.dailyScore}`), W / 2, py + 96, 30, '#ffe14d', { lw: 6 });
    // 단추
    const by = py + ph - 92;
    const bw = (pw - 80) / 3;
    if (ui.button('hub', px + 20, by, bw, 68, tr('메뉴', 'Menu'), { color: '#8a7aa8' })) this.app.goHub();
    if (ui.button('retry2', px + 40 + bw, by, bw, 68, tr('즉시 재도전', 'Retry'), { color: '#ffa53a', key: win ? undefined : 'Enter', glow: !win })) this.ctx.onRetry?.();
    if (this.ctx.onNext && ui.button('next', px + 60 + bw * 2, by, bw, 68, this.ctx.nextLabel ?? tr('다음', 'Next'), { color: '#5fc04a', glow: win, key: win ? 'Enter' : undefined })) this.ctx.onNext();
    void PASS;
  }
}

export function rewardName(r: import('../data/types').Reward): string {
  switch (r.kind) {
    case 'gold': return tr(`골드 ${r.n}`, `${r.n} gold`);
    case 'tank': return tr('새 탱크: ', 'New tank: ') + L(TANK_BY_ID[r.id]?.name);
    case 'skin': return tr('새 스킨', 'New skin');
    case 'trail': return tr('새 포탄 꼬리 효과', 'New shell trail');
    case 'title': return tr('칭호: ', 'Title: ') + L(r.name);
    case 'item': return tr('새 아이템', 'New item');
  }
}
