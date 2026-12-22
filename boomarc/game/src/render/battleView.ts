// 전투 화면: 3단 패럴랙스 배경, 파괴 지형, 위험 구역, 탱크, 포탄, 이펙트, 시네마틱 카메라
import type { Match, Unit, Ev } from '../sim/match';
import { TerrainRenderer, texFromImage } from './terrainRender';
import { Fx, type Banner } from './fx';
import { drawTank, type TankLook } from './tankArt';
import { INK, shade, outlineText, rr, celFill } from './style';
import { assets } from '../core/assets';
import { TRAILS, SKINS, MASTERY_SKINS } from '../data/progress';
import { tr } from '../core/i18n';
import { audio } from '../core/audio';

export interface Cam { x: number; y: number; z: number; tx: number; ty: number; tz: number; shake: number }

export class BattleView {
  m: Match;
  tr: TerrainRenderer;
  fx = new Fx();
  cam: Cam;
  banners: Banner[] = [];
  hitT: Record<number, number> = {};
  lastImpact: Record<number, [number, number]> = {};
  private turnImpact = false;
  time = 0;
  stopT = 0;
  slowT = 0;
  impactZoomT = 0;
  trailColor: Record<number, string> = {};
  skins: Record<number, Partial<TankLook['colors']>> = {};
  shakeOn = true;
  freeCam = 0;
  deadT: Record<number, number> = {};
  private driveT: Record<number, number> = {};
  private prevX: Record<number, number> = {};
  private puffT = 0;
  private softBg: HTMLCanvasElement | null = null;
  private wrecks: Record<number, HTMLCanvasElement> = {};

  constructor(m: Match) {
    this.m = m;
    this.tr = new TerrainRenderer(m.t, m.map, texFromImage(assets.sprite('tex_' + m.map.id)));
    this.tr.update();
    this.cam = { x: m.t.w / 2, y: m.t.h * 0.55, z: 0.6, tx: m.t.w / 2, ty: m.t.h * 0.55, tz: 0.6, shake: 0 };
  }

  setLook(unit: number, trail: string, skin: string, masteryLv: number) {
    this.trailColor[unit] = TRAILS[trail]?.color ?? '#ffffff';
    const s = SKINS[skin];
    if (s) this.skins[unit] = { body: s.body, body2: s.body2, accent: s.accent };
    else if (skin === 'gold' && masteryLv >= 10) this.skins[unit] = { body: MASTERY_SKINS.gold.body, body2: MASTERY_SKINS.gold.body2, accent: MASTERY_SKINS.gold.accent };
    else if (skin === 'neon' && masteryLv >= 7) this.skins[unit] = { body: MASTERY_SKINS.neon.body, body2: MASTERY_SKINS.neon.body2, accent: MASTERY_SKINS.neon.accent, glow: MASTERY_SKINS.neon.accent };
  }

  /** 시뮬 이벤트를 화면 효과와 소리로 바꾼다 */
  handle(evs: Ev[]) {
    const m = this.m;
    for (const e of evs) {
      switch (e.k) {
        case 'boom': {
          const g = m.map.ground;
          this.fx.explosion(e.x, e.y, e.r, e.color, e.fx, [g.dirt, g.top, g.dirt2]);
          if (e.fx === 'blizzard') for (let i = 0; i < 40; i++) this.fx.add({ kind: 'ice', x: e.x + (Math.random() - 0.5) * e.r * 2, y: e.y - Math.random() * e.r, vx: (Math.random() - 0.5) * 200, vy: Math.random() * 100, g: 300, max: 1.5, r: 4 + Math.random() * 4, color: '#fff', vr: 5 });
          if (e.fx === 'smoke') for (let i = 0; i < 14; i++) this.fx.add({ kind: 'smoke', x: e.x + (Math.random() - 0.5) * 80, y: e.y - Math.random() * 40, vx: (Math.random() - 0.5) * 80, vy: -40, r: 30 + Math.random() * 20, max: 1.6, color: '#d8dbff' });
          if (!this.turnImpact && m.cur && e.fx !== 'pop' && e.fx !== 'kill') { this.lastImpact[m.cur.id] = [e.x, e.y]; this.turnImpact = true; }
          if (e.big || e.r > 60) this.impactZoomT = 0.5;
          this.focusAt(e.x, e.y, e.big ? 0.95 : 1.05, 0.7);
          break;
        }
        case 'debris': {
          const g = m.map.ground;
          this.fx.debris(e.x, e.y, e.n, e.color === 0 ? [g.rock, g.deep, g.dirt2] : [g.dirt, g.dirt2, g.top, g.rock], e.vx);
          break;
        }
        case 'hit': this.fx.number(e.x, e.y, e.dmg, { crit: e.crit, heal: e.heal, shield: e.shield }); break;
        case 'shake': if (this.shakeOn) this.cam.shake = Math.min(28, Math.max(this.cam.shake, e.a)); break;
        case 'stop': this.stopT = Math.max(this.stopT, e.ms / 1000); break;
        case 'slow': this.slowT = Math.max(this.slowT, e.t); break;
        case 'sfx': audio.sfx(e.id, e.v ?? 1); break;
        case 'splash': this.fx.splash(e.x, e.y, m.map.hazardColor); audio.sfx('land', 0.6); break;
        case 'kill': {
          const u = m.units[e.unit];
          this.deadT[e.unit] = 0;
          this.fx.stars(u.x, m.unitCy(u), 14);
          this.fx.debris(u.x, m.unitCy(u), 16, [u.colors.body, u.colors.body2, u.colors.track, '#c9c4d6'], 0);
          break;
        }
        case 'banner': this.banner(e.id, e.text); break;
        case 'turn': {
          this.turnImpact = false;
          const u = m.units[e.unit];
          audio.sfx('turn');
          this.focusAt(u.x, m.unitCy(u), 0.9, 0);
          break;
        }
        case 'fire': {
          const u = m.units[e.unit];
          const [bx, by] = m.launchVec(u);
          this.fx.add({ kind: 'flash', x: bx, y: by, r: 30, max: 0.1, color: '#fff6c0' });
          this.fx.add({ kind: 'burst', x: bx, y: by, r: 26 * u.scale, max: 0.12, color: '#fff2a0', color2: '#ff9a2e' });
          this.fx.add({ kind: 'glow', x: bx, y: by, r: 90, max: 0.2, color: '#ffcf6a' });
          for (let i = 0; i < 6; i++) this.fx.add({ kind: 'smoke', x: bx, y: by, vx: (Math.random() - 0.5) * 60 + Math.cos(u.angle * Math.PI / 180) * u.facing * 80, vy: -30 - Math.random() * 40, r: 10 + Math.random() * 8, max: 0.8, color: '#d8d0c8' });
          break;
        }
        case 'beam': this.fx.add({ kind: 'beam', x: e.x, y: m.t.h, r: e.w, max: 0.9, color: e.color }); break;
        case 'freeze': for (let i = 0; i < 8; i++) this.fx.add({ kind: 'ice', x: e.x, y: e.y - 20, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 260, g: 700, max: 0.9, r: 4 + Math.random() * 4, color: '#e6fbff', vr: 6 }); break;
        case 'tele': this.fx.add({ kind: 'swirl', x: e.x, y: e.y, r: 40, max: 0.6, color: '#bfa8ff', vr: 8 }); break;
        case 'collapse': this.fx.debris((e.x0 + e.x1) / 2, e.y, 40, ['#c98a4a', '#8e5a2e', '#cfefff'], 0); this.cam.shake = Math.max(this.cam.shake, 12); break;
        case 'crate': this.fx.stars(e.x, m.units[e.unit].y - 30, 8, '#7dff7a'); this.banner('crate', e.kind); break;
        case 'say': break;
      }
    }
  }

