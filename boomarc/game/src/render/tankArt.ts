// 카툰 메카 탱크 벡터 렌더러(제미나이 그림이 없을 때도 같은 화풍: 굵은 잉크선, 2단 셀, 좌상단 하이라이트)
import { INK, shade, rr, celFill } from './style';

export interface TankLook {
  shape: string;
  colors: { body: string; body2: string; accent: string; track: string; glow: string };
  facing: number;
  angle: number;     // 포신 각도(도, 0 = 수평)
  tilt: number;      // 차체 기울기(라디안)
  recoil: number;    // 0~1
  crouch: number;    // 0~1 발사 전 웅크림
  scale: number;
  face: string;
  frozen?: boolean;
  burn?: boolean;
  shield?: number;
  stealth?: boolean;
  elite?: boolean;
  phase?: number;
  time: number;
  hit?: number;      // 맞은 직후 흰 번쩍임
  skin?: string;     // 스킨 몸통 색(제미나이 그림에 색을 입힘)
  vector?: boolean;  // 그림 대신 벡터로 그리기
  drive?: number;    // 0~1 달리는 중(차체가 통통 튀고 앞뒤로 끄덕임)
  jolt?: number;     // 0~1 맞은 직후 휘청임
}

// ---- 제미나이 탱크 그림(없으면 아래 벡터 그림을 씀) ----
let spriteSrc: (key: string) => HTMLImageElement | null = () => null;
export function setSpriteSource(fn: (key: string) => HTMLImageElement | null) { spriteSrc = fn; }
interface SpriteSpec { key: string; sx: number; sy: number; len: number; wid: number; h?: number; style: 'std' | 'pod' | 'flame' | 'laser' | 'drill' | 'ice' | 'bounce' | 'sniper' }
// sx, sy = 그림 속 포신 구멍 위치(픽셀)
const SPR: Record<string, SpriteSpec> = {
  vulcan: { key: 'tank_vulcan', sx: 196, sy: 55, len: 30, wid: 9, style: 'std' },
  swarm: { key: 'tank_swarm', sx: 182, sy: 88, len: 22, wid: 9, style: 'pod' },
  catapult: { key: 'tank_inferno', sx: 186, sy: 52, len: 26, wid: 8, style: 'flame' },
  laser: { key: 'tank_arc', sx: 190, sy: 65, len: 32, wid: 8, style: 'laser' },
  drill: { key: 'tank_drill', sx: 178, sy: 52, len: 26, wid: 8, style: 'drill' },
  frost: { key: 'tank_frost', sx: 210, sy: 60, len: 26, wid: 8, style: 'ice' },
  bounce: { key: 'tank_bounce', sx: 210, sy: 50, len: 24, wid: 10, style: 'bounce' },
  sniper: { key: 'tank_shadow', sx: 214, sy: 66, len: 44, wid: 6, style: 'sniper' },
  // 보스(로컬 높이 h, 보스 배율이 곱해짐)
  crab: { key: 'boss_crab', sx: 182, sy: 34, len: 22, wid: 7, h: 40, style: 'std' },
  dragon: { key: 'boss_dragon', sx: 362, sy: 104, len: 22, wid: 7, h: 48, style: 'flame' },
  walrus: { key: 'boss_walrus', sx: 160, sy: 48, len: 22, wid: 7, h: 56, style: 'std' },
  tower: { key: 'boss_tower', sx: 125, sy: 70, len: 22, wid: 7, h: 72, style: 'laser' },
  beetle: { key: 'boss_beetle', sx: 300, sy: 130, len: 22, wid: 7, h: 46, style: 'std' },
  fortress: { key: 'boss_fortress', sx: 280, sy: 168, len: 22, wid: 7, h: 60, style: 'std' },
};
const tintCache = new Map<string, HTMLCanvasElement>();
function tinted(img: HTMLImageElement, color: string): HTMLCanvasElement {
  const k = img.src + color;
  let c = tintCache.get(k);
  if (c) return c;
  c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'color'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0);
  tintCache.set(k, c);
  return c;
}
const SPRITE_H = 54;
function drawSpriteTank(ctx: CanvasRenderingContext2D, L: TankLook, img: HTMLImageElement, sp: SpriteSpec) {
  const c = L.colors, t = L.time;
  const SH = sp.h ?? SPRITE_H;
  const s = SH / img.naturalHeight, w = img.naturalWidth * s;
  const x0 = -w / 2, y0 = -SH + 4;
  // 달릴 때 살짝 흔들림
  const bob = Math.sin(t * 3) * 0.4;
  ctx.drawImage(L.skin ? tinted(img, L.skin) : img, x0, y0 + bob, w, SH);
  barrel(ctx, L, x0 + sp.sx * s - 3, y0 + sp.sy * s + bob, sp.len, sp.wid, (len, wid) => {
    switch (sp.style) {
      case 'pod':
        stdBarrel(ctx, c, len, wid);
        break;
      case 'flame':
        stdBarrel(ctx, c, len, wid);
        ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(len + 3, 0, 3.5 + Math.sin(t * 14) * 1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.arc(len + 3, 0, 1.8, 0, Math.PI * 2); ctx.fill();
        break;
      case 'laser':
        celFill(ctx, () => rr(ctx, 0, -wid / 2, len - 8, wid, 3), '#e8eef8', { dark: '#a9b6c8', y0: -wid / 2, y1: wid / 2 });
        for (let i = 0; i < 3; i++) celFill(ctx, () => rr(ctx, 5 + i * 8, -wid / 2 - 2, 4, wid + 4, 1.5), c.body2, { lw: 2 });
        ctx.save(); ctx.shadowColor = c.glow; ctx.shadowBlur = 12;
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(len - 9, -6); ctx.lineTo(len + 2, 0); ctx.lineTo(len - 9, 6); ctx.closePath(); }, c.glow, { lw: 2.5 });
        ctx.restore();
        break;
      case 'drill':
        stdBarrel(ctx, c, len, wid);
        break;
      case 'ice':
        stdBarrel(ctx, c, len, wid, false);
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(len - 4, -wid / 2 - 3); ctx.lineTo(len + 6, 0); ctx.lineTo(len - 4, wid / 2 + 3); ctx.closePath(); }, '#e6fbff', { lw: 2.5 });
        break;
      case 'bounce':
        stdBarrel(ctx, c, len - 4, wid - 2, false);
        celFill(ctx, () => rr(ctx, len - 8, -wid / 2 - 3, 10, wid + 6, 5), c.accent, { lw: 3 });
        break;
      case 'sniper':
        stdBarrel(ctx, c, len, wid, false);
        celFill(ctx, () => rr(ctx, 8, -wid / 2 - 7, 16, 6, 3), INK, { lw: 2 });
        ctx.fillStyle = '#ff3a4a'; ctx.beginPath(); ctx.arc(24, -wid / 2 - 4, 2, 0, Math.PI * 2); ctx.fill();
        celFill(ctx, () => rr(ctx, len - 5, -wid / 2 - 2, 8, wid + 4, 2), c.accent, { lw: 2 });
        break;
      default:
        stdBarrel(ctx, c, len, wid);
    }
  });
  // 맞은 순간 흰 번쩍임
  if (L.face === 'hurt') {
    ctx.save(); ctx.globalAlpha = 0.18 + Math.sin(t * 30) * 0.08; ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(L.skin ? tinted(img, L.skin) : img, x0, y0 + bob, w, SH); ctx.restore();
  }
  // 보스 광폭화: 붉게 깜빡임
  if ((L.phase ?? 1) >= 2) {
    ctx.save(); ctx.globalAlpha = 0.22 + Math.sin(t * 6) * 0.12;
    ctx.drawImage(tinted(img, '#ff3030'), x0, y0 + bob, w, SH); ctx.restore();
  }
}

