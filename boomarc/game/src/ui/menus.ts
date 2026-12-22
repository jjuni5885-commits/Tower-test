// 메뉴 화면: 타이틀, 허브, 캠페인, 격납고, 원정, 일일 작전, 아레나, 패스, 퀘스트, 도감, 설정
import type { App, Scene } from '../game/app';
import { INK, rr, outlineText, shade, celFill, FONT } from '../render/style';
import { drawTank, drawPortrait } from '../render/tankArt';
import { drawIcon } from './kit';
import { assets } from '../core/assets';
import { audio } from '../core/audio';
import { L, tr } from '../core/i18n';
import { TANKS, TANK_BY_ID } from '../data/tanks';
import { ITEMS, ITEM_BY_ID } from '../data/items';
import { MAPS, MAP_BY_ID } from '../data/maps';
import { BOSSES } from '../data/bosses';
import { CARDS, CARD_BY_ID } from '../data/cards';
import { CHAPTERS, STAGES, starText } from '../data/campaign';
import { PASS, PASS_XP_PER_TIER, SKINS, TRAILS, ACHIEVEMENTS, QUESTS, MASTERY_SKINS, LEVEL_XP } from '../data/progress';
import { progText, masteryLevel, masteryProgress, passTier, totalStars, stageUnlocked, nextStage, questProgress, claimQuest, codexPercent, ensureQuests, applyUnlocks, checkAchievements } from '../game/progress';
import { EXP_FLOORS, dailyOp, type ArenaSetup } from '../game/modes';
import { todayStr } from '../core/rng';
import { exportSave, importSave } from '../core/save';
import { rewardName } from './battle';
import type { CardDef } from '../data/types';

const RAR_COL: Record<string, string> = { common: '#8fd8ff', rare: '#c46bff', legend: '#ffb02e' };

/** 메뉴 공통 배경: 원경 그림 + 천천히 흐르는 구름 */
function menuBg(app: App, ctx: CanvasRenderingContext2D, t: number, key = 'sky', dim = 0.25) {
  const W = app.W, H = app.H;
  const img = assets.bg(key) ?? assets.title();
  const m = MAP_BY_ID[key] ?? MAP_BY_ID.sky;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, m.sky[0]); g.addColorStop(0.6, m.sky[1]); g.addColorStop(1, m.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (img) {
    const sh = img.naturalHeight * (img === assets.bg(key) ? (m.bgCrop ?? 1) : 1);
    const s = Math.max(W / img.naturalWidth, H / sh) * 1.06;
    const w = img.naturalWidth * s, h = sh * s;
    ctx.drawImage(img, 0, 0, img.naturalWidth, sh, (W - w) / 2 + Math.sin(t * 0.08) * W * 0.02, (H - h) / 2, w, h);
  }
  ctx.fillStyle = `rgba(26,20,35,${dim})`; ctx.fillRect(0, 0, W, H);
}