  banner(id: string, text?: string) {
    const map: Record<string, [string, string, boolean]> = {
      high: ['HIGH ANGLE!', '#ff8a2e', false], bungee: ['BUNGEE KILL!', '#ff4d6d', true], direct: ['DIRECT HIT!', '#ffcf3a', false],
      trick: ['TRICK SHOT!', '#c44bd8', false], double: ['DOUBLE KILL!', '#ff4d6d', true], triple: ['TRIPLE KILL!', '#ff2d5d', true],
      sudden: ['SUDDEN DEATH', '#ff3a3a', true], rage: ['RAGE MODE!', '#ff3a3a', true], ult: ['ULTIMATE!', '#45d6ea', true],
      crit: ['CRITICAL!', '#ff4d6d', false], win: ['VICTORY!', '#ffcf3a', true], lose: ['DEFEAT', '#7a6a8a', true],
      extra: ['EXTRA TURN!', '#7bd84a', false], supply: ['SUPPLY DROP', '#7bd84a', false], weather: ['WEATHER', '#4aa3ff', false], crate: ['GOT IT!', '#7bd84a', false],
    };
    const d = map[id] ?? ['!', '#fff', false];
    let sub: string | undefined;
    if (id === 'ult' && text) sub = text;
    if (id === 'rage' && text) sub = text;
    if (id === 'weather' && text) { d[0] = text === 'tornado' ? 'TORNADO!' : text === 'magnet' ? 'MAGNETIC STORM' : 'METEOR SHOWER!'; sub = text === 'tornado' ? tr('바람이 거세진다', 'Wind goes wild') : text === 'magnet' ? tr('포탄이 가까운 탱크로 휜다', 'Shells curve to the nearest tank') : tr('하늘에서 유성이 떨어진다', 'Meteors fall from the sky'); }
    if (id === 'supply') sub = tr('상자에 닿거나 맞히면 획득', 'Touch it or shoot it to claim');
    if (id === 'crate') sub = text === 'heal' ? tr('수리 +25%', 'Repair +25%') : text === 'ss' ? tr('궁극기 +50', 'Ultimate +50') : tr('아이템', 'Item');
    if (id === 'sudden') sub = tr('위험 구역이 차오른다!', 'The hazard is rising!');
    // 같은 종류가 이미 떠 있으면 다시 띄우지 않음
    if (this.banners.some((b) => b.text === d[0] && b.t < 0.5)) return;
    if (id === 'crit' && this.banners.length) return;
    this.banners.push({ text: d[0], sub, color: d[1], t: 0, max: id === 'win' || id === 'lose' ? 2.2 : d[2] ? 1.6 : 1.15, big: d[2] });
    if (this.banners.length > 3) this.banners.shift();
    audio.sfx(id === 'ult' ? 'ult' : 'banner');
  }

  focusAt(x: number, y: number, z: number, hold: number) {
    this.cam.tx = x; this.cam.ty = y; this.cam.tz = z;
    this.freeCam = hold;
  }