const eyeLook = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, face: string, ang: number, t: number) => {
  // 눈 두 개(표정: idle, focus, hurt, crisis, win, sad)
  const gap = r * 1.25;
  const blink = (Math.sin(t * 1.3) > 0.985);
  for (const s of [-1, 1]) {
    const ex = x + s * gap * 0.5 + r * 0.35, ey = y;
    ctx.save();
    if (face === 'win') {
      ctx.lineWidth = r * 0.45; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, ey + r * 0.3, r * 0.6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.restore(); continue;
    }
    if (face === 'hurt') {
      ctx.lineWidth = r * 0.38; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - r * 0.5, ey - r * 0.45 * s); ctx.lineTo(ex + r * 0.35, ey); ctx.lineTo(ex - r * 0.5, ey + r * 0.45 * s);
      ctx.stroke(); ctx.restore(); continue;
    }
    const h = blink ? 0.12 : face === 'focus' ? 0.55 : face === 'sad' ? 0.7 : 1;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.62, r * 0.72 * h, 0, 0, Math.PI * 2); ctx.fill();
    if (!blink) {
      const px = Math.cos(ang) * r * 0.22, py = -Math.sin(ang) * r * 0.22;
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(ex + px + r * 0.05, ey + py * h, r * 0.32, r * 0.38 * h, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex + px - r * 0.06, ey + py * h - r * 0.14 * h, r * 0.11, 0, Math.PI * 2); ctx.fill();
    }
    // 눈썹
    if (face === 'focus' || face === 'crisis' || face === 'sad') {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round';
      ctx.beginPath();
      const tiltB = face === 'focus' ? -0.35 * s : 0.35 * s;
      ctx.moveTo(ex - r * 0.55, ey - r * 0.95 + tiltB * r * 0.5); ctx.lineTo(ex + r * 0.55, ey - r * 0.95 - tiltB * r * 0.5); ctx.stroke();
    }
    ctx.restore();
  }
  if (face === 'crisis') {
    ctx.fillStyle = '#8fdcff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    const sy = y - r * 1.2 + ((t * 30) % 10);
    ctx.beginPath(); ctx.moveTo(x + gap, sy - r * 0.5); ctx.quadraticCurveTo(x + gap + r * 0.4, sy, x + gap, sy + r * 0.3); ctx.quadraticCurveTo(x + gap - r * 0.4, sy, x + gap, sy - r * 0.5); ctx.fill(); ctx.stroke();
  }
};