function logo(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.04);
  const word = 'BOOMARC';
  ctx.font = `900 112px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // 포물선 궤적 장식
  ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-330, 40); ctx.quadraticCurveTo(0, -190, 330, 30); ctx.stroke();
  ctx.strokeStyle = '#ffcf3a'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]); ctx.lineDashOffset = -t * 60; ctx.stroke(); ctx.setLineDash([]);
  // 폭발 별
  ctx.save(); ctx.translate(330, 30);
  ctx.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + t * 0.4; const r = i % 2 ? 26 : 46 + Math.sin(t * 6 + i) * 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath();
  ctx.fillStyle = '#ff8a2e'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 30; ctx.strokeStyle = INK; ctx.strokeText(word, 0, 18);
  ctx.fillStyle = INK; ctx.fillText(word, 0, 30);
  const g = ctx.createLinearGradient(0, -40, 0, 70);
  g.addColorStop(0, '#fff2a0'); g.addColorStop(0.45, '#ffcf3a'); g.addColorStop(0.5, '#ff9a2e'); g.addColorStop(1, '#e8613a');
  ctx.fillStyle = g; ctx.fillText(word, 0, 18);
  ctx.lineWidth = 4; ctx.strokeStyle = '#fff6d0'; ctx.globalAlpha = 0.6; ctx.strokeText(word, -2, 14); ctx.globalAlpha = 1;
  ctx.restore();
}

/** 글자 안내용: 손가락이 주 입력인 기기인지(조작 단추를 띄우는 판단에는 쓰지 않는다) */
const coarse = () => { try { return window.matchMedia('(pointer: coarse)').matches; } catch { return false; } };

export class TitleScene implements Scene {
  t = 0;
  constructor(public app: App) { }
  update(dt: number) {
    this.t += dt;
    const ui = this.app.ui;
    if (this.t > 0.3 && (ui.taps.length || ui.key('Enter') || ui.key(' '))) {
      ui.taps.length = 0;
      audio.unlock(); audio.sfx('click');
      if (!this.app.save.tutorialDone) this.app.startTutorial();
      else this.app.goHub();
    }
  }
  draw(ctx: CanvasRenderingContext2D) {
    const app = this.app, W = app.W, H = app.H, t = this.t;
    const key = assets.title();
    if (key) {
      // 제미나이 키아트를 화면에 꽉 차게(천천히 다가가는 카메라)
      const z = 1.04 + Math.min(1, t / 20) * 0.04;
      const k = Math.max(W / key.naturalWidth, H / key.naturalHeight) * z;
      const w = key.naturalWidth * k, h = key.naturalHeight * k;
      ctx.drawImage(key, (W - w) / 2, (H - h) / 2 + 10, w, h);
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.5);
      g.addColorStop(0, 'rgba(26,20,35,0.35)'); g.addColorStop(1, 'rgba(26,20,35,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.5);
    } else {
      menuBg(app, ctx, t, 'sky', 0.1);
      ctx.save(); ctx.translate(W * 0.2, H * 0.86);
      drawTank(ctx, { shape: 'vulcan', colors: TANK_BY_ID.vulcan.colors, facing: 1, angle: 38 + Math.sin(t * 1.5) * 6, tilt: 0, recoil: Math.max(0, 1 - ((t * 0.6) % 1) * 5), crouch: 0, scale: 2.6, face: 'focus', time: t });
      ctx.restore();
      ctx.save(); ctx.translate(W * 0.8, H * 0.86);
      drawTank(ctx, { shape: 'swarm', colors: TANK_BY_ID.swarm.colors, facing: -1, angle: 30, tilt: 0, recoil: 0, crouch: 0, scale: 2.6, face: Math.sin(t) > 0.6 ? 'hurt' : 'idle', time: t });
      ctx.restore();
      ctx.fillStyle = INK; ctx.fillRect(0, H * 0.86, W, H);
      ctx.fillStyle = '#7fd34e'; ctx.fillRect(0, H * 0.86 + 4, W, 22);
      ctx.fillStyle = '#b4794a'; ctx.fillRect(0, H * 0.86 + 26, W, H);
    }
    logo(ctx, W / 2, H * 0.2, Math.min(1.15, W / 1100), t);
    outlineText(ctx, tr('턴제 포격 대전', 'Turn-Based Artillery Brawl'), W / 2, H * 0.36, 30, '#ffffff', { lw: 7 });
    const a = 0.6 + Math.sin(t * 4) * 0.4;
    ctx.fillStyle = 'rgba(26,20,35,0.55)'; rr(ctx, W / 2 - 300, H * 0.9 - 34, 600, 68, 34); ctx.fill();
    ctx.globalAlpha = a;
    outlineText(ctx, app.ui.touchUI || coarse() ? tr('화면을 눌러 시작', 'TAP TO PLAY') : tr('클릭하거나 Enter로 시작', 'CLICK OR PRESS ENTER'), W / 2, H * 0.9, 40, '#ffe14d', { lw: 9 });
    ctx.globalAlpha = 1;
  }
}

export class MenuScene implements Scene {
  t = 0;
  page: string;
  // 페이지별 선택 상태
  tankSel: string;
  chapter = 1;
  codexTab = 0;
  arena: ArenaSetup;
  confirm: null | { text: string; yes: () => void } = null;
  importText = '';

  constructor(public app: App, page = 'hub') {
    this.page = page;
    this.tankSel = app.save.selTank;
    this.chapter = Math.min(6, nextStage(app.save).ch);
    this.arena = { mode: '1v1', map: 'random', ai: 1, tank: app.save.selTank, tank2: 'swarm', items: [...app.save.loadout] };
    ensureQuests(app.save);
  }

  update(dt: number) {
    this.t += dt;
    const ui = this.app.ui;
    if (ui.key('Escape') && this.page !== 'hub') { audio.sfx('back'); this.page = 'hub'; }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const app = this.app, W = app.W, H = app.H;
    menuBg(app, ctx, this.t, this.page === 'expedition' ? 'magma' : this.page === 'daily' ? dailyOp(todayStr()).map : 'sky', this.page === 'hub' ? 0.25 : 0.45);
    this.topBar(ctx, W);
    switch (this.page) {
      case 'hub': this.hub(ctx, W, H); break;
      case 'campaign': this.campaign(ctx, W, H); break;
      case 'hangar': this.hangar(ctx, W, H); break;
      case 'expedition': this.expedition(ctx, W, H); break;
      case 'daily': this.daily(ctx, W, H); break;
      case 'arena': this.arenaPage(ctx, W, H); break;
      case 'pass': this.pass(ctx, W, H); break;
      case 'quests': this.quests(ctx, W, H); break;
      case 'codex': this.codex(ctx, W, H); break;
      case 'settings': this.settings(ctx, W, H); break;
    }
    if (this.page !== 'hub' && this.app.ui.button('back', 16, H - 76, 140, 60, tr('뒤로', 'Back'), { color: '#8a7aa8', hotkey: 'Esc' })) { this.page = 'hub'; }
    if (this.confirm) {
      const ui = app.ui;
      ctx.fillStyle = 'rgba(26,20,35,0.6)'; ctx.fillRect(0, 0, W, H);
      ui.panel(W / 2 - 260, H / 2 - 120, 520, 240, { title: tr('확인', 'Confirm'), color: '#e8613a' });
      ui.para(this.confirm.text, W / 2 - 220, H / 2 - 50, 440, 20);
      if (ui.button('cy', W / 2 - 220, H / 2 + 40, 200, 60, tr('예', 'Yes'), { color: '#5fc04a' })) { const f = this.confirm.yes; this.confirm = null; f(); }
      if (ui.button('cn', W / 2 + 20, H / 2 + 40, 200, 60, tr('아니요', 'No'), { color: '#8a7aa8' })) this.confirm = null;
    }
  }

  private topBar(ctx: CanvasRenderingContext2D, W: number) {
    const s = this.app.save, ui = this.app.ui;
    ctx.fillStyle = 'rgba(26,20,35,0.6)'; rr(ctx, 12, 10, 330, 58, 18); ctx.fill();
    // 레벨 배지
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(46, 39, 25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4aa3ff'; ctx.beginPath(); ctx.arc(46, 39, 21, 0, Math.PI * 2); ctx.fill();
    outlineText(ctx, String(s.level), 46, 40, 22, '#fff', { lw: 4 });
    outlineText(ctx, s.titleSel ? titleName(s.titleSel) : tr('신병 포수', 'Rookie Gunner'), 82, 28, 17, '#ffe9a8', { align: 'left', lw: 4, maxW: 240 });
    ui.bar(82, 46, 240, 10, s.xp / LEVEL_XP(s.level), '#4aa3ff');
    // 골드, 별, 패스 티어
    const gx = W - 470;
    ctx.fillStyle = 'rgba(26,20,35,0.6)'; rr(ctx, gx, 10, 456, 58, 18); ctx.fill();
    ui.coin(gx + 30, 39, 14); outlineText(ctx, String(s.gold), gx + 52, 40, 22, '#ffe14d', { align: 'left', lw: 5 });
    drawIcon(ctx, 'star', gx + 180, 39, 28); outlineText(ctx, `${totalStars(s)}/90`, gx + 200, 40, 20, '#fff', { align: 'left', lw: 4 });
    outlineText(ctx, tr(`패스 ${passTier(s)}/30`, `Pass ${passTier(s)}/30`), gx + 300, 40, 20, '#e0c0ff', { align: 'left', lw: 4 });
  }

  // ---------- 허브 ----------
  private hub(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const app = this.app, ui = app.ui, s = app.save, t = this.t;
    // 왼쪽: 내 탱크(무대 위)
    const tk = TANK_BY_ID[s.selTank];
    const cx = W * 0.22, cy = H * 0.66;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx, cy + 10, 170, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a4a78'; ctx.beginPath(); ctx.ellipse(cx, cy + 4, 164, 32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a6a9a'; ctx.beginPath(); ctx.ellipse(cx, cy, 150, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(cx, cy);
    drawTank(ctx, { shape: tk.shape, colors: skinColors(s, tk.id), skin: skinBody(s, tk.id), facing: 1, angle: 25 + Math.sin(t * 1.2) * 15, tilt: 0, recoil: 0, crouch: 0, scale: 3.4, face: Math.sin(t * 0.7) > 0.8 ? 'win' : 'idle', time: t });
    ctx.restore();
    outlineText(ctx, L(tk.name), cx, cy + 62, 30, '#fff', { lw: 7 });
    const ml = masteryLevel(s.mastery[tk.id]?.xp ?? 0);
    outlineText(ctx, `${L(tk.role)} / ${tr('숙련', 'Mastery')} Lv.${ml}`, cx, cy + 96, 18, '#ffe9a8', { lw: 4 });
    if (ui.button('hangar', cx - 120, cy + 118, 240, 54, tr('격납고', 'Hangar'), { icon: 'tank', color: '#4aa3ff', hotkey: 'H', key: 'h' })) this.page = 'hangar';
    // 가운데 위: 로고 작게
    logo(ctx, W * 0.62, 132, 0.62, t);
    // 큰 시작 단추: 캠페인 이어하기
    const ns = nextStage(s);
    const bx = W * 0.42, bw = W * 0.54;
    if (ui.button('play', bx, 214, bw, 112, tr('전투 시작', 'PLAY'), { color: '#ff7a3a', size: 46, glow: true, sub: `${ns.ch}-${ns.n} ${L(ns.name)}`, key: 'Enter', hotkey: 'Enter' })) app.startStage(ns.id);
    // 모드 타일 4개
    const tw = (bw - 24) / 2, th = 96;
    const tiles: [string, string, string, string, string][] = [
      ['campaign', tr('캠페인', 'Campaign'), tr(`별 ${totalStars(s)}/90`, `${totalStars(s)}/90 stars`), '#e8613a', 'map'],
      ['expedition', tr('로그라이크 원정', 'Expedition'), s.exp && !s.exp.done && !s.exp.lost ? tr(`${s.exp.floor + 1}층 진행 중`, `Floor ${s.exp.floor + 1} in progress`) : tr(`승천 ${s.ascUnlocked} 해금`, `Ascension ${s.ascUnlocked} unlocked`), '#c44bd8', 'cards'],
      ['daily', tr('일일 특수 작전', 'Daily Op'), s.dailyLast === todayStr() ? tr(`오늘 최고 ${s.dailyBest[todayStr()] ?? 0}`, `Today best ${s.dailyBest[todayStr()] ?? 0}`) : tr('오늘 작전 대기 중!', 'New op today!'), '#45b6ea', 'cal'],
      ['arena', tr('아레나 / 2인 대전', 'Arena / Versus'), tr('1대1, 2대2, 4인 난투', '1v1, 2v2, 4-way, local'), '#5fc04a', 'vs'],
    ];
    tiles.forEach(([id, label, sub, col, icon], i) => {
      const x = bx + (i % 2) * (tw + 24), y = 350 + Math.floor(i / 2) * (th + 20);
      if (ui.button('t_' + id, x, y, tw, th, label, { color: col, size: 26, sub, icon, glow: id === 'daily' && s.dailyLast !== todayStr() })) this.page = id;
    });
    // 아래 줄: 패스, 퀘스트, 도감, 설정
    ensureQuests(s);
    const claimable = [...s.qDaily, ...s.qWeekly].filter((q) => !q.claimed && questProgress(s, q).done).length;
    const row: [string, string, string, string][] = [['pass', tr('패스', 'Pass'), '#a070e0', 'trophy'], ['quests', tr('퀘스트', 'Quests'), '#ffa53a', 'list'], ['codex', tr('도감', 'Codex'), '#4aa3ff', 'book'], ['settings', '', '#8a7aa8', 'gear']];
    const rw = (bw - 3 * 16 - 70) / 3;
    let x = bx;
    row.forEach(([id, label, col, icon]) => {
      const w = id === 'settings' ? 70 : rw;
      if (ui.button('r_' + id, x, H - 88, w, 70, label, { color: col, icon, size: 24 })) this.page = id;
      if (id === 'quests' && claimable) { ctx.fillStyle = '#ff3a5a'; ctx.beginPath(); ctx.arc(x + w - 8, H - 86, 14, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); outlineText(ctx, String(claimable), x + w - 8, H - 85, 16, '#fff', { lw: 3 }); }
      x += w + 16;
    });
    // 다음 패스 보상 안내
    const tier = passTier(s);
    if (tier < 30) {
      const k = (s.passXp % PASS_XP_PER_TIER) / PASS_XP_PER_TIER;
      ctx.fillStyle = 'rgba(26,20,35,0.6)'; rr(ctx, bx, 590, bw, 34, 12); ctx.fill();
      outlineText(ctx, tr('다음 패스 보상: ', 'Next pass reward: ') + rewardName(PASS[tier].reward), bx + 14, 607, 16, '#e0c0ff', { align: 'left', lw: 4, maxW: bw * 0.55 });
      ui.bar(bx + bw * 0.6, 600, bw * 0.38, 14, k, '#c46bff');
    }
  }

  // ---------- 캠페인 ----------
  private campaign(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const ui = this.app.ui, s = this.app.save;
    const px = 40, py = 86, pw = W - 80, ph = H - 180;
    ui.panel(px, py, pw, ph, { title: tr('스토리 캠페인', 'Story Campaign'), color: '#e8613a' });
    // 장 탭
    const tw = (pw - 40) / 6;
    CHAPTERS.forEach((c, i) => {
      const unlocked = stageUnlocked(s, `c${c.id}s1`);
      if (ui.button('ch' + c.id, px + 20 + i * tw, py + 66, tw - 10, 56, `${c.id}. ${L(c.name)}`, { color: unlocked ? (this.chapter === c.id ? '#ffa53a' : '#8a6a5a') : '#6a6074', size: 16, disabled: !unlocked, selected: this.chapter === c.id })) this.chapter = c.id;
    });
    const ch = CHAPTERS[this.chapter - 1];
    const stages = STAGES.filter((x) => x.ch === this.chapter);
    // 지도 위 노드(구불구불한 길)
    const ny = py + 170, nh = ph - 200;
    const map = MAP_BY_ID[stages[0].map];
    const img = assets.bg(map.bg);
    ctx.save(); rr(ctx, px + 20, ny - 20, pw - 40, nh + 10, 16); ctx.clip();
    if (img) { const sc = (pw - 40) / img.naturalWidth; ctx.drawImage(img, px + 20, ny - 20 - (img.naturalHeight * sc - nh) / 2, pw - 40, img.naturalHeight * sc); }
    else { ctx.fillStyle = map.sky[1]; ctx.fillRect(px + 20, ny - 20, pw - 40, nh + 10); }
    ctx.fillStyle = 'rgba(26,20,35,0.25)'; ctx.fillRect(px + 20, ny - 20, pw - 40, nh + 10);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; rr(ctx, px + 20, ny - 20, pw - 40, nh + 10, 16); ctx.stroke();
    const pts = stages.map((_, i) => [px + 110 + i * ((pw - 220) / 4), ny + nh * (i % 2 ? 0.62 : 0.34)] as [number, number]);
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.strokeStyle = '#fff3dc'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]); ctx.stroke(); ctx.setLineDash([]);
    stages.forEach((st, i) => {
      const [x, y] = pts[i];
      const un = stageUnlocked(s, st.id);
      const stars = s.stages[st.id] ?? [false, false, false];
      const boss = st.n === 5, mid = st.n === 3;
      const r = boss ? 54 : 42;
      const col = !un ? '#6a6074' : boss ? '#ff4d4d' : mid ? '#c44bd8' : '#ffa53a';
      if (ui.button('st' + st.id, x - r, y - r, r * 2, r * 2, boss ? '' : `${st.ch}-${st.n}`, { color: col, size: 24, disabled: !un, icon: boss ? 'skull' : !un ? 'lock' : undefined, glow: un && !stars[0] })) this.app.startStage(st.id);
      outlineText(ctx, L(st.name), x, y + r + 22, 18, '#fff', { lw: 5, maxW: 200 });
      stars.forEach((on, k) => drawIcon(ctx, on ? 'star' : 'star0', x - 26 + k * 26, y - r - 12, 24));
      if (ui.over(x - r, y - r, r * 2, r * 2)) {
        const tw2 = 330;
        const tx = Math.min(W - tw2 - 20, Math.max(20, x - tw2 / 2)), ty = y + r + 40;
        ui.panel(tx, ty, tw2, 150, { fill: '#fff8ea' });
        ui.para(L(st.intro), tx + 16, ty + 12, tw2 - 32, 16);
        st.stars.forEach((sr, k) => { drawIcon(ctx, stars[k] ? 'star' : 'star0', tx + 26, ty + 74 + k * 24, 18); ui.text(L(starText(sr)), tx + 42, ty + 74 + k * 24, 15, INK, 'left', 700); });
      }
    });
    outlineText(ctx, tr(`보스: ${L(BOSSES.find((b) => b.id === ch.boss)!.name)}`, `Boss: ${L(BOSSES.find((b) => b.id === ch.boss)!.name)}`), px + pw - 40, py + ph - 30, 20, '#ffd0d0', { align: 'right', lw: 5 });
  }

  // ---------- 격납고 ----------
  private hangar(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const app = this.app, ui = app.ui, s = app.save;
    const px = 30, py = 86, ph = H - 180;
    // 왼쪽: 탱크 목록
    ui.panel(px, py, 300, ph, { title: tr('탱크', 'Tanks'), color: '#4aa3ff' });
    TANKS.forEach((tk, i) => {
      const x = px + 16 + (i % 2) * 136, y = py + 66 + Math.floor(i / 2) * 104;
      const own = s.tanksOwned.includes(tk.id);
      const sel = this.tankSel === tk.id;
      ctx.fillStyle = INK; rr(ctx, x, y + 4, 128, 96, 14); ctx.fill();
      ctx.fillStyle = sel ? '#ffe9a8' : own ? '#e8dcff' : '#a8a0b4'; rr(ctx, x, y, 128, 96, 14); ctx.fill();
      ctx.strokeStyle = sel ? '#ff7a3a' : INK; ctx.lineWidth = sel ? 5 : 3; ctx.stroke();
      ctx.save(); ctx.translate(x + 64, y + 70); if (!own) ctx.globalAlpha = 0.45;
      drawTank(ctx, { shape: tk.shape, colors: tk.colors, facing: 1, angle: 25, tilt: 0, recoil: 0, crouch: 0, scale: 1.2, face: 'idle', time: this.t });
      ctx.restore();
      ui.text(L(tk.name), x + 64, y + 86, 13, INK, 'center', 800, 120);
      if (!own) drawIcon(ctx, 'lock', x + 108, y + 18, 22);
      if (s.selTank === tk.id) drawIcon(ctx, 'check', x + 18, y + 18, 22);
      const tap = ui.hit(x, y, 128, 96); if (tap) { tap.used = true; this.tankSel = tk.id; audio.sfx('click'); }
    });
    // 가운데: 선택한 탱크
    const tk = TANK_BY_ID[this.tankSel];
    const own = s.tanksOwned.includes(tk.id);
    const cx0 = px + 320, cw = W - cx0 - 380;
    ui.panel(cx0, py, cw, ph, { title: L(tk.name), color: tk.colors.body2 });
    ctx.save(); ctx.translate(cx0 + cw / 2, py + 230);
    drawTank(ctx, { shape: tk.shape, colors: skinColors(s, tk.id), skin: skinBody(s, tk.id), facing: 1, angle: 20 + Math.sin(this.t) * 20, tilt: 0, recoil: 0, crouch: 0, scale: 2.6, face: 'idle', time: this.t });
    ctx.restore();
    ui.text(L(tk.role), cx0 + cw / 2, py + 76, 18, '#6a4a8a', 'center', 800);
    ui.para(L(tk.blurb), cx0 + 24, py + 258, cw - 48, 16, '#4a3f55');
    const statNames: [keyof typeof tk.stats, string][] = [['power', tr('화력', 'Power')], ['range', tr('사거리', 'Range')], ['control', tr('정밀', 'Control')], ['mobility', tr('기동', 'Mobility')]];
    statNames.forEach(([k, n], i) => { const y = py + 310 + i * 24; ui.text(n, cx0 + 24, y, 15, INK, 'left', 700); ui.bar(cx0 + 110, y - 6, cw * 0.35, 12, tk.stats[k] / 5, '#ffa53a'); });
    // 탄 3종과 패시브
    let y = py + 310;
    const sx = cx0 + 130 + cw * 0.35;
    tk.shots.forEach((sh, i) => { ui.text(`${['①', '②', 'SS'][i]} ${L(sh.name)}`, sx, y, 15, i === 2 ? '#1a8f8c' : INK, 'left', 800, cw - (sx - cx0) - 16); ui.text(L(sh.desc), sx, y + 18, 12, '#6a6074', 'left', 600, cw - (sx - cx0) - 16); y += 40; });
    ui.text(tr('패시브: ', 'Passive: ') + L(tk.passive.name) + ' - ' + L(tk.passive.desc), cx0 + 24, py + 420, 15, '#3a6a2a', 'left', 800, cw - 48);
    // 숙련
    const ms = s.mastery[tk.id] ?? { xp: 0, trait: -1 };
    const lv = masteryLevel(ms.xp);
    ui.text(tr(`숙련 Lv.${lv}`, `Mastery Lv.${lv}`), cx0 + 24, py + 452, 18, INK, 'left', 900);
    ui.bar(cx0 + 140, py + 445, cw - 170, 14, masteryProgress(ms.xp), '#ffcf3a');
    tk.traits.forEach((tr0, i) => {
      const bx = cx0 + 24 + i * ((cw - 48) / 2 + 0), bw = (cw - 60) / 2;
      const chosen = ms.trait === i;
      if (ui.button('trait' + i, bx + i * 12, py + 474, bw, 70, L(tr0.name), { color: chosen ? '#5fc04a' : '#8a6aa8', size: 18, sub: L(tr0.desc), disabled: !own || lv < 5, selected: chosen })) { ms.trait = i; s.mastery[tk.id] = ms; app.persist(); app.toast(tr('특성 선택!', 'Trait selected!')); }
    });
    if (lv < 5) ui.text(tr('숙련 Lv.5에서 특성 2종 중 하나 선택(언제든 바꿈)', 'Choose 1 of 2 traits at mastery Lv.5 (switch anytime)'), cx0 + cw / 2, py + ph - 14, 14, '#6a6074', 'center', 700);
    // 오른쪽: 장착/구매, 스킨, 로드아웃
    const rx = W - 360;
    ui.panel(rx, py, 330, ph, { title: tr('장비', 'Loadout'), color: '#ffa53a' });
    let ry = py + 70;
    if (own) {
      if (ui.button('equip', rx + 20, ry, 290, 56, s.selTank === tk.id ? tr('사용 중', 'Selected') : tr('이 탱크 사용', 'Use this tank'), { color: s.selTank === tk.id ? '#5fc04a' : '#ffa53a', disabled: s.selTank === tk.id })) { s.selTank = tk.id; app.persist(); }
    } else {
      const u = tk.unlock;
      const how = u.kind === 'pass' ? tr(`패스 ${u.tier}단계 보상`, `Mastery Pass tier ${u.tier}`) : u.kind === 'stage' ? tr(`캠페인 ${u.stage.replace('c', '').replace('s', '-')} 클리어`, `Clear stage ${u.stage.replace('c', '').replace('s', '-')}`) : '';
      if (u.kind === 'gold') { if (ui.button('buyT', rx + 20, ry, 290, 56, tr(`구매 ${u.cost}`, `Buy ${u.cost}`), { color: '#ffcf3a', icon: 'coin', disabled: s.gold < u.cost })) { s.gold -= u.cost; s.tanksOwned.push(tk.id); applyUnlocks(s); checkAchievements(s); app.persist(); audio.sfx('buy'); } }
      else ui.text(tr('해금: ', 'Unlock: ') + how, rx + 165, ry + 28, 16, INK, 'center', 800, 290);
    }
    ry += 72;
    // 스킨
    ui.text(tr('스킨', 'Skins'), rx + 20, ry, 18, INK, 'left', 900); ry += 22;
    const skins: [string, string, boolean][] = [['', tr('기본', 'Default'), true]];
    for (const [id, sk] of Object.entries(SKINS)) if (sk.tank === tk.id) skins.push([id, L(sk.name), s.skinsOwned.includes(id)]);
    skins.push(['neon', L(MASTERY_SKINS.neon.name), lv >= 7], ['gold', L(MASTERY_SKINS.gold.name), lv >= 10]);
    skins.forEach(([id, name, ok], i) => {
      const bx = rx + 20 + (i % 2) * 148, by = ry + Math.floor(i / 2) * 50;
      if (ui.button('skin' + i, bx, by, 140, 42, ok ? name : '🔒 ' + name, { color: (s.skinSel[tk.id] ?? '') === id ? '#5fc04a' : '#8a7aa8', size: 14, disabled: !ok || !own, selected: (s.skinSel[tk.id] ?? '') === id })) { s.skinSel[tk.id] = id; app.persist(); }
    });
    ry += Math.ceil(skins.length / 2) * 50 + 14;
    // 아이템 로드아웃 4칸
    ui.text(tr('전투 아이템(4칸)', 'Battle items (4 slots)'), rx + 20, ry, 18, INK, 'left', 900); ry += 24;
    ITEMS.forEach((it, i) => {
      const bx = rx + 20 + (i % 5) * 58, by = ry + Math.floor(i / 5) * 62;
      const owned = s.itemsOwned.includes(it.id), on = s.loadout.includes(it.id);
      const locked = s.level < it.unlock;
      if (ui.button('it' + it.id, bx, by, 52, 52, '', { icon: it.icon, color: on ? '#5fc04a' : owned ? '#8a7aa8' : '#5a5464', selected: on, disabled: locked })) {
        if (!owned) { if (s.gold >= it.cost) this.confirm = { text: tr(`${L(it.name)} 구매? (${it.cost} 골드)\n${L(it.desc)}`, `Buy ${L(it.name)} for ${it.cost} gold?\n${L(it.desc)}`), yes: () => { s.gold -= it.cost; s.itemsOwned.push(it.id); if (s.loadout.length < 4) s.loadout.push(it.id); app.persist(); audio.sfx('buy'); } }; else app.toast(tr('골드가 부족해요', 'Not enough gold'), '#ff8a8a'); }
        else if (on) s.loadout = s.loadout.filter((x) => x !== it.id);
        else { if (s.loadout.length >= 4) s.loadout.shift(); s.loadout.push(it.id); }
        app.persist();
      }
      if (locked) outlineText(ctx, `Lv${it.unlock}`, bx + 26, by + 44, 12, '#fff', { lw: 3 });
      else if (!owned) outlineText(ctx, String(it.cost), bx + 26, by + 46, 12, '#ffe14d', { lw: 3 });
      if (ui.over(bx, by, 52, 52)) { ui.panel(rx - 250, by - 10, 240, 96, { fill: '#fff8ea' }); ui.text(L(it.name), rx - 238, by + 12, 16, INK, 'left', 900, 216); ui.para(L(it.desc), rx - 238, by + 30, 216, 13, '#4a3f55'); }
    });
    ry += 130;
    ui.text(tr('포탄 꼬리', 'Shell trail'), rx + 20, ry, 16, INK, 'left', 900);
    s.trailsOwned.forEach((tid, i) => {
      const bx = rx + 20 + (i % 6) * 48, by = ry + 14;
      if (ui.button('tr' + tid, bx, by, 42, 34, '', { color: TRAILS[tid]?.color ?? '#fff', selected: s.trailSel === tid })) { s.trailSel = tid; app.persist(); }
    });
  }

  // ---------- 원정 ----------
  private expedition(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const app = this.app, ui = app.ui, s = app.save, e = s.exp;
    const px = 40, py = 86, pw = W - 80, ph = H - 180;
    ui.panel(px, py, pw, ph, { title: tr('로그라이크 시너지 원정', 'Roguelike Synergy Expedition'), color: '#c44bd8' });
    if (!e || e.done || e.lost) {
      if (e && (e.done || e.lost)) {
        outlineText(ctx, e.done ? tr('원정 완주!', 'EXPEDITION CLEARED!') : tr(`${e.floor + 1}층에서 원정 실패`, `Fell on floor ${e.floor + 1}`), W / 2, py + 100, 36, e.done ? '#ffcf3a' : '#ff8a8a', { lw: 7 });
        ui.text(tr(`모은 카드 ${e.cards.length}장, 원정 골드 ${e.gold}`, `${e.cards.length} cards, ${e.gold} run gold`), W / 2, py + 144, 18, INK, 'center', 700);
        if (ui.button('expclaim', W / 2 - 160, py + 170, 320, 60, tr(`원정 골드 ${e.gold} 받기`, `Claim ${e.gold} gold`), { color: '#ffcf3a' })) { s.gold += e.gold; s.exp = null; app.persist(); audio.sfx('buy'); }
        this.cardRow(ctx, e.cards, px + 30, py + 260, pw - 60);
        return;
      }
      ui.para(tr('10층을 내려가며 이길 때마다 카드 3장 중 1장을 고른다. 카드끼리 겹치면 사기 빌드가 완성된다. 체력은 층 사이에 이어진다. 보스를 잡으면 다음 승천 난이도가 열린다.', 'Descend 10 floors. After every win pick 1 of 3 cards; stack synergies into a broken build. HP carries between floors. Beat the boss to unlock the next Ascension.'), px + 40, py + 80, pw - 80, 19);
      ui.text(tr('탱크: ', 'Tank: ') + L(TANK_BY_ID[s.selTank].name), px + 40, py + 170, 20, INK, 'left', 800);
      ui.text(tr('승천 난이도 선택', 'Choose Ascension'), px + 40, py + 216, 20, INK, 'left', 900);
      for (let a = 0; a <= 10; a++) {
        const ok = a <= s.ascUnlocked;
        if (ui.button('asc' + a, px + 40 + a * 70, py + 240, 60, 60, String(a), { color: ok ? (a === 0 ? '#5fc04a' : shade('#c44bd8', -a * 0.04)) : '#6a6074', disabled: !ok })) app.startExpedition(a);
      }
      ui.text(tr('승천마다 적 체력 +8%, 엘리트와 보스 강화', 'Each Ascension: +8% enemy HP, tougher elites and bosses'), px + 40, py + 330, 16, '#6a6074', 'left', 700);
      ui.text(tr(`카드 발견 ${s.cardsSeen.length}/${CARDS.length}`, `Cards discovered ${s.cardsSeen.length}/${CARDS.length}`), px + 40, py + 370, 18, INK, 'left', 800);
      return;
    }
    // 카드 고르기
    if (e.choices) {
      outlineText(ctx, tr('카드 1장을 고르세요', 'Pick 1 card'), W / 2, py + 90, 34, '#fff', { lw: 7 });
      const cw = 260, gap = 30, x0 = W / 2 - (cw * 3 + gap * 2) / 2;
      e.choices.forEach((id, i) => {
        const c = CARD_BY_ID[id]; if (!c) return;
        const x = x0 + i * (cw + gap), y = py + 130 + Math.sin(this.t * 2 + i) * 4;
        this.cardFace(ctx, c, x, y, cw, 330, e.cards.filter((k) => CARD_BY_ID[k]?.tag === c.tag).length);
        const tap = ui.hit(x, y, cw, 330);
        if (tap || ui.key(String(i + 1))) { if (tap) tap.used = true; e.cards.push(id); if (!s.cardsSeen.includes(id)) s.cardsSeen.push(id); e.choices = null; app.persist(); audio.sfx('reward'); }
      });
      if (ui.button('skipcard', W / 2 - 110, py + ph - 80, 220, 54, tr('건너뛰기(+30골드)', 'Skip (+30 gold)'), { color: '#8a7aa8', size: 18 })) { e.gold += 30; e.choices = null; app.persist(); }
      return;
    }
    // 층 지도
    const kind = EXP_FLOORS[e.floor];
    const nx = px + 60, nw = pw - 120;
    ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(nx, py + 120); ctx.lineTo(nx + nw, py + 120); ctx.stroke();
    EXP_FLOORS.forEach((k, i) => {
      const x = nx + (i * nw) / 9, y = py + 120;
      const col = k === 'boss' ? '#ff4d4d' : k === 'elite' ? '#c44bd8' : k === 'shop' ? '#ffcf3a' : k === 'rest' ? '#5fc04a' : '#ffa53a';
      const r = i === e.floor ? 30 : 22;
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < e.floor ? '#6a6074' : col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      drawIcon(ctx, k === 'boss' ? 'skull' : k === 'elite' ? 'star' : k === 'shop' ? 'coin' : k === 'rest' ? 'wrench' : 'tank', x, y, r * 1.1);
      if (i === e.floor) outlineText(ctx, tr('현재', 'NOW'), x, y - 46, 16, '#fff', { lw: 4 });
      outlineText(ctx, String(i + 1), x, y + r + 16, 14, '#fff', { lw: 3 });
    });
    ui.text(tr(`승천 ${e.asc}  /  체력 ${Math.round(e.hp * 100)}%  /  원정 골드 ${e.gold}`, `Ascension ${e.asc}  /  HP ${Math.round(e.hp * 100)}%  /  Run gold ${e.gold}`), px + 40, py + 190, 20, INK, 'left', 800);
    const by = py + 220;
    if (kind === 'shop') {
      ui.text(tr('정비 상점', 'Supply Shop'), px + 40, by + 20, 24, INK, 'left', 900);
      if (!e.shop) { e.shop = app.rollCards(e, true); app.persist(); }
      e.shop.forEach((id, i) => {
        const c = CARD_BY_ID[id]; if (!c) return;
        const price = c.rarity === 'legend' ? 150 : c.rarity === 'rare' ? 90 : 50;
        const x = px + 40 + i * 250;
        this.cardFace(ctx, c, x, by + 46, 230, 220, 0);
        if (ui.button('buyc' + i, x + 20, by + 274, 190, 46, `${price}`, { icon: 'coin', color: '#ffcf3a', disabled: e.gold < price })) { e.gold -= price; e.cards.push(id); if (!s.cardsSeen.includes(id)) s.cardsSeen.push(id); e.shop?.splice(i, 1); app.persist(); audio.sfx('buy'); }
      });
      if (ui.button('heal', px + pw - 300, by + 60, 260, 60, tr('수리 +40% (60)', 'Repair +40% (60)'), { color: '#5fc04a', disabled: e.gold < 60 || e.hp >= 1 })) { e.gold -= 60; e.hp = Math.min(1, e.hp + 0.4); app.persist(); }
      if (ui.button('leave', px + pw - 300, by + 140, 260, 60, tr('다음 층으로', 'Next floor'), { color: '#ffa53a', key: 'Enter' })) { e.floor++; e.shop = null; app.persist(); }
    } else if (kind === 'rest') {
      ui.text(tr('휴식처: 하나를 고르세요', 'Rest site: choose one'), px + 40, by + 20, 24, INK, 'left', 900);
      if (ui.button('rest1', px + 40, by + 60, 360, 90, tr('완전 수리', 'Full repair'), { color: '#5fc04a', sub: tr('체력 100%', 'HP to 100%') })) { e.hp = 1; e.floor++; app.persist(); }
      if (ui.button('rest2', px + 430, by + 60, 360, 90, tr('희귀 카드 뽑기', 'Draw a rare card'), { color: '#c46bff', sub: tr('카드 1장 즉시 획득', 'Gain 1 card now') })) { const c = CARDS.filter((x) => x.rarity !== 'common'); const pick = c[Math.floor(Math.random() * c.length)].id; e.cards.push(pick); if (!s.cardsSeen.includes(pick)) s.cardsSeen.push(pick); e.floor++; app.persist(); app.toast(L(CARD_BY_ID[pick].name), RAR_COL[CARD_BY_ID[pick].rarity]); }
    } else {
      if (ui.button('fight', W / 2 - 200, by + 10, 400, 96, kind === 'boss' ? tr('보스전 시작!', 'Fight the Boss!') : kind === 'elite' ? tr('정예전 시작', 'Fight the Elite') : tr('전투 시작', 'Fight'), { color: kind === 'boss' ? '#ff4d4d' : kind === 'elite' ? '#c44bd8' : '#ff7a3a', glow: true, key: 'Enter', size: 34 })) app.expeditionFight();
    }
    ui.text(tr(`내 빌드 (${e.cards.length}장)`, `My build (${e.cards.length} cards)`), px + 40, py + ph - 150, 18, INK, 'left', 900);
    this.cardRow(ctx, e.cards, px + 40, py + ph - 132, pw - 80);
    if (ui.button('abandon', px + pw - 220, py + 160, 190, 44, tr('원정 포기', 'Abandon'), { color: '#8a6a6a', size: 16 })) this.confirm = { text: tr('원정을 포기할까요? 모은 원정 골드는 받습니다.', 'Abandon this run? You keep the run gold.'), yes: () => { e.lost = true; app.persist(); } };
  }

  private cardFace(ctx: CanvasRenderingContext2D, c: CardDef, x: number, y: number, w: number, h: number, synergy: number) {
    const ui = this.app.ui, col = RAR_COL[c.rarity];
    ctx.fillStyle = INK; rr(ctx, x, y + 6, w, h, 18); ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, shade(col, 0.5)); g.addColorStop(1, col);
    ctx.fillStyle = g; rr(ctx, x, y, w, h, 18); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#fff8ea'; rr(ctx, x + 12, y + 12, w - 24, h * 0.42, 12); ctx.fill(); ctx.stroke();
    // 대표 그림(태그별 아이콘 확대)
    const icon = { split: 'cards', fire: 'bolt', ice: 'shield', terrain: 'dirt', wind: 'wind', crit: 'scope', tank: 'wrench', tempo: 'clock', gold: 'coin', bounce: 'magnet' }[c.tag] ?? 'star';
    drawIcon(ctx, icon, x + w / 2, y + 12 + h * 0.21, h * 0.24);
    outlineText(ctx, L(c.name), x + w / 2, y + h * 0.5 + 18, 20, '#fff', { lw: 5, maxW: w - 20 });
    ui.para(L(c.desc), x + 16, y + h * 0.5 + 38, w - 32, 15, INK);
    outlineText(ctx, c.rarity === 'legend' ? tr('전설', 'LEGEND') : c.rarity === 'rare' ? tr('희귀', 'RARE') : tr('일반', 'COMMON'), x + w / 2, y + h - 18, 14, '#fff', { lw: 4 });
    if (synergy > 0) outlineText(ctx, tr(`시너지 +${synergy}`, `Synergy +${synergy}`), x + w - 50, y + 22, 14, '#ffe14d', { lw: 4 });
  }

  private cardRow(ctx: CanvasRenderingContext2D, ids: string[], x: number, y: number, w: number) {
    const ui = this.app.ui;
    const cw = Math.min(110, w / Math.max(1, ids.length));
    ids.forEach((id, i) => {
      const c = CARD_BY_ID[id]; if (!c) return;
      const cx = x + i * cw;
      ctx.fillStyle = RAR_COL[c.rarity]; ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, cx, y, cw - 8, 64, 10); ctx.fill(); ctx.stroke();
      ui.text(L(c.name), cx + (cw - 8) / 2, y + 32, 12, INK, 'center', 800, cw - 16);
      if (ui.over(cx, y, cw - 8, 64)) { ui.panel(Math.min(this.app.W - 290, cx), y - 110, 280, 100, { fill: '#fff8ea' }); ui.text(L(c.name), Math.min(this.app.W - 290, cx) + 14, y - 88, 16, INK, 'left', 900); ui.para(L(c.desc), Math.min(this.app.W - 290, cx) + 14, y - 70, 252, 14); }
    });
  }

  // ---------- 일일 작전 ----------
  private daily(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const app = this.app, ui = app.ui, s = app.save;
    const op = dailyOp(todayStr());
    const px = W / 2 - 420, py = 90, pw = 840, ph = H - 190;
    ui.panel(px, py, pw, ph, { title: tr(`일일 특수 작전  ${op.date}`, `Daily Special Op  ${op.date}`), color: '#45b6ea' });
    const map = MAP_BY_ID[op.map];
    ui.text(tr('전장: ', 'Battlefield: ') + L(map.name), px + 40, py + 86, 24, INK, 'left', 900);
    ui.text(L(map.gimmick), px + 40, py + 116, 16, '#6a6074', 'left', 700);
    op.rules.forEach((r, i) => {
      const y = py + 150 + i * 70;
      ctx.fillStyle = '#ffe9a8'; ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, px + 40, y, pw - 80, 58, 12); ctx.fill(); ctx.stroke();
      ui.text(L(r.name), px + 60, y + 18, 20, '#b23a22', 'left', 900);
      ui.text(L(r.desc), px + 60, y + 42, 15, INK, 'left', 700, pw - 140);
    });
    ui.text(tr('적: ', 'Enemies: ') + op.enemies.map((id) => L(TANK_BY_ID[id].name)).join(', '), px + 40, py + 310, 18, INK, 'left', 800);
    ui.text(tr(`오늘 최고 점수 ${s.dailyBest[todayStr()] ?? 0}   연속 ${s.dailyStreak}일`, `Today's best ${s.dailyBest[todayStr()] ?? 0}   Streak ${s.dailyStreak} days`), px + 40, py + 346, 20, '#1a6a8f', 'left', 900);
    ui.text(tr('매일 바뀌는 맵과 규칙. 첫 출격마다 연속 보너스 골드', 'New map and rules every day. Streak bonus gold on your first run'), px + 40, py + 380, 15, '#6a6074', 'left', 700);
    if (ui.button('dgo', W / 2 - 180, py + ph - 100, 360, 80, tr('작전 개시', 'Start Op'), { color: '#45b6ea', glow: true, key: 'Enter', size: 32 })) app.startDaily();
  }

  // ---------- 아레나 ----------
  private arenaPage(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const app = this.app, ui = app.ui, s = app.save, a = this.arena;
    const px = 60, py = 90, pw = W - 120, ph = H - 190;
    ui.panel(px, py, pw, ph, { title: tr('커스텀 아레나', 'Custom Arena'), color: '#5fc04a' });
    const modes: [ArenaSetup['mode'], string][] = [['1v1', '1 vs 1'], ['2v2', tr('2 vs 2 팀전', '2 vs 2 Teams')], ['ffa', tr('4인 난투', '4-Way Brawl')], ['hotseat', tr('로컬 2인', 'Local 2P')]];
    modes.forEach(([id, label], i) => { if (ui.button('am' + id, px + 30 + i * ((pw - 60) / 4), py + 70, (pw - 60) / 4 - 14, 60, label, { color: a.mode === id ? '#ffa53a' : '#8a7aa8', selected: a.mode === id, size: 20 })) a.mode = id; });
    ui.text(tr('전장', 'Map'), px + 30, py + 160, 20, INK, 'left', 900);
    const maps = ['random', ...MAPS.map((m) => m.id)];
    maps.forEach((id, i) => { const label = id === 'random' ? tr('무작위', 'Random') : L(MAP_BY_ID[id].name); if (ui.button('amap' + id, px + 30 + (i % 5) * ((pw - 60) / 5), py + 180 + Math.floor(i / 5) * 58, (pw - 60) / 5 - 12, 48, label, { color: a.map === id ? '#45b6ea' : '#6a7a9a', selected: a.map === id, size: 15 })) a.map = id; });
    if (a.mode !== 'hotseat') {
      ui.text(tr('AI 수준', 'AI level'), px + 30, py + 318, 20, INK, 'left', 900);
      [tr('루키', 'Rookie'), tr('베테랑', 'Veteran'), tr('에이스', 'Ace'), tr('마스터', 'Master')].forEach((n, i) => { if (ui.button('ai' + i, px + 30 + i * 170, py + 338, 156, 50, n, { color: a.ai === i ? '#ff7a3a' : '#8a7aa8', selected: a.ai === i, size: 18 })) a.ai = i; });
    } else {
      ui.text(tr('2P 탱크', 'Player 2 tank'), px + 30, py + 318, 20, INK, 'left', 900);
      s.tanksOwned.forEach((id, i) => { if (ui.button('p2' + id, px + 30 + i * 130, py + 338, 120, 50, L(TANK_BY_ID[id].name), { color: a.tank2 === id ? '#ff8fa8' : '#8a7aa8', selected: a.tank2 === id, size: 13 })) a.tank2 = id; });
    }
    ui.text(tr('내 탱크: ', 'Your tank: ') + L(TANK_BY_ID[s.selTank].name) + tr('  (격납고에서 변경)', '  (change in Hangar)'), px + 30, py + 420, 18, INK, 'left', 800);
    if (ui.button('ago', W / 2 - 180, py + ph - 96, 360, 76, tr('대전 시작', 'Start Battle'), { color: '#5fc04a', glow: true, key: 'Enter', size: 30 })) {
      const map = a.map === 'random' ? MAPS[Math.floor(Math.random() * MAPS.length)].id : a.map;
      app.startArena({ ...a, map, tank: s.selTank, items: [...s.loadout] });
    }
    void ctx;
  }

  // ---------- 패스 ----------
  private pass(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const ui = this.app.ui, s = this.app.save;
    const px = 30, py = 86, pw = W - 60, ph = H - 180;
    const tier = passTier(s);
    ui.panel(px, py, pw, ph, { title: tr(`마스터리 패스  ${tier}/30`, `Mastery Pass  ${tier}/30`), color: '#a070e0' });
    ui.text(tr('전투할 때마다(지거나 이겨도) 경험치가 쌓여 보상이 자동으로 열립니다', 'Every battle, win or lose, fills the pass. Rewards unlock automatically.'), px + pw / 2, py + 76, 16, '#4a3f55', 'center', 700);
    ui.bar(px + 40, py + 96, pw - 80, 16, tier >= 30 ? 1 : (s.passXp % PASS_XP_PER_TIER) / PASS_XP_PER_TIER, '#c46bff');
    const cols = 10, cw = (pw - 60) / cols, chh = (ph - 160) / 3;
    PASS.forEach((p, i) => {
      const x = px + 30 + (i % cols) * cw, y = py + 130 + Math.floor(i / cols) * chh;
      const got = p.tier <= tier;
      ctx.fillStyle = INK; rr(ctx, x + 4, y + 4, cw - 8, chh - 10, 12); ctx.fill();
      ctx.fillStyle = got ? '#ffe9a8' : p.tier === tier + 1 ? '#e8dcff' : '#b8b0c4'; rr(ctx, x + 4, y, cw - 8, chh - 10, 12); ctx.fill();
      ctx.strokeStyle = p.tier === tier + 1 ? '#ff7a3a' : INK; ctx.lineWidth = p.tier === tier + 1 ? 5 : 3; ctx.stroke();
      outlineText(ctx, String(p.tier), x + 22, y + 18, 16, '#fff', { lw: 4 });
      const r = p.reward;
      if (r.kind === 'tank') { ctx.save(); ctx.translate(x + cw / 2, y + chh * 0.55); const t = TANK_BY_ID[r.id]; drawTank(ctx, { shape: t.shape, colors: t.colors, facing: 1, angle: 20, tilt: 0, recoil: 0, crouch: 0, scale: 0.9, face: 'idle', time: this.t }); ctx.restore(); }
      else drawIcon(ctx, r.kind === 'gold' ? 'coin' : r.kind === 'title' ? 'trophy' : r.kind === 'trail' ? 'bolt' : 'gift', x + cw / 2, y + chh * 0.4, 34);
      ui.text(rewardName(r), x + cw / 2, y + chh - 28, 12, INK, 'center', 800, cw - 16);
      if (got) drawIcon(ctx, 'check', x + cw - 22, y + 18, 20);
    });
  }

  // ---------- 퀘스트 ----------
  private quests(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const app = this.app, ui = app.ui, s = app.save;
    ensureQuests(s);
    const px = W / 2 - 440, py = 86, pw = 880;
    ui.panel(px, py, pw, H - 180, { title: tr('퀘스트', 'Quests'), color: '#ffa53a' });
    const row = (q: typeof s.qDaily[0], y: number) => {
      const d = QUESTS.find((x) => x.id === q.id)!; const p = questProgress(s, q);
      ctx.fillStyle = q.claimed ? '#d8f0c8' : '#fff8ea'; ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, px + 30, y, pw - 60, 62, 12); ctx.fill(); ctx.stroke();
      ui.text(L(d.name), px + 50, y + 20, 19, INK, 'left', 800, 380);
      ui.bar(px + 50, y + 38, 360, 12, p.cur / p.n, '#ffa53a');
      ui.text(progText(p.cur, p.n), px + 430, y + 44, 14, INK, 'left', 800);
      ui.coin(px + 520, y + 31, 10); ui.text(`${d.gold}  +${d.xp}XP`, px + 536, y + 31, 16, '#8a5a12', 'left', 800);
      if (q.claimed) drawIcon(ctx, 'check', px + pw - 90, y + 31, 30);
      else if (ui.button('q' + q.id, px + pw - 170, y + 8, 120, 46, tr('받기', 'Claim'), { color: '#5fc04a', disabled: !p.done, size: 18, glow: p.done })) { if (claimQuest(s, q)) { applyUnlocks(s); checkAchievements(s); app.persist(); audio.sfx('reward'); app.toast(tr('보상 받음!', 'Reward claimed!')); } }
    };
    ui.text(tr('일일 미션 (매일 바뀜)', 'Daily missions (reset daily)'), px + 40, py + 78, 20, INK, 'left', 900);
    s.qDaily.forEach((q, i) => row(q, py + 96 + i * 72));
    ui.text(tr('주간 미션', 'Weekly missions'), px + 40, py + 330, 20, INK, 'left', 900);
    s.qWeekly.forEach((q, i) => row(q, py + 348 + i * 72));
  }

  // ---------- 도감 ----------
  private codex(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const app = this.app, ui = app.ui, s = app.save;
    const px = 30, py = 86, pw = W - 60, ph = H - 180;
    const cp = codexPercent(s);
    ui.panel(px, py, pw, ph, { title: tr(`도감  수집률 ${Math.round(cp.total * 100)}%`, `Codex  ${Math.round(cp.total * 100)}% complete`), color: '#4aa3ff' });
    const tabs = [[tr('탱크', 'Tanks'), cp.tanks], [tr('보스', 'Bosses'), cp.bosses], [tr('카드', 'Cards'), cp.cards], [tr('업적', 'Achievements'), cp.ach]] as const;
    tabs.forEach(([n, k], i) => { if (ui.button('cx' + i, px + 20 + i * ((pw - 40) / 4), py + 64, (pw - 40) / 4 - 12, 52, `${n} ${Math.round(k * 100)}%`, { color: this.codexTab === i ? '#ffa53a' : '#6a7a9a', selected: this.codexTab === i, size: 18 })) this.codexTab = i; });
    const y0 = py + 134;
    if (this.codexTab === 0) TANKS.forEach((t, i) => {
      const x = px + 30 + (i % 4) * ((pw - 60) / 4), y = y0 + Math.floor(i / 4) * 200, w = (pw - 60) / 4 - 16;
      const own = s.tanksOwned.includes(t.id);
      ctx.fillStyle = own ? '#fff8ea' : '#c8c0d4'; ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, x, y, w, 186, 14); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(x + w / 2, y + 100); if (!own) ctx.globalAlpha = 0.35; drawTank(ctx, { shape: t.shape, colors: t.colors, facing: 1, angle: 25, tilt: 0, recoil: 0, crouch: 0, scale: 1.6, face: 'idle', time: this.t }); ctx.restore();
      ui.text(own ? L(t.name) : '???', x + w / 2, y + 130, 17, INK, 'center', 900, w - 10);
      ui.text(tr(`숙련 Lv.${masteryLevel(s.mastery[t.id]?.xp ?? 0)}`, `Mastery Lv.${masteryLevel(s.mastery[t.id]?.xp ?? 0)}`), x + w / 2, y + 156, 14, '#6a6074', 'center', 700);
    });
    if (this.codexTab === 1) BOSSES.forEach((b, i) => {
      const x = px + 30 + (i % 3) * ((pw - 60) / 3), y = y0 + Math.floor(i / 3) * 200, w = (pw - 60) / 3 - 16;
      const seen = s.bossesBeaten.includes(b.id);
      ctx.fillStyle = seen ? '#fff8ea' : '#c8c0d4'; ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, x, y, w, 186, 14); ctx.fill(); ctx.stroke();
      drawPortrait(ctx, { shape: b.look, colors: seen ? b.colors : { ...b.colors, body: '#3a3448', body2: '#2a2438', accent: '#4a4458' }, facing: 1, angle: 20, tilt: 0, recoil: 0, crouch: 0, scale: b.scale, face: 'idle', time: this.t }, x + 70, y + 93, 56);
      ui.text(seen ? L(b.name) : '???', x + 140, y + 70, 20, INK, 'left', 900, w - 150);
      ui.para(seen ? L(b.title) : tr('캠페인에서 격파하면 기록됩니다', 'Defeat it in the campaign to record'), x + 140, y + 92, w - 150, 14, '#6a6074');
    });
    if (this.codexTab === 2) CARDS.forEach((c, i) => {
      const cols = 8, w = (pw - 60) / cols;
      const x = px + 30 + (i % cols) * w, y = y0 + Math.floor(i / cols) * 70;
      const seen = s.cardsSeen.includes(c.id);
      ctx.fillStyle = seen ? RAR_COL[c.rarity] : '#8a8494'; ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, x, y, w - 8, 60, 10); ctx.fill(); ctx.stroke();
      ui.text(seen ? L(c.name) : '???', x + (w - 8) / 2, y + 30, 12, INK, 'center', 800, w - 16);
      if (seen && ui.over(x, y, w - 8, 60)) { ui.panel(Math.min(W - 300, x), y + 64, 280, 90, { fill: '#fff8ea' }); ui.para(L(c.desc), Math.min(W - 300, x) + 14, y + 78, 252, 14); }
    });
    if (this.codexTab === 3) {
      const cols = 5, w = (pw - 60) / cols, hh = Math.min(62, (ph - 160) / 7);
      ACHIEVEMENTS.forEach((a, i) => {
        const x = px + 30 + (i % cols) * w, y = y0 + Math.floor(i / cols) * hh;
        const done = s.achClaimed.includes(a.id);
        ctx.fillStyle = done ? '#ffe9a8' : '#e0dae8'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; rr(ctx, x, y, w - 8, hh - 6, 10); ctx.fill(); ctx.stroke();
        drawIcon(ctx, done ? 'trophy' : 'lock', x + 22, y + (hh - 6) / 2, 26);
        ui.text(L(a.name), x + 42, y + (hh - 6) / 2 - 9, 14, INK, 'left', 900, w - 60);
        ui.text(L(a.desc), x + 42, y + (hh - 6) / 2 + 10, 11, '#6a6074', 'left', 700, w - 60);
      });
    }
  }

  // ---------- 설정 ----------
  private settings(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const app = this.app, ui = app.ui, s = app.save, st = s.settings;
    const px = W / 2 - 380, py = 86, pw = 760;
    ui.panel(px, py, pw, H - 180, { title: tr('설정', 'Settings'), color: '#8a7aa8' });
    let y = py + 70;
    const row = (label: string) => { ui.text(label, px + 40, y + 24, 20, INK, 'left', 800); };
    row(tr('언어', 'Language'));
    if (ui.button('lko', px + 330, y, 180, 48, '한국어', { color: app.lang === 'ko' ? '#ffa53a' : '#8a7aa8', selected: app.lang === 'ko', size: 18 })) app.setLanguage('ko');
    if (ui.button('len', px + 530, y, 180, 48, 'English', { color: app.lang === 'en' ? '#ffa53a' : '#8a7aa8', selected: app.lang === 'en', size: 18 })) app.setLanguage('en');
    y += 56;
    const vol = (label: string, key: 'master' | 'sfx' | 'music') => {
      row(label);
      if (ui.button('vm' + key, px + 330, y, 60, 48, '-', { color: '#8a7aa8' })) st[key] = Math.max(0, Math.round((st[key] - 0.1) * 10) / 10);
      ui.bar(px + 410, y + 16, 220, 16, st[key], '#45b6ea');
      if (ui.button('vp' + key, px + 650, y, 60, 48, '+', { color: '#8a7aa8' })) st[key] = Math.min(1, Math.round((st[key] + 0.1) * 10) / 10);
      audio.vol = { master: st.master, sfx: st.sfx, music: st.music }; audio.applyVol();
      y += 54;
    };
    vol(tr('전체 소리', 'Master volume'), 'master'); vol(tr('효과음', 'Sound effects'), 'sfx'); vol(tr('배경음', 'Music'), 'music');
    row(tr('턴 제한 시간', 'Turn timer'));
    [15, 20, 30, 45].forEach((n, i) => { if (ui.button('tt' + n, px + 330 + i * 96, y, 86, 48, `${n}s`, { color: st.turnTime === n ? '#ffa53a' : '#8a7aa8', selected: st.turnTime === n, size: 18 })) st.turnTime = n; });
    y += 56;
    row(tr('화면 흔들림', 'Screen shake'));
    if (ui.button('shake', px + 330, y, 180, 48, st.shake ? 'ON' : 'OFF', { color: st.shake ? '#5fc04a' : '#8a7aa8', size: 18 })) st.shake = !st.shake;
    if (ui.button('tut', px + 530, y, 180, 48, tr('튜토리얼 다시', 'Replay tutorial'), { color: '#8a7aa8', size: 15 })) app.startTutorial();
    y += 56;
    row(tr('조준 보조선 길게', 'Longer aim guide'));
    if (ui.button('guide', px + 330, y, 180, 48, st.guide ? 'ON' : 'OFF', { color: st.guide ? '#5fc04a' : '#8a7aa8', size: 18 })) st.guide = !st.guide;
    y += 56;
    row(tr('진행 백업', 'Save backup'));
    if (ui.button('exp', px + 330, y, 180, 48, tr('코드 복사', 'Copy code'), { color: '#45b6ea', size: 17 })) {
      const code = exportSave(s);
      try { void navigator.clipboard.writeText(code); app.toast(tr('백업 코드를 복사했어요', 'Backup code copied')); } catch { app.toast(tr('복사 실패', 'Copy failed'), '#ff8a8a'); }
    }
    if (ui.button('imp', px + 530, y, 180, 48, tr('코드로 복구', 'Restore'), { color: '#ffa53a', size: 17 })) {
      const code = window.prompt(tr('백업 코드를 붙여 넣으세요', 'Paste your backup code')) ?? '';
      if (code) { const ns = importSave(code); if (ns) { Object.assign(s, ns); app.persist(); app.toast(tr('복구했어요', 'Progress restored')); } else app.toast(tr('코드가 올바르지 않아요', 'Invalid code'), '#ff8a8a'); }
    }
    app.persist();
    void ctx;
  }
}