  /** 프레임마다(실시간) */
  update(dt: number, VW: number, VH: number) {
    this.time += dt;
    this.fx.update(dt);
    for (const b of this.banners) b.t += dt;
    this.banners = this.banners.filter((b) => b.t < b.max);
    for (const k in this.hitT) { this.hitT[k] -= dt; }
    for (const k in this.deadT) this.deadT[k] += dt;
    this.tr.update();
    const m = this.m;
    // 달리는 탱크: 차체 흔들림 세기와 배기 연기, 흙먼지
    this.puffT -= dt;
    const puff = this.puffT <= 0;
    if (puff) this.puffT = 0.07;
    for (const u of m.units) {
      const px = this.prevX[u.id] ?? u.x;
      const moving = u.alive && u.onGround && Math.abs(u.x - px) > 0.02 && m.phase === 'aim';
      this.prevX[u.id] = u.x;
      const d = this.driveT[u.id] ?? 0;
      this.driveT[u.id] = Math.max(0, Math.min(1, d + (moving ? dt * 9 : -dt * 5)));
      if (moving && puff) {
        const back = -u.facing;
        this.fx.add({ kind: 'smoke', x: u.x + back * 24 * u.scale, y: u.y - 16 * u.scale, vx: back * (40 + Math.random() * 30), vy: -30 - Math.random() * 20, r: 5 + Math.random() * 3, max: 0.55, color: '#d8d0c8' });
        this.fx.add({ kind: 'ember', x: u.x + back * (10 + Math.random() * 14) * u.scale, y: u.y - 2, vx: back * (30 + Math.random() * 50), vy: -50 - Math.random() * 50, g: 380, r: 3 + Math.random() * 2, max: 0.4, color: m.map.ground.dirt });
      }
    }
    // 카메라 대상
    if (this.freeCam > 0) this.freeCam -= dt;
    else if (m.phase === 'flight' && m.projs.length) {
      const p = m.projs[0];
      this.cam.tx = p.x + p.vx * 0.25; this.cam.ty = p.y + p.vy * 0.12; this.cam.tz = 0.82;
    } else if ((m.phase === 'aim' || m.phase === 'charge') && m.cur) {
      // 쏘는 탱크와 가장 가까운 적을 함께 보이게
      const u = m.cur, e = m.nearestEnemy(u, u.x);
      if (e) {
        const minX = Math.min(u.x, e.x) - 160, maxX = Math.max(u.x, e.x) + 160;
        const minY = Math.min(m.unitCy(u), m.unitCy(e)) - 260, maxY = Math.max(u.y, e.y) + 80;
        this.cam.tx = (minX + maxX) / 2; this.cam.ty = (minY + maxY) / 2;
        this.cam.tz = Math.min(1.05, Math.max(0.42, Math.min(VW / (maxX - minX), (VH - 170) / (maxY - minY))));
      } else { this.cam.tx = u.x; this.cam.ty = m.unitCy(u); this.cam.tz = 0.9; }
    } else if (m.phase === 'event' && m.crates.length) {
      const c = m.crates[m.crates.length - 1]; this.cam.tx = c.x; this.cam.ty = Math.max(200, c.y); this.cam.tz = 0.75;
    } else if (m.phase === 'intro' || m.phase === 'over') {
      this.cam.tx = m.t.w / 2; this.cam.ty = m.t.h * 0.55; this.cam.tz = Math.max(0.4, VW / m.t.w);
    } else if (m.phase === 'settle') {
      const f = m.units.find((u) => u.alive && !u.onGround);
      if (f) { this.cam.tx = f.x; this.cam.ty = f.y; }
    }
    if (this.impactZoomT > 0) { this.impactZoomT -= dt; }
    const k = 1 - Math.pow(0.0025, dt);
    const tz = this.cam.tz * (this.impactZoomT > 0 ? 1.08 : 1);
    this.cam.x += (this.cam.tx - this.cam.x) * k;
    this.cam.y += (this.cam.ty - this.cam.y) * k;
    this.cam.z += (tz - this.cam.z) * k * 0.8;
    // 월드 경계
    const hw = VW / 2 / this.cam.z, hh = VH / 2 / this.cam.z;
    this.cam.x = Math.max(hw - 200, Math.min(m.t.w - hw + 200, this.cam.x));
    this.cam.y = Math.max(hh - 400, Math.min(m.t.h - hh + 60, this.cam.y));
    this.cam.shake *= Math.pow(0.002, dt);
  }

  toScreen(x: number, y: number, VW: number, VH: number): [number, number] {
    return [(x - this.cam.x) * this.cam.z + VW / 2, (y - this.cam.y) * this.cam.z + VH / 2];
  }
  toWorld(sx: number, sy: number, VW: number, VH: number): [number, number] {
    return [(sx - VW / 2) / this.cam.z + this.cam.x, (sy - VH / 2) / this.cam.z + this.cam.y];
  }