function tracks(ctx: CanvasRenderingContext2D, c: TankLook['colors'], w: number, t: number, y = -14, h = 15) {
  celFill(ctx, () => rr(ctx, -w / 2, y, w, h, h / 2), c.track, { lw: 3, dark: shade(c.track, -0.35), y0: y, y1: y + h, split: 0.6 });
  const n = Math.max(3, Math.round(w / 15));
  for (let i = 0; i < n; i++) {
    const wx = -w / 2 + h / 2 + (i * (w - h)) / (n - 1);
    ctx.fillStyle = '#c9c4d6'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(wx, y + h / 2, h * 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6e6880'; ctx.beginPath(); ctx.arc(wx, y + h / 2, h * 0.12, 0, Math.PI * 2); ctx.fill();
  }
  // 무한궤도 홈
  ctx.strokeStyle = shade(c.track, -0.5); ctx.lineWidth = 1.5;
  const off = (t * 20) % 6;
  for (let x = -w / 2 + 4 + off; x < w / 2 - 4; x += 6) { ctx.beginPath(); ctx.moveTo(x, y + 1.5); ctx.lineTo(x - 1, y + 3.5); ctx.stroke(); }
}

function hiStroke(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w = 2.5) {
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
}

function barrel(ctx: CanvasRenderingContext2D, L: TankLook, px: number, py: number, len: number, wid: number, draw: (len: number, wid: number) => void) {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-(L.angle * Math.PI) / 180);
  ctx.translate(-L.recoil * 7, 0);
  draw(len, wid);
  ctx.restore();
}

function stdBarrel(ctx: CanvasRenderingContext2D, c: TankLook['colors'], len: number, wid: number, muzzle = true) {
  celFill(ctx, () => rr(ctx, 0, -wid / 2, len, wid, wid * 0.35), c.body2, { lw: 3, dark: shade(c.body2, -0.3), y0: -wid / 2, y1: wid / 2, split: 0.55 });
  hiStroke(ctx, 4, -wid / 2 + 2.5, len - 6, -wid / 2 + 2.5, 2);
  if (muzzle) celFill(ctx, () => rr(ctx, len - 7, -wid / 2 - 3, 10, wid + 6, 3), c.accent, { lw: 3 });
}

