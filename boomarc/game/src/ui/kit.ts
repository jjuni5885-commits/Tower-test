// 캔버스 UI 도구: 즉시 모드 버튼, 패널, 아이콘(모두 같은 카툰 화풍)
import { INK, FONT, rr, shade, outlineText } from '../render/style';
import { audio } from '../core/audio';

export interface Tap { x: number; y: number; used: boolean }

export class Ui {
  ctx!: CanvasRenderingContext2D;
  W = 1280; H = 720;
  mx = -1; my = -1;
  down = false;
  downX = 0; downY = 0;
  taps: Tap[] = [];
  keys = new Set<string>();
  pressed = new Set<string>();
  wheel = 0;
  time = 0;
  touchUI = false;
  hoverId = '';
  private lastHover = '';
  cursor = 'default';

  begin(ctx: CanvasRenderingContext2D, W: number, H: number, dt: number) {
    this.ctx = ctx; this.W = W; this.H = H; this.time += dt;
    this.cursor = 'default';
    this.hoverId = '';
  }
  end() {
    this.taps = [];
    this.pressed.clear();
    this.wheel = 0;
    if (this.hoverId && this.hoverId !== this.lastHover && !this.touchUI) audio.sfx('hover');
    this.lastHover = this.hoverId;
  }
  key(k: string) { return this.pressed.has(k); }
  held(k: string) { return this.keys.has(k); }

  hit(x: number, y: number, w: number, h: number): Tap | null {
    for (const t of this.taps) if (!t.used && t.x >= x && t.x <= x + w && t.y >= y && t.y <= y + h) return t;
    return null;
  }
  over(x: number, y: number, w: number, h: number) { return this.mx >= x && this.mx <= x + w && this.my >= y && this.my <= y + h; }

  /** 큰 카툰 버튼. 눌리면 true */
  button(id: string, x: number, y: number, w: number, h: number, label: string, o: { color?: string; size?: number; icon?: string; disabled?: boolean; key?: string; sub?: string; hotkey?: string; glow?: boolean; selected?: boolean } = {}): boolean {
    const ctx = this.ctx;
    const hov = !o.disabled && this.over(x, y, w, h);
    if (hov) { this.hoverId = id; this.cursor = 'pointer'; }
    const pressedNow = hov && this.down;
    const col = o.disabled ? '#8a8494' : o.color ?? '#ffcf3a';
    const lift = pressedNow ? 2 : hov ? -2 : 0;
    ctx.save();
    if (o.glow && !o.disabled) { ctx.shadowColor = col; ctx.shadowBlur = 18 + Math.sin(this.time * 4) * 8; }
    // 아래 그림자 두께
    ctx.fillStyle = INK; rr(ctx, x, y + 6, w, h, 16); ctx.fill();
    ctx.shadowBlur = 0;
    rr(ctx, x, y + lift, w, h, 16);
    const g = ctx.createLinearGradient(0, y + lift, 0, y + lift + h);
    g.addColorStop(0, shade(col, 0.28)); g.addColorStop(0.55, col); g.addColorStop(0.56, shade(col, -0.12)); g.addColorStop(1, shade(col, -0.2));
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = o.selected ? '#ffffff' : INK; ctx.stroke();
    if (o.selected) { rr(ctx, x - 4, y + lift - 4, w + 8, h + 8, 19); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }
    // 윗면 광택
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff'; rr(ctx, x + 8, y + lift + 5, w - 16, Math.min(10, h * 0.2), 6); ctx.fill(); ctx.globalAlpha = 1;
    const size = o.size ?? Math.min(30, h * 0.42);
    let tx = x + w / 2;
    if (o.icon) { drawIcon(ctx, o.icon, x + (label ? Math.min(h * 0.62, w * 0.2) : w / 2), y + lift + h / 2, h * 0.5); if (label) tx = x + w / 2 + h * 0.25; }
    if (label) outlineText(ctx, label, tx, y + lift + h / 2 - (o.sub ? size * 0.28 : 0), size, o.disabled ? '#d8d4de' : '#ffffff', { lw: Math.max(4, size * 0.22), maxW: w - (o.icon ? h * 1.1 : 20) - (o.hotkey && !this.touchUI ? 30 : 0) });
    if (o.sub) outlineText(ctx, o.sub, tx, y + lift + h / 2 + size * 0.55, size * 0.5, '#fff6d8', { lw: 3, maxW: w - 20 });
    if (o.hotkey && !this.touchUI) { ctx.font = `800 13px ${FONT}`; const tw = ctx.measureText(o.hotkey).width + 10; ctx.fillStyle = 'rgba(26,20,35,0.75)'; rr(ctx, x + w - tw - 6, y + lift + 6, tw, 18, 5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.hotkey, x + w - tw / 2 - 6, y + lift + 15); }
    ctx.restore();
    if (o.disabled) return false;
    const t = this.hit(x, y, w, h);
    if (t || (o.key && this.key(o.key))) { if (t) t.used = true; audio.sfx('click'); return true; }
    return false;
  }