function skinColors(s: import('../core/save').SaveData, tank: string) {
  const t = TANK_BY_ID[tank]; const id = s.skinSel[tank] ?? '';
  const lv = masteryLevel(s.mastery[tank]?.xp ?? 0);
  if (SKINS[id]) return { ...t.colors, body: SKINS[id].body, body2: SKINS[id].body2, accent: SKINS[id].accent };
  if (id === 'gold' && lv >= 10) return { ...t.colors, body: MASTERY_SKINS.gold.body, body2: MASTERY_SKINS.gold.body2, accent: MASTERY_SKINS.gold.accent };
  if (id === 'neon' && lv >= 7) return { ...t.colors, body: MASTERY_SKINS.neon.body, body2: MASTERY_SKINS.neon.body2, accent: MASTERY_SKINS.neon.accent, glow: MASTERY_SKINS.neon.accent };
  return t.colors;
}

function titleName(id: string) { const p = PASS.find((x) => x.reward.kind === 'title' && x.reward.id === id); return p && p.reward.kind === 'title' ? L(p.reward.name) : id; }
void ITEM_BY_ID; void celFill;
function skinBody(s: import('../core/save').SaveData, tank: string) {
  const c = skinColors(s, tank);
  return c === TANK_BY_ID[tank].colors ? undefined : c.body;
}