/** 탱크 한 대(발 밑 중앙이 원점) */
export function drawTank(ctx: CanvasRenderingContext2D, L: TankLook) {
  const c = L.colors;
  ctx.save();
  ctx.scale(L.scale, L.scale);
  ctx.rotate(L.tilt);
  // 살아 있는 움직임: 달릴 때 통통 튀며 끄덕이고, 서 있을 때는 엔진 떨림으로 숨 쉬듯, 쏘면 차체가 뒤로 밀리며 들리고, 맞으면 휘청인다
  const dr = L.drive ?? 0, jo = L.jolt ?? 0, tt = L.time;
  const idle = Math.sin(tt * 2.6) * 0.014 * (1 - dr);
  const hop = Math.abs(Math.sin(tt * 17)) * 1.7 * dr;
  ctx.translate(Math.sin(tt * 61) * 3 * jo, -hop - Math.abs(Math.sin(tt * 47)) * 2 * jo);
  ctx.rotate(Math.sin(tt * 8.5) * 0.045 * dr + Math.sin(tt * 38) * 0.09 * jo);
  const squash = 1 - L.crouch * 0.12 + L.recoil * 0.05 + idle - jo * 0.06;
  ctx.scale(L.facing * (1 + L.crouch * 0.06 - idle * 0.6), squash);
  if (L.recoil > 0) { ctx.translate(-L.recoil * 4.5, 0); ctx.rotate(-L.recoil * 0.09); }
  if (L.stealth) ctx.globalAlpha = 0.45;
  const t = L.time;
  const ang = (L.angle * Math.PI) / 180;
  const sp = L.vector ? undefined : SPR[L.shape];
  const simg = sp ? spriteSrc(sp.key) : null;
  if (sp && simg) drawSpriteTank(ctx, L, simg, sp);
  else switch (L.shape) {
    case 'vulcan': {
      barrel(ctx, L, 6, -30, 36, 10, (len, wid) => stdBarrel(ctx, c, len, wid));
      tracks(ctx, c, 58, t);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-28, -14); ctx.lineTo(-22, -28); ctx.lineTo(24, -28); ctx.lineTo(31, -14); ctx.closePath(); }, c.body, { dark: c.body2, y0: -28, y1: -14, split: 0.62, light: '#fff' });
      hiStroke(ctx, -19, -25.5, 18, -25.5);
      celFill(ctx, () => { ctx.beginPath(); ctx.arc(2, -29, 15, Math.PI, 0); ctx.closePath(); }, c.body, { dark: c.body2, y0: -44, y1: -29, split: 0.7, light: '#fff' });
      celFill(ctx, () => rr(ctx, -8, -40, 20, 10, 4), INK, { lw: 2 });
      eyeLook(ctx, 1, -35, 4.6, L.face, ang, t);
      ctx.fillStyle = c.accent; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-14, -21, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    }
    case 'swarm': {
      barrel(ctx, L, 0, -33, 30, 18, (len, wid) => {
        celFill(ctx, () => rr(ctx, -6, -wid / 2, len, wid, 5), c.body2, { dark: shade(c.body2, -0.3), y0: -wid / 2, y1: wid / 2 });
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(len - 7, -5 + j * 10 - 0 + (i - 1) * 0, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(len - 7, -5 + j * 10, 1.8, 0, Math.PI * 2); ctx.fill(); }
        for (let i = 0; i < 3; i++) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(i * 7, -wid / 2); ctx.lineTo(i * 7, wid / 2); ctx.stroke(); }
      });
      tracks(ctx, c, 56, t);
      celFill(ctx, () => rr(ctx, -27, -30, 54, 17, 5), c.body, { dark: c.body2, y0: -30, y1: -13, split: 0.6, light: '#fff' });
      hiStroke(ctx, -22, -27, 20, -27);
      celFill(ctx, () => rr(ctx, -22, -44, 22, 15, 6), c.body, { dark: c.body2, y0: -44, y1: -29 });
      celFill(ctx, () => rr(ctx, -19, -41, 17, 9, 3), INK, { lw: 2 });
      eyeLook(ctx, -12, -36.5, 3.8, L.face, ang, t);
      ctx.fillStyle = c.accent; ctx.fillRect(-24, -21, 12, 4); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-24, -21, 12, 4);
      break;
    }
    case 'catapult': {
      tracks(ctx, c, 60, t);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-30, -14); ctx.quadraticCurveTo(-30, -30, -12, -30); ctx.lineTo(22, -30); ctx.quadraticCurveTo(32, -26, 31, -14); ctx.closePath(); }, c.body, { dark: c.body2, y0: -30, y1: -14, light: '#fff' });
      hiStroke(ctx, -20, -27, 18, -27);
      // 투석 팔
      barrel(ctx, L, -4, -32, 38, 8, (len) => {
        celFill(ctx, () => rr(ctx, 0, -4, len - 6, 8, 3), '#8a5a3a', { dark: '#6a4028', y0: -4, y1: 4 });
        celFill(ctx, () => { ctx.beginPath(); ctx.arc(len - 2, -5, 9, 0, Math.PI); ctx.closePath(); }, c.accent, { dark: shade(c.accent, -0.3), y0: -5, y1: 4 });
        ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(len - 2, -7, 5 + Math.sin(t * 12) * 1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.arc(len - 2, -7, 2.5, 0, Math.PI * 2); ctx.fill();
      });
      celFill(ctx, () => { ctx.beginPath(); ctx.arc(-4, -32, 8, 0, Math.PI * 2); }, c.body2, {});
      celFill(ctx, () => rr(ctx, 6, -42, 20, 13, 5), c.body, { dark: c.body2, y0: -42, y1: -29 });
      celFill(ctx, () => rr(ctx, 9, -39.5, 15, 8, 3), INK, { lw: 2 });
      eyeLook(ctx, 15, -35.5, 3.5, L.face, ang, t);
      break;
    }
    case 'laser': {
      barrel(ctx, L, 4, -31, 40, 8, (len, wid) => {
        celFill(ctx, () => rr(ctx, 0, -wid / 2, len - 8, wid, 3), '#e8eef8', { dark: '#a9b6c8', y0: -wid / 2, y1: wid / 2 });
        for (let i = 0; i < 3; i++) celFill(ctx, () => rr(ctx, 6 + i * 9, -wid / 2 - 2, 4, wid + 4, 1.5), c.body2, { lw: 2 });
        ctx.save(); ctx.shadowColor = c.glow; ctx.shadowBlur = 12;
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(len - 9, -7); ctx.lineTo(len + 2, 0); ctx.lineTo(len - 9, 7); ctx.closePath(); }, c.glow, { lw: 2.5 });
        ctx.restore();
      });
      tracks(ctx, c, 54, t, -12, 13);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-28, -12); ctx.lineTo(-18, -27); ctx.lineTo(20, -27); ctx.lineTo(32, -16); ctx.lineTo(28, -12); ctx.closePath(); }, c.body, { dark: c.body2, y0: -27, y1: -12, light: '#fff' });
      hiStroke(ctx, -14, -24.5, 17, -24.5);
      celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(2, -31, 15, 9, 0, Math.PI, 0); ctx.closePath(); }, c.body, { dark: c.body2, y0: -40, y1: -31 });
      celFill(ctx, () => rr(ctx, -6, -38.5, 18, 8, 3.5), INK, { lw: 2 });
      eyeLook(ctx, 2, -34.5, 3.6, L.face, ang, t);
      ctx.save(); ctx.shadowColor = c.glow; ctx.shadowBlur = 8; ctx.fillStyle = c.glow; ctx.fillRect(-18, -19, 26, 3); ctx.restore();
      break;
    }
    case 'drill': {
      barrel(ctx, L, 4, -30, 30, 11, (len, wid) => {
        stdBarrel(ctx, c, len - 10, wid, false);
        ctx.save(); ctx.translate(len - 10, 0); ctx.rotate(Math.sin(t * 40) * 0.05);
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(18, 0); ctx.lineTo(0, 9); ctx.closePath(); }, '#d8dde8', { dark: '#8a93a8', y0: -9, y1: 9, split: 0.5 });
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(3 + i * 5, -7 + i * 2.3); ctx.lineTo(6 + i * 5, 7 - i * 2.3); ctx.stroke(); }
        ctx.restore();
      });
      tracks(ctx, c, 62, t, -15, 16);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-31, -15); ctx.lineTo(-27, -30); ctx.lineTo(22, -30); ctx.lineTo(33, -15); ctx.closePath(); }, c.body, { dark: c.body2, y0: -30, y1: -15, light: '#fff' });
      // 경고 줄무늬
      ctx.save(); ctx.beginPath(); ctx.rect(-26, -24, 46, 6); ctx.clip();
      for (let x = -30; x < 24; x += 8) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x, -18); ctx.lineTo(x + 4, -18); ctx.lineTo(x + 8, -24); ctx.lineTo(x + 4, -24); ctx.fill(); }
      ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-26, -24, 46, 6);
      celFill(ctx, () => rr(ctx, -10, -43, 24, 14, 6), c.body, { dark: c.body2, y0: -43, y1: -29 });
      celFill(ctx, () => rr(ctx, -6, -40.5, 18, 8.5, 3.5), INK, { lw: 2 });
      eyeLook(ctx, 2, -36.2, 3.7, L.face, ang, t);
      break;
    }
    case 'frost': {
      barrel(ctx, L, 4, -31, 34, 10, (len, wid) => {
        stdBarrel(ctx, c, len - 4, wid, false);
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(len - 6, -8); ctx.lineTo(len + 6, 0); ctx.lineTo(len - 6, 8); ctx.lineTo(len - 10, 0); ctx.closePath(); }, '#e6fbff', { lw: 2.5 });
      });
      tracks(ctx, c, 58, t);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-29, -14); ctx.quadraticCurveTo(-28, -31, 0, -31); ctx.quadraticCurveTo(28, -31, 30, -14); ctx.closePath(); }, c.body, { dark: c.body2, y0: -31, y1: -14, light: '#fff' });
      // 얼음 결정 가시
      for (const [x, h] of [[-18, 12], [-10, 16], [-2, 10]] as const) celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(x - 4, -28); ctx.lineTo(x, -28 - h); ctx.lineTo(x + 4, -28); ctx.closePath(); }, '#e6fbff', { lw: 2 });
      celFill(ctx, () => { ctx.beginPath(); ctx.arc(6, -30, 12, Math.PI, 0); ctx.closePath(); }, c.body, { dark: c.body2, y0: -42, y1: -30 });
      celFill(ctx, () => rr(ctx, -2, -39, 17, 8, 3.5), INK, { lw: 2 });
      eyeLook(ctx, 6, -35, 3.5, L.face, ang, t);
      break;
    }
    case 'bounce': {
      barrel(ctx, L, 2, -34, 24, 14, (len, wid) => {
        celFill(ctx, () => rr(ctx, 0, -wid / 2, len, wid, 6), c.body2, { dark: shade(c.body2, -0.3), y0: -wid / 2, y1: wid / 2 });
        celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(len, 0, 4, wid / 2 + 2, 0, 0, Math.PI * 2); }, c.accent, {});
      });
      tracks(ctx, c, 52, t, -13, 14);
      // 용수철
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let i = 0; i <= 6; i++) ctx.lineTo(-6 + (i % 2) * 12, -13 - i * 1.6);
      ctx.stroke();
      const bob = Math.sin(t * 5) * 1.2;
      celFill(ctx, () => { ctx.beginPath(); ctx.arc(0, -34 + bob, 18, 0, Math.PI * 2); }, c.body, { dark: c.body2, y0: -52 + bob, y1: -16 + bob, split: 0.6, light: '#fff' });
      ctx.fillStyle = c.accent; for (const [x, y] of [[-10, -40], [9, -27], [-4, -24]]) { ctx.beginPath(); ctx.arc(x, y + bob, 3, 0, Math.PI * 2); ctx.fill(); }
      hiStroke(ctx, -11, -46 + bob, -3, -49 + bob, 3);
      celFill(ctx, () => rr(ctx, -4, -42 + bob, 18, 10, 5), INK, { lw: 2 });
      eyeLook(ctx, 4, -37 + bob, 4, L.face, ang, t);
      break;
    }
    case 'sniper': {
      barrel(ctx, L, 6, -27, 52, 6, (len, wid) => {
        stdBarrel(ctx, c, len, wid, false);
        celFill(ctx, () => rr(ctx, 10, -wid / 2 - 7, 16, 6, 3), INK, { lw: 2 });
        ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(26, -wid / 2 - 4, 2, 0, Math.PI * 2); ctx.fill();
        celFill(ctx, () => rr(ctx, len - 5, -wid / 2 - 2, 8, wid + 4, 2), c.accent, { lw: 2 });
      });
      tracks(ctx, c, 60, t, -12, 12);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-30, -12); ctx.lineTo(-24, -24); ctx.lineTo(26, -24); ctx.lineTo(33, -12); ctx.closePath(); }, c.body, { dark: c.body2, y0: -24, y1: -12, light: '#fff' });
      hiStroke(ctx, -20, -21.5, 22, -21.5);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-10, -24); ctx.lineTo(-6, -35); ctx.lineTo(14, -35); ctx.lineTo(18, -24); ctx.closePath(); }, c.body, { dark: c.body2, y0: -35, y1: -24 });
      celFill(ctx, () => rr(ctx, -5, -33.5, 18, 7, 3), INK, { lw: 2 });
      eyeLook(ctx, 3, -30, 3.2, L.face === 'idle' ? 'focus' : L.face, ang, t);
      ctx.fillStyle = c.accent; ctx.fillRect(-26, -18, 8, 3);
      break;
    }
    case 'cache': {
      celFill(ctx, () => rr(ctx, -22, -34, 44, 34, 4), '#c98a4a', { dark: '#8e5a2e', y0: -34, y1: 0, light: '#fff' });
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-22, -34); ctx.lineTo(22, 0); ctx.moveTo(22, -34); ctx.lineTo(-22, 0); ctx.stroke();
      celFill(ctx, () => rr(ctx, -8, -24, 16, 12, 3), '#ff5a5a', { lw: 2.5 });
      ctx.fillStyle = '#fff'; ctx.fillRect(-2, -22, 4, 8); ctx.fillRect(-5, -19, 10, 3);
      // 깃발
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(16, -34); ctx.lineTo(16, -56); ctx.stroke();
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(16, -56); ctx.quadraticCurveTo(26, -52 + Math.sin(t * 6) * 2, 32, -50); ctx.lineTo(16, -44); ctx.closePath(); }, c.accent, { lw: 2 });
      break;
    }
    case 'turret': {
      barrel(ctx, L, 0, -30, 34, 9, (len, wid) => stdBarrel(ctx, c, len, wid));
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-20, -26); ctx.lineTo(20, -26); ctx.lineTo(26, 0); ctx.closePath(); }, '#8f8a96', { dark: '#5f5a66', y0: -26, y1: 0, light: '#fff' });
      for (let i = -14; i <= 14; i += 14) { ctx.fillStyle = '#c8c4d0'; ctx.beginPath(); ctx.arc(i, -8, 2.5, 0, Math.PI * 2); ctx.fill(); }
      celFill(ctx, () => { ctx.beginPath(); ctx.arc(0, -28, 13, Math.PI, 0); ctx.closePath(); }, c.body, { dark: c.body2, y0: -41, y1: -28 });
      celFill(ctx, () => rr(ctx, -8, -37, 18, 7, 3), INK, { lw: 2 });
      ctx.fillStyle = '#ff4a3a'; ctx.beginPath(); ctx.arc(1, -33.5, 2.5 + Math.sin(t * 8) * 0.6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default:
      drawBoss(ctx, L);
  }
  // 정예 왕관
  if (L.elite) {
    ctx.save(); ctx.translate(0, -58);
    celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(-11, -6); ctx.lineTo(-5, -1); ctx.lineTo(0, -9); ctx.lineTo(5, -1); ctx.lineTo(11, -6); ctx.lineTo(10, 4); ctx.closePath(); }, '#ffcf3a', { lw: 2.5 });
    ctx.restore();
  }
  ctx.restore();
}