  /** 크림색 패널(머리띠 색 지정) */
  panel(x: number, y: number, w: number, h: number, o: { title?: string; color?: string; fill?: string } = {}) {
    const ctx = this.ctx;
    ctx.fillStyle = INK; rr(ctx, x, y + 6, w, h, 20); ctx.fill();
    rr(ctx, x, y, w, h, 20);
    ctx.fillStyle = o.fill ?? '#fff3dc'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    if (o.title) {
      const hc = o.color ?? '#e8613a';
      ctx.save(); rr(ctx, x, y, w, h, 20); ctx.clip();
      ctx.fillStyle = hc; ctx.fillRect(x, y, w, 52);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, w, 10);
      ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y + 52); ctx.lineTo(x + w, y + 52); ctx.stroke();
      outlineText(ctx, o.title, x + w / 2, y + 27, 28, '#fff', { lw: 6, maxW: w - 40 });
    }
  }

  text(s: string, x: number, y: number, size: number, color = INK, align: CanvasTextAlign = 'left', weight = 700, maxW?: number) {
    const ctx = this.ctx;
    ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (maxW) { const w = ctx.measureText(s).width; if (w > maxW) { ctx.save(); ctx.translate(x, y); ctx.scale(maxW / w, 1); ctx.fillText(s, 0, 0); ctx.restore(); return; } }
    ctx.fillText(s, x, y);
  }
  /** 여러 줄(자동 줄바꿈) */
  para(s: string, x: number, y: number, w: number, size: number, color = INK, lh = 1.3): number {
    const ctx = this.ctx;
    ctx.font = `600 ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const words = s.split(/(\s+)/);
    let line = '', yy = y;
    for (const wd of words) {
      const test = line + wd;
      if (ctx.measureText(test).width > w && line.trim()) { ctx.fillText(line.trim(), x, yy); yy += size * lh; line = wd.trimStart(); }
      else line = test;
    }
    if (line.trim()) { ctx.fillText(line.trim(), x, yy); yy += size * lh; }
    return yy;
  }

  bar(x: number, y: number, w: number, h: number, k: number, col: string, bg = '#4a3f55') {
    const ctx = this.ctx;
    ctx.fillStyle = INK; rr(ctx, x - 3, y - 3, w + 6, h + 6, (h + 6) / 2); ctx.fill();
    ctx.fillStyle = bg; rr(ctx, x, y, w, h, h / 2); ctx.fill();
    if (k > 0) { ctx.fillStyle = col; rr(ctx, x, y, Math.max(h, w * Math.min(1, k)), h, h / 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; rr(ctx, x + 4, y + 2, Math.max(0, w * Math.min(1, k) - 8), Math.max(2, h * 0.25), 2); ctx.fill(); }
  }

  coin(x: number, y: number, r: number) { drawIcon(this.ctx, 'coin', x, y, r * 2); }
}

/** 아이콘(벡터): 아이템 10종, 화폐, 메뉴 */
export function drawIcon(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 40, s / 40);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const fillStroke = (c: string, lw = 3) => { ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); };
  switch (id) {
    case 'coin': ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); fillStroke('#ffcf3a'); ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = '#c48a12'; ctx.stroke(); ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.arc(-6, -6, 3.5, 0, Math.PI * 2); ctx.fill(); break;
    case 'star': case 'star0': { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 7.5 : 17; const a = -Math.PI / 2 + (i / 10) * Math.PI * 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); fillStroke(id === 'star' ? '#ffcf3a' : '#6a6074'); break; }
    case 'double': for (const o of [-6, 6]) { ctx.beginPath(); ctx.ellipse(o, o * 0.5, 11, 7, -0.5, 0, Math.PI * 2); fillStroke('#ffd25a'); } break;
    case 'bolt': ctx.beginPath(); ctx.moveTo(4, -18); ctx.lineTo(-10, 2); ctx.lineTo(0, 2); ctx.lineTo(-4, 18); ctx.lineTo(11, -4); ctx.lineTo(1, -4); ctx.closePath(); fillStroke('#ffe14d'); break;
    case 'wrench': ctx.beginPath(); ctx.moveTo(-14, 14); ctx.lineTo(4, -4); ctx.arc(9, -9, 8, Math.PI * 0.75, Math.PI * 2.25); ctx.lineTo(-10, 18); ctx.closePath(); fillStroke('#c9c4d6'); ctx.beginPath(); ctx.arc(11, -11, 3.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); break;
    case 'shield': ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(15, -10); ctx.quadraticCurveTo(14, 10, 0, 18); ctx.quadraticCurveTo(-14, 10, -15, -10); ctx.closePath(); fillStroke('#8fd8ff'); ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); break;
    case 'scope': ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); fillStroke('#ff5f7e'); ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); fillStroke('#fff'); ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.lineWidth = 2.5; ctx.stroke(); break;
    case 'tele': ctx.beginPath(); ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2); fillStroke('#bfa8ff'); ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2); fillStroke('#fff'); ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -8); ctx.moveTo(-4, -12); ctx.lineTo(0, -8); ctx.lineTo(4, -12); ctx.lineWidth = 3; ctx.stroke(); break;
    case 'wind': ctx.lineWidth = 5; ctx.strokeStyle = INK; for (const [yy, l] of [[-8, 26], [2, 20], [12, 14]]) { ctx.beginPath(); ctx.moveTo(-14, yy); ctx.lineTo(-14 + l, yy); ctx.stroke(); } ctx.lineWidth = 2.5; ctx.strokeStyle = '#bff0ff'; for (const [yy, l] of [[-8, 26], [2, 20], [12, 14]]) { ctx.beginPath(); ctx.moveTo(-14, yy); ctx.lineTo(-14 + l, yy); ctx.stroke(); } break;
    case 'dirt': ctx.beginPath(); ctx.moveTo(-17, 12); ctx.quadraticCurveTo(0, -24, 17, 12); ctx.closePath(); fillStroke('#c98a4a'); ctx.beginPath(); ctx.moveTo(-12, 2); ctx.quadraticCurveTo(0, -18, 12, 2); ctx.quadraticCurveTo(0, -6, -12, 2); ctx.fillStyle = '#7fd34e'; ctx.fill(); break;
    case 'clock': ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); fillStroke('#fff3dc'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.moveTo(0, 0); ctx.lineTo(8, 4); ctx.lineWidth = 3; ctx.stroke(); break;
    case 'magnet': ctx.beginPath(); ctx.arc(0, -2, 13, Math.PI, 0); ctx.lineTo(13, 14); ctx.lineTo(5, 14); ctx.lineTo(5, -2); ctx.arc(0, -2, 5, 0, Math.PI, true); ctx.lineTo(-5, 14); ctx.lineTo(-13, 14); ctx.closePath(); fillStroke('#ff4d6d'); ctx.fillStyle = '#e8eef8'; ctx.fillRect(-12, 8, 6, 5); ctx.fillRect(6, 8, 6, 5); break;
    case 'play': ctx.beginPath(); ctx.moveTo(-9, -14); ctx.lineTo(14, 0); ctx.lineTo(-9, 14); ctx.closePath(); fillStroke('#fff'); break;
    case 'gear': { ctx.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 12 : 17; const a = (i / 16) * Math.PI * 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); fillStroke('#c9c4d6'); ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); fillStroke('#6a6074'); break; }
    case 'trophy': ctx.beginPath(); ctx.moveTo(-12, -15); ctx.lineTo(12, -15); ctx.quadraticCurveTo(12, 6, 0, 6); ctx.quadraticCurveTo(-12, 6, -12, -15); fillStroke('#ffcf3a'); ctx.beginPath(); ctx.rect(-8, 10, 16, 6); fillStroke('#c48a12'); ctx.beginPath(); ctx.moveTo(-2, 6); ctx.lineTo(2, 6); ctx.lineTo(2, 10); ctx.lineTo(-2, 10); fillStroke('#ffcf3a', 2); break;
    case 'book': ctx.beginPath(); ctx.rect(-15, -15, 30, 30); fillStroke('#4aa3ff'); ctx.beginPath(); ctx.rect(-9, -9, 18, 6); fillStroke('#fff3dc', 2); break;
    case 'list': ctx.beginPath(); ctx.rect(-14, -16, 28, 32); fillStroke('#fff3dc'); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-8, -7 + i * 8); ctx.lineTo(8, -7 + i * 8); ctx.lineWidth = 3; ctx.stroke(); } break;
    case 'tank': ctx.beginPath(); ctx.rect(-16, 2, 32, 10); fillStroke('#3b3446'); ctx.beginPath(); ctx.moveTo(-13, 2); ctx.lineTo(-9, -8); ctx.lineTo(9, -8); ctx.lineTo(13, 2); ctx.closePath(); fillStroke('#e8613a'); ctx.beginPath(); ctx.rect(4, -10, 16, 5); fillStroke('#b23a22', 2); break;
    case 'map': ctx.beginPath(); ctx.moveTo(-16, -12); ctx.lineTo(-5, -16); ctx.lineTo(5, -12); ctx.lineTo(16, -16); ctx.lineTo(16, 12); ctx.lineTo(5, 16); ctx.lineTo(-5, 12); ctx.lineTo(-16, 16); ctx.closePath(); fillStroke('#fff3dc'); ctx.beginPath(); ctx.arc(2, -2, 4, 0, Math.PI * 2); ctx.fillStyle = '#ff4d6d'; ctx.fill(); break;
    case 'cards': for (const [dx, r, c] of [[-6, -0.25, '#7bd84a'], [6, 0.25, '#c44bd8'], [0, 0, '#ffcf3a']] as const) { ctx.save(); ctx.translate(dx, 0); ctx.rotate(r); ctx.beginPath(); ctx.rect(-9, -14, 18, 26); fillStroke(c); ctx.restore(); } break;
    case 'cal': ctx.beginPath(); ctx.rect(-15, -12, 30, 28); fillStroke('#fff3dc'); ctx.beginPath(); ctx.rect(-15, -12, 30, 9); fillStroke('#ff5f7e'); outline(ctx, 'D', 0, 7); break;
    case 'vs': outline(ctx, 'VS', 0, 1); break;
    case 'pause': ctx.beginPath(); ctx.rect(-10, -13, 7, 26); ctx.rect(3, -13, 7, 26); fillStroke('#fff'); break;
    case 'lock': ctx.beginPath(); ctx.rect(-12, -2, 24, 18); fillStroke('#c9c4d6'); ctx.beginPath(); ctx.arc(0, -4, 8, Math.PI, 0); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); break;
    case 'check': ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-3, 10); ctx.lineTo(14, -10); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#7bd84a'; ctx.stroke(); break;
    case 'left': case 'right': { const d = id === 'left' ? -1 : 1; ctx.beginPath(); ctx.moveTo(-10 * d, -14); ctx.lineTo(12 * d, 0); ctx.lineTo(-10 * d, 14); ctx.closePath(); fillStroke('#fff'); break; }
    case 'gift': ctx.beginPath(); ctx.rect(-14, -6, 28, 22); fillStroke('#ff5f7e'); ctx.beginPath(); ctx.rect(-16, -12, 32, 8); fillStroke('#ff8fa8'); ctx.fillStyle = '#ffcf3a'; ctx.fillRect(-3, -12, 6, 28); break;
    case 'skull': ctx.beginPath(); ctx.arc(0, -3, 13, 0, Math.PI * 2); fillStroke('#fff3dc'); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-5, -3, 3.5, 0, Math.PI * 2); ctx.arc(5, -3, 3.5, 0, Math.PI * 2); ctx.fill(); break;
    default: ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); fillStroke('#fff');
  }
  ctx.restore();
}
function outline(ctx: CanvasRenderingContext2D, s: string, x: number, y: number) { outlineText(ctx, s, x, y, 18, '#fff', { lw: 4, shadow: false }); }