  draw(ctx: CanvasRenderingContext2D, VW: number, VH: number, aim: { guide: number; showMemory: boolean } | null) {
    const m = this.m, cam = this.cam, map = m.map;
    this.drawBackground(ctx, VW, VH);
    ctx.save();
    const sx = (Math.random() - 0.5) * cam.shake, sy = (Math.random() - 0.5) * cam.shake;
    ctx.translate(VW / 2 + sx, VH / 2 + sy);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.x, -cam.y);
    // 기믹 표시(상승 기류, EMP 띠, 포자)
    this.drawGimmicks(ctx);
    // 화염 장판 뒤 연기
    this.fx.draw(ctx, 'back');
    // 지형
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.tr.canvas, 0, 0);
    // 언덕 깃발
    if (m.cfg.obj.type === 'hill' && m.gen.hill) this.drawHill(ctx);
    // 장판
    for (const z of m.zones) this.drawZone(ctx, z.x, z.y, z.w, z.kind);
    // 보급 상자
    for (const c of m.crates) this.drawCrate(ctx, c.x, c.y, c.landed, c.kind);
    // 탱크
    for (const u of m.units) this.drawUnit(ctx, u);
    // 조준 미리보기
    if (aim && m.cur && (m.phase === 'aim' || m.phase === 'charge')) this.drawAim(ctx, m.cur, aim);
    // 포탄
    for (const p of m.projs) {
      const col = this.trailColor[p.owner] ?? '#ffffff';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (p.trail.length > 4) {
        for (let i = 2; i < p.trail.length; i += 2) {
          const a = i / p.trail.length;
          ctx.strokeStyle = p.shot.fx === 'laser' || p.shot.fx === 'rail' ? p.shot.color : col;
          ctx.globalAlpha = a * 0.8;
          ctx.lineWidth = (p.shot.fx === 'laser' ? 7 : 5) * a + 1;
          ctx.beginPath(); ctx.moveTo(p.trail[i - 2], p.trail[i - 1]); ctx.lineTo(p.trail[i], p.trail[i + 1]); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      this.drawShell(ctx, p.x, p.y, p.vx, p.vy, p.shot.fx, p.shot.color, (p.shot.size ?? 1) * (p.child ? 0.75 : 1), p.stuck);
      if (Math.random() < 0.5 && p.shot.fx !== 'laser') this.fx.add({ kind: 'smoke', x: p.x, y: p.y, vx: 0, vy: -10, r: 5, max: 0.5, color: p.shot.fx === 'fire' ? '#ffb347' : '#f2eee8' });
    }
    this.fx.draw(ctx, 'front');
    // 위험 구역(용암, 물, 산성, 구름 바다)
    this.drawHazard(ctx, VW, VH);
    ctx.restore();
    // 날씨 겹침
    if (m.weather === 'tornado' && m.weatherT > 0) { ctx.fillStyle = 'rgba(200,220,255,0.08)'; ctx.fillRect(0, 0, VW, VH); }
    if (m.sudden) { const a = 0.12 + Math.sin(this.time * 4) * 0.05; const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.4, VW / 2, VH / 2, VW * 0.7); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(255,40,40,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
    void map;
  }

  private drawBackground(ctx: CanvasRenderingContext2D, VW: number, VH: number) {
    const m = this.m, map = m.map, cam = this.cam;
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, map.sky[0]); g.addColorStop(0.6, map.sky[1]); g.addColorStop(1, map.sky[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    const raw = assets.bg(map.bg);
    // 원경은 살짝 흐리고 하늘빛 안개를 입혀 뒤로 물러나 보이게(지형, 탱크와 헷갈리지 않게). 한 번만 만들어 둔다
    if (raw && !this.softBg) {
      const c = document.createElement('canvas'); c.width = Math.round(raw.naturalWidth * 0.42); c.height = Math.round(raw.naturalHeight * 0.42);
      const g2 = c.getContext('2d')!; g2.imageSmoothingQuality = 'high';
      g2.drawImage(raw, 0, 0, c.width, c.height);
      g2.globalAlpha = 0.24; g2.fillStyle = map.sky[1]; g2.fillRect(0, 0, c.width, c.height);
      this.softBg = c;
    }
    const img = raw && this.softBg ? { el: this.softBg, naturalWidth: this.softBg.width, naturalHeight: this.softBg.height } : null;
    if (img) {
      // 원경: 화면 높이를 덮고, 카메라를 아주 조금 따라감(패럴랙스 1층)
      const crop = map.bgCrop ?? 1, sh = img.naturalHeight * crop;
      const h = VH * 1.12, w = (img.naturalWidth / sh) * h;
      const px = -((cam.x / m.t.w) - 0.5) * (w * 0.25) - (w - VW) / 2;
      const py = -((cam.y / m.t.h) - 0.5) * VH * 0.06 - VH * 0.06;
      // 화면이 더 넓으면 좌우를 뒤집어 이어 붙임(글자 없는 그림만)
      ctx.drawImage(img.el, 0, 0, img.naturalWidth, sh, px, py, w, h);
      if (px > 0) { ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1); ctx.drawImage(img.el, 0, 0, img.naturalWidth, sh, 0, py, w, h); ctx.restore(); }
      if (px + w < VW) { ctx.save(); ctx.translate(px + w * 2, 0); ctx.scale(-1, 1); ctx.drawImage(img.el, 0, 0, img.naturalWidth, sh, 0, py, w, h); ctx.restore(); }
      // 원경을 살짝 눌러 지형과 탱크가 앞으로 나오게
      ctx.fillStyle = 'rgba(26,20,35,0.10)'; ctx.fillRect(0, 0, VW, VH);
    } else {
      this.fallbackHills(ctx, VW, VH, 0.12, map.far, 0.55, 90);
    }
    // 패럴랙스 2층: 그림이 없을 때만 중경 실루엣
    if (!img) this.fallbackHills(ctx, VW, VH, 0.3, map.mid, 0.68, 70, 1);
    // 아래쪽 대기 원근(지형과 배경 분리)
    const hz = ctx.createLinearGradient(0, VH * 0.45, 0, VH);
    hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(1, shade(map.sky[2], 0).replace('rgb', 'rgba').replace(')', img ? ',0.18)' : ',0.35)'));
    ctx.fillStyle = hz; ctx.fillRect(0, VH * 0.45, VW, VH * 0.55);
  }

  private fallbackHills(ctx: CanvasRenderingContext2D, VW: number, VH: number, par: number, color: string, baseK: number, amp: number, alpha = 1) {
    const cam = this.cam, m = this.m;
    const off = cam.x * par;
    const baseY = VH * baseK - (cam.y - m.t.h * 0.55) * par * cam.z * 0.6;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.moveTo(0, VH);
    const seed = m.map.id.length * 13;
    for (let x = 0; x <= VW + 20; x += 20) {
      const wx = x + off;
      const y = baseY - (Math.sin(wx * 0.004 + seed) * 0.6 + Math.sin(wx * 0.011 + seed * 2) * 0.3 + Math.sin(wx * 0.027) * 0.1) * amp - amp * 0.4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VW, VH); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(26,20,35,0.6)'; ctx.stroke();
    ctx.restore();
  }

  private drawGimmicks(ctx: CanvasRenderingContext2D) {
    const m = this.m, t = this.time;
    if (m.map.updraft) for (const z of m.gen.updrafts) {
      const g = ctx.createLinearGradient(0, m.hazardY, 0, 150);
      g.addColorStop(0, 'rgba(255,120,40,0.28)'); g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g; ctx.fillRect(z.x, 150, z.w, m.hazardY - 150);
      ctx.strokeStyle = 'rgba(255,220,160,0.5)'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) { const x = z.x + ((i * 37 + t * 20) % z.w), y = m.hazardY - ((t * 240 + i * 130) % (m.hazardY - 200)); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 20, x, y - 40); ctx.stroke(); }
    }
    if (m.map.emp) for (const b of m.gen.emp) {
      ctx.fillStyle = `rgba(69,224,255,${0.1 + Math.sin(t * 5) * 0.05})`; ctx.fillRect(0, b.y, m.t.w, b.h);
      ctx.strokeStyle = 'rgba(69,224,255,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -t * 60;
      ctx.beginPath(); ctx.moveTo(0, b.y); ctx.lineTo(m.t.w, b.y); ctx.moveTo(0, b.y + b.h); ctx.lineTo(m.t.w, b.y + b.h); ctx.stroke(); ctx.setLineDash([]);
    }
    if (m.map.spores) for (const s of m.gen.spores) {
      for (let i = 0; i < 6; i++) {
        const a = t * 0.3 + i, r = s.r * (0.5 + 0.12 * Math.sin(t + i));
        const x = s.x + Math.cos(a) * s.r * 0.4, y = s.y + Math.sin(a * 1.3) * s.r * 0.25;
        ctx.globalAlpha = 0.28; ctx.fillStyle = '#b6ff4a'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#4a7a1a'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawHill(ctx: CanvasRenderingContext2D) {
    const m = this.m, h = m.gen.hill!;
    const cx = h.x + h.w / 2, y = m.t.surface(Math.floor(cx));
    ctx.fillStyle = 'rgba(255,207,58,0.18)'; ctx.fillRect(h.x, y - 140, h.w, 160);
    ctx.strokeStyle = 'rgba(255,207,58,0.8)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeRect(h.x, y - 140, h.w, 160); ctx.setLineDash([]);
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y - 90); ctx.stroke();
    celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(cx, y - 90); ctx.quadraticCurveTo(cx + 24, y - 84 + Math.sin(this.time * 5) * 4, cx + 44, y - 80); ctx.lineTo(cx, y - 66); ctx.closePath(); }, '#ffcf3a', { lw: 3 });
    outlineText(ctx, `${m.hillProgress}/${(m.cfg.obj as { turns: number }).turns}`, cx, y - 110, 26, '#ffcf3a');
  }

  private drawZone(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, kind: string) {
    const t = this.time;
    if (kind === 'fire') {
      for (let i = 0; i < w; i += 14) {
        const fx = x + i + 7, h = 22 + Math.sin(t * 9 + i) * 8;
        ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(fx - 9, y + 2); ctx.quadraticCurveTo(fx - 8, y - h * 0.6, fx, y - h - 3); ctx.quadraticCurveTo(fx + 8, y - h * 0.6, fx + 9, y + 2); ctx.fill();
        ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.moveTo(fx - 7, y); ctx.quadraticCurveTo(fx - 6, y - h * 0.6, fx, y - h); ctx.quadraticCurveTo(fx + 6, y - h * 0.6, fx + 7, y); ctx.fill();
        ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.moveTo(fx - 4, y); ctx.quadraticCurveTo(fx - 3, y - h * 0.4, fx, y - h * 0.6); ctx.quadraticCurveTo(fx + 3, y - h * 0.4, fx + 4, y); ctx.fill();
      }
      if (Math.random() < 0.3) this.fx.add({ kind: 'ember', x: x + Math.random() * w, y: y - 10, vx: 0, vy: -60, r: 3, max: 1, color: '#ffb347' });
    }
  }

  private drawCrate(ctx: CanvasRenderingContext2D, x: number, y: number, landed: boolean, kind: string) {
    ctx.save(); ctx.translate(x, y);
    if (!landed) {
      const sw = Math.sin(this.time * 3) * 0.12; ctx.rotate(sw);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(-30, -74); ctx.moveTo(14, -26); ctx.lineTo(30, -74); ctx.stroke();
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-38, -72); ctx.quadraticCurveTo(0, -122, 38, -72); ctx.quadraticCurveTo(0, -84, -38, -72); ctx.closePath(); }, '#ff5f7e', { lw: 3 });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-8, -98); ctx.quadraticCurveTo(0, -103, 8, -98); ctx.lineTo(4, -80); ctx.lineTo(-4, -80); ctx.fill();
    }
    const col = kind === 'heal' ? '#7bd84a' : kind === 'ss' ? '#45d6ea' : '#ffcf3a';
    celFill(ctx, () => rr(ctx, -16, -30, 32, 30, 4), col, { dark: shade(col, -0.3), y0: -30, y1: 0, light: '#fff' });
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    if (kind === 'heal') { ctx.fillRect(-3, -24, 6, 18); ctx.fillRect(-9, -18, 18, 6); }
    else if (kind === 'ss') { ctx.beginPath(); ctx.moveTo(2, -26); ctx.lineTo(-7, -13); ctx.lineTo(0, -13); ctx.lineTo(-3, -4); ctx.lineTo(8, -17); ctx.lineTo(1, -17); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else outlineText(ctx, '?', 0, -15, 22, '#fff', { lw: 4 });
    ctx.restore();
  }

  private look(u: Unit): TankLook {
    const sk = this.skins[u.id];
    return {
      shape: u.shape, colors: sk ? { ...u.colors, ...sk } : u.colors, facing: u.facing, angle: u.angle, tilt: u.tilt, recoil: u.recoil, crouch: u.crouch,
      drive: this.driveT[u.id] ?? 0, jolt: u.face === 'hurt' ? Math.max(0, (u.faceT - 0.85) / 0.35) : 0,
      scale: u.scale, face: u.face, skin: sk?.body, frozen: u.frozen > 0, burn: u.burn > 0, shield: u.shield, stealth: u.stealth > 0, elite: u.elite, phase: u.phase, time: this.time + u.id,
    };
  }

  private drawUnit(ctx: CanvasRenderingContext2D, u: Unit) {
    const m = this.m;
    if (!u.alive) {
      const dt = this.deadT[u.id];
      if (dt === undefined || dt > 2.5 || u.y > m.hazardY) return;
      // 잔해(연기 나는 차체)
      // 잔해: 그을린 차체가 주저앉아 기울어진 모습(한 번 그려 두고 씀)
      let wk = this.wrecks[u.id];
      if (!wk) {
        const s = Math.min(3, u.scale);
        wk = document.createElement('canvas'); wk.width = Math.ceil(170 * s); wk.height = Math.ceil(130 * s);
        const g = wk.getContext('2d')!;
        g.translate(wk.width / 2, wk.height - 8);
        drawTank(g, { ...this.look(u), scale: s, tilt: 0, angle: -8, recoil: 0, crouch: 0, drive: 0, jolt: 0, face: 'sad', shield: 0, frozen: false, burn: false, stealth: false, time: 0 });
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(22,18,30,0.72)'; g.fillRect(0, 0, wk.width, wk.height);
        this.wrecks[u.id] = wk;
      }
      const vs0 = this.unitVis(), s0 = Math.min(3, u.scale), kk = u.scale / s0;
      ctx.save(); ctx.translate(u.x, u.y); ctx.globalAlpha = Math.max(0, Math.min(1, (2.5 - dt) / 0.6));
      ctx.rotate(u.tilt + 0.16 * (u.id % 2 ? 1 : -1)); ctx.scale(vs0 * kk, vs0 * kk * (0.86 - Math.min(0.1, dt * 0.2)));
      ctx.drawImage(wk, -wk.width / 2, -wk.height + 8);
      ctx.restore();
      if (Math.random() < 0.3) this.fx.add({ kind: 'smoke', x: u.x, y: u.y - 14, vx: 0, vy: -40, r: 10, max: 1.2, color: '#5a5060' });
      return;
    }
    const isCur = m.cur === u && m.phase !== 'over';
    ctx.save();
    ctx.translate(u.x, u.y);
    // 멀리 볼 때 탱크가 너무 작아지지 않게 그림만 키움(최대 1.4배)
    const vs = this.unitVis();
    ctx.scale(vs, vs);
    // 그림자
    ctx.fillStyle = 'rgba(26,20,35,0.25)'; ctx.beginPath(); ctx.ellipse(0, 2, 30 * u.scale, 6, 0, 0, Math.PI * 2); ctx.fill();
    if (isCur) {
      // 차례 표시: 발밑 고리와 머리 위 화살표
      ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 2, 36 * u.scale, 8, 0, 0, Math.PI * 2); ctx.stroke();
      const by = -70 * u.scale - 12 + Math.sin(this.time * 6) * 5;
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-10, by - 12); ctx.lineTo(10, by - 12); ctx.lineTo(0, by); ctx.closePath(); }, u.team === 0 ? '#ffe14d' : '#ff5f7e', { lw: 3 });
    }
    drawTank(ctx, this.look(u));
    if (u.frozen > 0) { ctx.globalAlpha = 0.55; ctx.fillStyle = '#c9f3ff'; rr(ctx, -32 * u.scale, -50 * u.scale, 64 * u.scale, 52 * u.scale, 10); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke(); }
    if (u.shield > 0) { ctx.globalAlpha = 0.35 + Math.sin(this.time * 4) * 0.08; ctx.strokeStyle = '#8fd8ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -22 * u.scale, 40 * u.scale, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = 'rgba(143,216,255,0.12)'; ctx.fill(); ctx.globalAlpha = 1; }
    if (u.burn > 0 && Math.random() < 0.3) this.fx.add({ kind: 'ember', x: u.x + (Math.random() - 0.5) * 30, y: u.y - 20, vx: 0, vy: -50, r: 3, max: 0.8, color: '#ff8a2e' });
    if (u.poison > 0 && Math.random() < 0.2) this.fx.add({ kind: 'ember', x: u.x + (Math.random() - 0.5) * 30, y: u.y - 20, vx: 0, vy: -40, r: 4, max: 0.8, color: '#b6ff4a' });
    ctx.restore();
    // 체력바(외곽선 있는 캡슐)
    if (!u.boss) {
      const w = 64 * Math.max(1, u.scale * 0.9), y = u.y - 66 * u.scale * vs - 4;
      const hpk = Math.max(0, u.hp / u.maxHp);
      // 이름과 체력바 뒤 어두운 받침(밝은 하늘에서도 읽히게)
      if (!u.cache) { ctx.fillStyle = 'rgba(15,12,24,0.6)'; rr(ctx, u.x - w / 2 - 8, y - 26, w + 16, 40, 10); ctx.fill(); }
      ctx.fillStyle = INK; rr(ctx, u.x - w / 2 - 3, y - 3, w + 6, 14, 7); ctx.fill();
      const col = u.team === 0 ? (hpk > 0.35 ? '#5fe05a' : '#ffcf3a') : u.team === 1 ? '#ff5f5f' : ['#5fe05a', '#ff5f5f', '#ffa53a', '#c46bff'][u.team % 4];
      ctx.fillStyle = '#4a3f55'; rr(ctx, u.x - w / 2, y, w, 8, 4); ctx.fill();
      ctx.fillStyle = col; rr(ctx, u.x - w / 2, y, Math.max(4, w * hpk), 8, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(u.x - w / 2 + 3, y + 1, Math.max(0, w * hpk - 6), 2);
      if (u.shield > 0) { ctx.fillStyle = '#8fd8ff'; rr(ctx, u.x - w / 2, y - 5, Math.min(w, (u.shield / u.maxHp) * w * 2), 4, 2); ctx.fill(); }
      if (!u.cache) outlineText(ctx, u.ai < 0 && u.player ? `P${u.player}` : unitLabel(u), u.x, y - 13, 15, u.team === 0 ? '#e8ffe0' : '#ffe0e0', { lw: 4 });
    }
  }

  unitVis() { return Math.max(1, Math.min(1.6, 0.95 / this.cam.z)); }

  private drawShell(ctx: CanvasRenderingContext2D, x: number, y: number, vx: number, vy: number, fx: string, color: string, size: number, stuck: boolean) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(vy, vx)); ctx.scale(size, size);
    switch (fx) {
      case 'missile':
        celFill(ctx, () => rr(ctx, -10, -4, 18, 8, 4), '#e8eef8', { lw: 2.5 });
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(14, 0); ctx.lineTo(8, 4); ctx.closePath(); }, color, { lw: 2 });
        ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(-18 - Math.random() * 6, 0); ctx.lineTo(-10, 3); ctx.fill();
        break;
      case 'laser': case 'rail':
        ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.fillStyle = '#fff'; rr(ctx, -16, -3, 30, 6, 3); ctx.fill(); ctx.fillStyle = color; rr(ctx, -20, -5, 10, 10, 5); ctx.fill();
        break;
      case 'drill':
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(10, 0); ctx.lineTo(-8, 6); ctx.closePath(); }, '#d8dde8', { lw: 2.5 });
        ctx.fillStyle = color; ctx.fillRect(-12, -5, 5, 10);
        break;
      case 'ice':
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, -7); ctx.lineTo(9, 0); ctx.lineTo(0, 7); ctx.closePath(); }, '#e6fbff', { lw: 2.5 });
        break;
      case 'fire': case 'meteor':
        ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(-6, 0, 9, 0, Math.PI * 2); ctx.fill();
        celFill(ctx, () => { ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); }, color, { lw: 2.5 });
        ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.arc(-2, -2, 2.5, 0, Math.PI * 2); ctx.fill();
        break;
      case 'bomb': {
        celFill(ctx, () => { ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); }, color, { lw: 2.5, dark: shade(color, -0.3), y0: -8, y1: 8 });
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-3, -3, 2.5, 0, Math.PI * 2); ctx.fill();
        if (stuck) { ctx.fillStyle = Math.floor(this.time * 8) % 2 ? '#ff3a3a' : '#fff'; ctx.beginPath(); ctx.arc(0, -10, 3, 0, Math.PI * 2); ctx.fill(); }
        break;
      }
      default:
        celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2); }, color, { lw: 2.5, dark: shade(color, -0.3), y0: -6, y1: 6 });
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-1, -2.5, 4, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  private drawAim(ctx: CanvasRenderingContext2D, u: Unit, aim: { guide: number; showMemory: boolean }) {
    const m = this.m;
    const shot = u.shots[m.selShot] ?? u.shots[0];
    if (!shot) return;
    // 이전 샷 메모리: 지난 착탄 지점에 작은 깃발
    const li = this.lastImpact[u.id];
    if (aim.showMemory && li) {
      ctx.save(); ctx.translate(li[0], li[1]);
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(20, -28); ctx.lineTo(0, -22); ctx.closePath(); }, '#9fe3ff', { lw: 2.5 });
      outlineText(ctx, tr('지난 착탄', 'LAST'), 0, -46, 13, '#9fe3ff', { lw: 3.5 });
      ctx.restore();
    }
    const r = m.predict(u, u.angle, u.power, shot, 8, true);
    const pts = r.pts;
    // 기본은 앞부분만(실력 요소), 조준경/튜토리얼/루키는 더 길게
    const total = pts.length / 2;
    const n = Math.max(6, Math.floor(total * aim.guide));
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < Math.min(n, total); i += 3) {
      // 멀어질수록 작고 흐리게
      const a = 1 - i / n, rr0 = 2.2 + a * 3.4;
      ctx.globalAlpha = 0.2 + a * 0.8;
      ctx.beginPath(); ctx.arc(pts[i * 2], pts[i * 2 + 1], rr0 + 1.6, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.arc(pts[i * 2], pts[i * 2 + 1], rr0, 0, Math.PI * 2); ctx.fillStyle = i % 6 === 0 ? '#ffe14d' : '#fff'; ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (aim.guide >= 0.99 && r.hit) {
      const [hx, hy] = r.hit;
      ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hx, hy, shot.radius * (1 + u.mods.radius), 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx - 10, hy); ctx.lineTo(hx + 10, hy); ctx.moveTo(hx, hy - 10); ctx.lineTo(hx, hy + 10); ctx.stroke();
    }
  }

  private drawHazard(ctx: CanvasRenderingContext2D, VW: number, VH: number) {
    const m = this.m, t = this.time, cam = this.cam;
    const left = cam.x - VW / 2 / cam.z - 50, right = cam.x + VW / 2 / cam.z + 50;
    const bottom = cam.y + VH / 2 / cam.z + 50;
    const y0 = m.hazardY;
    if (m.map.hazard === 'void') {
      // 구름 바다(허공)
      const cy = Math.min(y0, m.t.h) + 10;
      if (cy > bottom + 200) return;
      // 뭉게구름 두 겹: 먼저 굵은 외곽선, 그 위를 채워 안쪽 선을 덮는다
      for (let layer = 0; layer < 2; layer++) {
        const step = layer ? 64 : 80, base = cy + layer * 34;
        const puffs: [number, number, number][] = [];
        const x0 = Math.floor(left / step) * step;
        for (let x = x0; x <= right + step; x += step) {
          const k = Math.sin(x * 0.013 + layer * 2) * 0.5 + Math.sin(x * 0.0051) * 0.5;
          puffs.push([x + Math.sin(x * 0.07) * 12, base + Math.sin(x * 0.02 + t * (layer ? 0.7 : 0.45)) * 6 - k * 14, (layer ? 46 : 58) + k * 14]);
        }
        const col = layer ? m.map.hazardColor[0] : m.map.hazardColor[1];
        ctx.fillStyle = INK;
        for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillRect(left, base, right - left, bottom + 400 - base);
        ctx.fillStyle = shade(col, -0.12);
        for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillRect(left, base + 3, right - left, bottom + 400 - base);
        // 윗부분 밝은 면(왼쪽 위 빛)
        ctx.fillStyle = col;
        for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x - r * 0.12, y - r * 0.14, r * 0.84, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.45, r * 0.32, 0, Math.PI * 2); ctx.fill(); }
      }
      return;
    }
    const [c0, c1] = m.map.hazardColor;
    ctx.beginPath(); ctx.moveTo(left, bottom + 400);
    for (let x = left; x <= right; x += 16) ctx.lineTo(x, y0 + Math.sin(x * 0.03 + t * 2.4) * 5 + Math.sin(x * 0.011 - t) * 4);
    ctx.lineTo(right, bottom + 400); ctx.closePath();
    const g = ctx.createLinearGradient(0, y0, 0, y0 + 160);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // 표면 하이라이트
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = left; x <= right; x += 16) { const y = y0 + 9 + Math.sin(x * 0.03 + t * 2.4) * 5 + Math.sin(x * 0.011 - t) * 4; if ((Math.floor(x / 64) % 2) === 0) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
    if (m.map.hazard === 'lava' && Math.random() < 0.25) this.fx.add({ kind: 'ember', x: left + Math.random() * (right - left), y: y0, vx: 0, vy: -80, r: 4, max: 1.2, color: '#ffcf3a' });
    if (m.map.hazard === 'lava' || m.map.hazard === 'acid') for (let i = 0; i < 6; i++) { const bx = left + ((i * 211 + Math.floor(t * 0.7) * 97) % (right - left)), ph = (t * 1.3 + i * 0.37) % 1; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillStyle = c0; ctx.beginPath(); ctx.arc(bx, y0 + 8 - ph * 6, 4 + ph * 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  }
}

const SPECIAL: Record<string, [string, string]> = { Dummy: ['허수아비', 'Dummy'], Ally: ['아군', 'Ally'], Larva: ['애벌레', 'Larva'] };
/** 머리 위 이름(언어에 맞게 짧게) */
function unitLabel(u: Unit): string {
  const sp = SPECIAL[u.name];
  if (sp) return tr(sp[0], sp[1]);
  if (u.tank) return tr(u.tank.name.ko, u.tank.name.en).split(' ')[0];
  return u.name.split(' ')[0];
}