/** 거대 보스 탱크 6종 */
function drawBoss(ctx: CanvasRenderingContext2D, L: TankLook) {
  const c = L.colors, t = L.time, ang = (L.angle * Math.PI) / 180;
  const rage = (L.phase ?? 1) >= 2;
  const glow = (x: number, y: number, r: number) => { ctx.save(); ctx.shadowColor = c.glow; ctx.shadowBlur = rage ? 16 : 8; ctx.fillStyle = c.glow; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
  switch (L.shape) {
    case 'crab': {
      // 다리
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        const ph = Math.sin(t * 4 + i) * 2;
        ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s * (8 + i * 7), -14); ctx.lineTo(s * (22 + i * 6), -18 + ph); ctx.lineTo(s * (26 + i * 5), 0); ctx.stroke();
        ctx.strokeStyle = c.body2; ctx.lineWidth = 3.5; ctx.stroke();
      }
      barrel(ctx, L, 8, -34, 30, 10, (len, wid) => stdBarrel(ctx, c, len, wid));
      celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(0, -26, 30, 17, 0, 0, Math.PI * 2); }, c.body, { dark: c.body2, y0: -43, y1: -9, light: '#fff' });
      hiStroke(ctx, -18, -36, 2, -40, 3);
      // 집게
      for (const s of [-1, 1]) {
        ctx.save(); ctx.translate(s * 32, -32); ctx.rotate(s * 0.3 + Math.sin(t * 3) * 0.08 * s);
        celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2); }, c.body, { dark: c.body2, y0: -8, y1: 8 });
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(s * 4, -6); ctx.quadraticCurveTo(s * 18, -14, s * 16, -2); ctx.lineTo(s * 6, -2); ctx.closePath(); }, c.accent, { lw: 2.5 });
        ctx.restore();
      }
      // 눈자루
      for (const s of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s * 7, -40); ctx.lineTo(s * 9, -52); ctx.stroke(); }
      celFill(ctx, () => rr(ctx, -15, -60, 30, 14, 7), INK, { lw: 2 });
      eyeLook(ctx, -3, -53, 4.5, L.face, ang, t);
      if (rage) glow(0, -24, 4);
      break;
    }
    case 'dragon': {
      tracks(ctx, c, 66, t, -15, 16);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-34, -15); ctx.quadraticCurveTo(-36, -42, -8, -42); ctx.lineTo(18, -42); ctx.quadraticCurveTo(36, -36, 34, -15); ctx.closePath(); }, c.body, { dark: c.body2, y0: -42, y1: -15, light: '#fff' });
      // 등 가시
      for (let i = 0; i < 4; i++) celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-24 + i * 10, -41); ctx.lineTo(-20 + i * 10, -52 - (i % 2) * 4); ctx.lineTo(-16 + i * 10, -41); ctx.closePath(); }, c.accent, { lw: 2 });
      // 아궁이 입
      celFill(ctx, () => rr(ctx, -20, -32, 22, 12, 5), INK, { lw: 2 });
      ctx.fillStyle = rage ? '#fff2a0' : '#ff8a2e'; ctx.fillRect(-17, -29, 16, 6 + Math.sin(t * 9) * 1.2);
      barrel(ctx, L, 14, -40, 30, 14, (len, wid) => {
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -wid / 2); ctx.lineTo(len, -wid / 2 - 3); ctx.lineTo(len + 4, 0); ctx.lineTo(len, wid / 2 + 3); ctx.lineTo(0, wid / 2); ctx.closePath(); }, c.body2, { dark: shade(c.body2, -0.3), y0: -wid / 2, y1: wid / 2 });
        glow(len - 2, 0, 3.5);
      });
      // 머리와 뿔
      celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(16, -48, 13, 10, 0, 0, Math.PI * 2); }, c.body, { dark: c.body2, y0: -58, y1: -38 });
      for (const s of [-1, 1]) celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(10 + s * 6, -56); ctx.quadraticCurveTo(6 + s * 12, -68, 2 + s * 8, -70); ctx.lineTo(12 + s * 3, -57); ctx.closePath(); }, c.accent, { lw: 2 });
      celFill(ctx, () => rr(ctx, 7, -53, 18, 8, 3.5), INK, { lw: 2 });
      eyeLook(ctx, 15, -49, 3.6, L.face, ang, t);
      break;
    }
    case 'walrus': {
      tracks(ctx, c, 68, t, -16, 17);
      celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(0, -34, 34, 22, 0, 0, Math.PI * 2); }, c.body, { dark: c.body2, y0: -56, y1: -12, light: '#fff' });
      hiStroke(ctx, -20, -48, 0, -53, 3);
      barrel(ctx, L, 10, -44, 30, 11, (len, wid) => stdBarrel(ctx, c, len, wid));
      // 엄니
      for (const s of [-1, 1]) celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(14 + s * 7, -26); ctx.quadraticCurveTo(18 + s * 8, -8, 14 + s * 4, 4); ctx.lineTo(10 + s * 6, -26); ctx.closePath(); }, c.accent, { lw: 2.5 });
      // 콧수염
      celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(14, -28, 12, 6, 0, 0, Math.PI * 2); }, shade(c.body, 0.3), { lw: 2 });
      celFill(ctx, () => rr(ctx, 2, -46, 24, 10, 5), INK, { lw: 2 });
      eyeLook(ctx, 12, -41, 4.2, L.face, ang, t);
      if (rage) for (let i = 0; i < 3; i++) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-20 + i * 12, -60 - ((t * 20 + i * 9) % 18), 2, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'tower': {
      tracks(ctx, c, 64, t, -15, 16);
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-30, -15); ctx.lineTo(-22, -30); ctx.lineTo(22, -30); ctx.lineTo(30, -15); ctx.closePath(); }, c.body, { dark: c.body2, y0: -30, y1: -15 });
      celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(-14, -30); ctx.lineTo(-8, -78); ctx.lineTo(8, -78); ctx.lineTo(14, -30); ctx.closePath(); }, c.body, { dark: c.body2, y0: -78, y1: -30, split: 0.5, light: '#fff' });
      for (let i = 0; i < 4; i++) { ctx.save(); ctx.shadowColor = c.accent; ctx.shadowBlur = 8; ctx.fillStyle = (Math.floor(t * 4) + i) % 4 === 0 ? '#fff' : c.accent; ctx.fillRect(-6, -70 + i * 10, 12, 3); ctx.restore(); }
      celFill(ctx, () => { ctx.beginPath(); ctx.arc(0, -84, 9, 0, Math.PI * 2); }, c.glow, { lw: 2.5 });
      glow(0, -84, 5 + Math.sin(t * 6) * 1.5);
      barrel(ctx, L, 8, -46, 32, 9, (len, wid) => { stdBarrel(ctx, c, len, wid, false); glow(len, 0, 4); });
      celFill(ctx, () => rr(ctx, -10, -44, 22, 9, 4), INK, { lw: 2 });
      eyeLook(ctx, 0, -39.5, 3.6, L.face, ang, t);
      break;
    }
    case 'beetle': {
      tracks(ctx, c, 66, t, -14, 15);
      celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(-4, -30, 34, 20, 0, Math.PI, 0); ctx.lineTo(30, -14); ctx.lineTo(-38, -14); ctx.closePath(); }, c.body, { dark: c.body2, y0: -50, y1: -14, light: '#fff' });
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-4, -50); ctx.lineTo(-4, -16); ctx.stroke();
      for (const [x, y] of [[-20, -36], [12, -38], [-14, -24], [8, -24]]) { ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); }
      hiStroke(ctx, -26, -42, -12, -48, 3);
      barrel(ctx, L, 22, -30, 26, 12, (len, wid) => {
        celFill(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -wid / 2); ctx.quadraticCurveTo(len, -wid, len + 8, -10); ctx.lineTo(len, wid / 2); ctx.lineTo(0, wid / 2); ctx.closePath(); }, c.accent, { dark: shade(c.accent, -0.3), y0: -wid / 2, y1: wid / 2 });
      });
      celFill(ctx, () => { ctx.beginPath(); ctx.ellipse(26, -26, 11, 9, 0, 0, Math.PI * 2); }, c.body2, {});
      celFill(ctx, () => rr(ctx, 19, -31, 16, 8, 3.5), INK, { lw: 2 });
      eyeLook(ctx, 26, -27, 3.3, L.face, ang, t);
      break;
    }
    case 'fortress':
    default: {
      tracks(ctx, c, 76, t, -17, 18);
      celFill(ctx, () => rr(ctx, -36, -46, 72, 30, 6), c.body, { dark: c.body2, y0: -46, y1: -16, light: '#fff' });
      for (let x = -32; x < 32; x += 14) celFill(ctx, () => rr(ctx, x, -54, 9, 9, 2), c.body, { lw: 2 });
      ctx.fillStyle = c.accent; ctx.fillRect(-30, -26, 60, 4); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-30, -26, 60, 4);
      // 보조 포탑
      for (const s of [-1, 1]) {
        ctx.save(); ctx.translate(s * 24, -50);
        celFill(ctx, () => rr(ctx, 0, -3, 18 * s, 6, 2), c.body2, { lw: 2 });
        ctx.restore();
      }
      barrel(ctx, L, 6, -56, 44, 14, (len, wid) => stdBarrel(ctx, c, len, wid));
      celFill(ctx, () => { ctx.beginPath(); ctx.arc(4, -56, 16, Math.PI, 0); ctx.closePath(); }, c.body, { dark: c.body2, y0: -72, y1: -56 });
      celFill(ctx, () => rr(ctx, -7, -68, 22, 9, 4), INK, { lw: 2 });
      eyeLook(ctx, 4, -63.5, 3.8, L.face, ang, t);
      if (rage) { glow(-22, -36, 3); glow(22, -36, 3); }
      break;
    }
  }
}

/** HUD 초상화(탱크 얼굴 확대) */
export function drawPortrait(ctx: CanvasRenderingContext2D, look: TankLook, x: number, y: number, r: number) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(x, y - r, x, y + r);
  g.addColorStop(0, shade(look.colors.body, 0.55)); g.addColorStop(1, shade(look.colors.body, -0.1));
  ctx.fillStyle = g; ctx.fill();
  ctx.clip();
  ctx.translate(x - 4 * (look.scale > 1.5 ? 1 : 0), y + r * 1.05);
  const s = look.scale > 1.5 ? (r / 46) : (r / 27);
  drawTank(ctx, { ...look, scale: s, facing: 1, tilt: 0, angle: 20, recoil: 0, crouch: 0, elite: false });
  ctx.restore();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}
