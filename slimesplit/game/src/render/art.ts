// 그림: 슬라임 몸은 Gemini 그림, 판과 마디와 효과는 코드. 아트 가이드 색과 모양을 따른다
// 아군: 청록 젤 + 둥근 코어, 적: 주황 젤 + 마름모 코어. 크기 = 몸 크기 + 코어 둘레 굵은 마디 수. 눈 없음
import { T_WALL, T_PIT, T_CAT } from '../sim/rules';
import { SPRITES } from './sprites_data';

// Gemini 그림(몸, 코어). 마디는 코드로 그린다. 그림이 안 읽히면 도형으로 그린다
type Spr = { img: HTMLImageElement; white: HTMLCanvasElement | null; w: number; h: number };
const SPR: Spr[] = typeof Image === 'undefined' ? [] : SPRITES.map((d) => {
  const img = new Image(); const o: Spr = { img, white: null, w: d.w, h: d.h };
  img.onload = () => { // 맞을 때 번쩍일 흰 실루엣
    const c = document.createElement('canvas'); c.width = d.w; c.height = d.h;
    const x = c.getContext('2d')!; x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, d.w, d.h);
    o.white = c;
  };
  img.src = d.src; return o;
});

export const COL = {
  bg0: '#0d1018', bg1: '#1a1f2b',
  ally: '#2FE0C8', allyDeep: '#0f6f66', enemy: '#FF7A2F', enemyDeep: '#7a2c0c',
  slate: '#262c3a', slate2: '#2c3343', grid: 'rgba(160,180,220,0.07)',
  metal: '#8a7a5a', metalHi: '#d8c08a', text: '#e8ecf4', dim: '#8b93a7', danger: '#ff4d5e',
};

export function slimeRadius(cell: number, size: number) { return cell * (0.225 + 0.06 * size); }

// 제목, 단추용 글꼴(없는 글자와 글꼴을 못 읽은 때는 기기 글꼴)
export const HF = (px: number) => `${Math.round(px)}px SSD, system-ui, sans-serif`;

// 판 색(퍼즐 10판마다, 섬 2개마다 바뀜): [밝은 칸, 어두운 칸, 줄눈, 룬 빛]
export const THEMES: [string, string, string, string][] = [
  ['#343d55', '#2b3348', '#0b0e16', '216,192,138'],
  ['#2c4a4a', '#243d40', '#081214', '140,230,200'],
  ['#41365c', '#362d4e', '#0d0a16', '200,160,255'],
  ['#523a36', '#44302e', '#140b0a', '255,180,120'],
  ['#2c4468', '#253a5a', '#080e18', '150,200,255'],
];
let theme = 0;
export function setTheme(i: number) { theme = ((i % THEMES.length) + THEMES.length) % THEMES.length; }

// 글꼴을 다 읽으면 번호가 오른다(글자를 미리 그려 둔 그림을 다시 그리게)
export let fontEpoch = 0;
export function bumpFont() { fontEpoch++; }

// 판 칸 하나 = 안 움직이는 부분(drawTileBase, 한 번 그려 두고 씀) + 움직이는 부분(drawTileLive, 매 화면)
export function drawTile(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, c: number, seed: number, time: number) {
  drawTileBase(ctx, t, x, y, c, seed); drawTileLive(ctx, t, x, y, c, seed, time);
}
export function drawTileLive(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, c: number, seed: number, time: number) {
  if (t === T_PIT) {
    // 빨려 드는 소용돌이
    ctx.save(); ctx.beginPath(); ctx.rect(x + 8, y + 8, c - 16, c - 16); ctx.clip();
    ctx.strokeStyle = 'rgba(170,130,255,0.30)'; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let j = 0; j <= 16; j++) { const tt = j / 16, an = time * 1.6 + k * 2.1 + tt * 5, rr = c * 0.42 * (1 - tt); const px = x + c / 2 + Math.cos(an) * rr, py = y + c / 2 + Math.sin(an) * rr * 0.8; if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke();
    }
    ctx.restore();
  } else if (t === T_CAT) {
    const cx = x + c / 2, cy = y + c / 2, p = 0.8 + 0.2 * Math.sin(time * 3 + seed);
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, c * 0.45);
    g.addColorStop(0, `rgba(190,140,255,${0.45 * p})`); g.addColorStop(1, 'rgba(190,140,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y, c, c);
    const bob = Math.sin(time * 2.2 + seed) * c * 0.025;
    ctx.fillStyle = '#c9a6ff';
    ctx.beginPath(); ctx.moveTo(cx, cy - c * 0.22 + bob); ctx.lineTo(cx + c * 0.12, cy + bob); ctx.lineTo(cx, cy + c * 0.22 + bob); ctx.lineTo(cx - c * 0.12, cy + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.moveTo(cx, cy - c * 0.22 + bob); ctx.lineTo(cx + c * 0.04, cy - c * 0.02 + bob); ctx.lineTo(cx - c * 0.06, cy + bob); ctx.closePath(); ctx.fill();
  }
}
export function drawTileBase(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, c: number, seed: number) {
  const r = ((seed * 9301 + 49297) % 233280) / 233280;
  const T = THEMES[theme], odd = (Math.round(x / c) + Math.round(y / c)) % 2 === 0;
  // 돌 타일: 줄눈 위에 살짝 둥근 판, 왼쪽 위가 밝고 오른쪽 아래가 어둡다
  ctx.fillStyle = T[2]; ctx.fillRect(x, y, c, c);
  ctx.fillStyle = odd ? T[0] : T[1];
  ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, c - 3, c - 3, c * 0.07); ctx.fill();
  const sg = ctx.createLinearGradient(x, y, x + c, y + c);
  sg.addColorStop(0, 'rgba(255,255,255,0.10)'); sg.addColorStop(0.5, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, c - 3, c - 3, c * 0.07); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 3, y + c - 5); ctx.lineTo(x + 3, y + 3); ctx.lineTo(x + c - 5, y + 3); ctx.stroke();
  // 돌 결
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + c * (0.15 + r * 0.7), y + 4); ctx.lineTo(x + c * (0.3 + (1 - r) * 0.5), y + c * 0.5); ctx.lineTo(x + c * (0.1 + r * 0.6), y + c - 4); ctx.stroke();
  if (r > 0.8 && t === 0) { // 룬 각인(가끔)
    ctx.strokeStyle = `rgba(${T[3]},0.18)`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, c * 0.22, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + c / 2, y + c * 0.22); ctx.lineTo(x + c / 2, y + c * 0.78); ctx.moveTo(x + c * 0.36, y + c * 0.4); ctx.lineTo(x + c * 0.64, y + c * 0.6); ctx.stroke();
  }
  if (t === T_PIT) {
    const g = ctx.createRadialGradient(x + c / 2, y + c / 2, 2, x + c / 2, y + c / 2, c * 0.5);
    g.addColorStop(0, '#000'); g.addColorStop(0.75, '#05070b'); g.addColorStop(1, '#1b2130');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x + 5, y + 5, c - 10, c - 10, c * 0.18); ctx.fill();
    ctx.save(); ctx.shadowColor = 'rgba(160,110,255,0.9)'; ctx.shadowBlur = 11;
    ctx.strokeStyle = COL.metalHi; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x + 5, y + 5, c - 10, c - 10, c * 0.18); ctx.stroke(); ctx.restore();
  } else if (t === T_WALL) {
    // 흑요석 기둥(왼쪽 면이 빛을 받음)
    const cx = x + c / 2, cy = y + c / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(cx + 5, cy + c * 0.31, c * 0.38, c * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    const P = (ax: number, ay: number) => [cx + c * ax, cy + c * ay] as const;
    const poly = (pts: (readonly [number, number])[], fill: string | CanvasGradient) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill(); };
    const bl = P(-0.33, 0.32), br = P(0.33, 0.32), tl = P(-0.27, -0.26), tm = P(-0.04, -0.44), tr = P(0.26, -0.3), bm = P(-0.02, 0.36);
    const g1 = ctx.createLinearGradient(cx, cy - c * 0.4, cx, cy + c * 0.36); g1.addColorStop(0, '#2a3048'); g1.addColorStop(1, '#0c0e16');
    poly([bm, tm, tr, br], g1);
    const g2 = ctx.createLinearGradient(cx - c * 0.3, cy - c * 0.4, cx, cy + c * 0.36); g2.addColorStop(0, '#6a76a8'); g2.addColorStop(1, '#2b3150');
    poly([bl, tl, tm, bm], g2);
    ctx.strokeStyle = 'rgba(190,205,255,0.75)'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(tl[0], tl[1]); ctx.lineTo(tm[0], tm[1]); ctx.lineTo(tr[0], tr[1]); ctx.moveTo(tm[0], tm[1]); ctx.lineTo(bm[0], bm[1]); ctx.stroke();
    ctx.strokeStyle = 'rgba(5,6,10,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); [bl, tl, tm, tr, br, bm].forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.stroke();
  }
}

// 슬라임 한 마리. squash: 1이면 둥글게, >1이면 옆으로 퍼짐
export function drawSlime(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, size: number, side: 0 | 1,
  o: { time: number; phase: number; alpha?: number; scale?: number; squash?: number; dim?: boolean; ghost?: boolean; flash?: number }) {
  const a = o.alpha ?? 1;
  if (a <= 0.01) return;
  const R = slimeRadius(cell, size) * (o.scale ?? 1);
  const wob = Math.sin(o.time * 2.6 + o.phase) * 0.045;
  // 가만히 있어도 살아 있게: 숨쉬듯 출렁, 몇 초마다 한 번씩 부르르
  const per = 4.2 + (Math.abs(o.phase) % 1.9), jt = (o.time + Math.abs(o.phase) * 0.77) % per;
  const jig = jt < 0.9 ? 0.1 * Math.exp(-4.5 * jt) * Math.sin(19 * jt) : 0;
  const sq = Math.max(0.74, Math.min(1.36, (o.squash ?? 1) + wob + jig));
  const rx = R * sq, ry = R / sq;
  const base = side === 0 ? COL.ally : COL.enemy, deep = side === 0 ? COL.allyDeep : COL.enemyDeep;
  ctx.save();
  ctx.globalAlpha = a * (o.dim ? 0.55 : 1);
  if (o.ghost) {
    ctx.setLineDash([5, 5]); ctx.strokeStyle = base; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore(); return;
  }
  // 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x + 2, y + ry * 0.85, rx * 0.9, ry * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  // 바깥 빛
  const pulse = 0.85 + 0.15 * Math.sin(o.time * 2.2 + o.phase);
  const glow = ctx.createRadialGradient(x, y, R * 0.3, x, y, R * 1.9);
  glow.addColorStop(0, side === 0 ? `rgba(47,224,200,${0.32 * pulse})` : `rgba(255,122,47,${0.32 * pulse})`); glow.addColorStop(1, 'rgba(0,0,0,0)');
  const gco = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, R * 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = gco;
  const sp = SPR[side * 4 + Math.max(1, Math.min(4, Math.round(size))) - 1];
  if (sp && sp.img.complete && sp.img.naturalWidth) { drawSprite(ctx, sp, x, y, R, sq, side, size, cell, a, o); return; }
  // 적: 몸 둘레 결정 돌기
  if (side === 1) {
    ctx.fillStyle = deep;
    const n = 5 + size;
    for (let i = 0; i < n; i++) {
      const an = (i / n) * Math.PI * 2 + o.phase * 0.3 + Math.sin(o.time * 1.5 + i) * 0.04;
      const r0 = Math.min(rx, ry) * 0.85, r1 = R * (1.16 + 0.06 * (i % 2));
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(an - 0.22) * rx * 0.9, y + Math.sin(an - 0.22) * ry * 0.9);
      ctx.lineTo(x + Math.cos(an) * r1 * (rx / R), y + Math.sin(an) * r1 * (ry / R));
      ctx.lineTo(x + Math.cos(an + 0.22) * rx * 0.9, y + Math.sin(an + 0.22) * ry * 0.9);
      ctx.closePath(); ctx.fill();
      void r0;
    }
  }
  // 젤 몸
  const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, R * 0.1, x, y, R * 1.05);
  g.addColorStop(0, base); g.addColorStop(0.65, deep); g.addColorStop(1, 'rgba(5,8,12,0.9)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = base; ctx.globalAlpha = a * 0.55; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = a * (o.dim ? 0.55 : 1);
  // 코어
  const cr = R * 0.34, cy = y + ry * 0.05;
  const cg = ctx.createRadialGradient(x, cy, 0, x, cy, cr * 2.2);
  cg.addColorStop(0, '#fff'); cg.addColorStop(0.35, base); cg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, cy, cr * 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  if (side === 0) ctx.arc(x, cy, cr * 0.55, 0, Math.PI * 2);
  else { ctx.moveTo(x, cy - cr * 0.75); ctx.lineTo(x + cr * 0.55, cy); ctx.lineTo(x, cy + cr * 0.75); ctx.lineTo(x - cr * 0.55, cy); ctx.closePath(); }
  ctx.fill();
  // 크기 마디(코어 둘레 굵은 호 1~4개)
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2.5, cell * 0.035); ctx.lineCap = 'round';
  const ring = cr * 1.35, gap = 0.35;
  for (let i = 0; i < size; i++) {
    const a0 = -Math.PI / 2 + (i * Math.PI * 2) / 4 + gap / 2, a1 = a0 + (Math.PI * 2) / 4 - gap;
    ctx.beginPath(); ctx.arc(x, cy, ring, a0, a1); ctx.stroke();
  }
  // 왼쪽 위 림라이트
  ctx.globalAlpha = a * 0.7;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1.5, R * 0.08);
  ctx.beginPath(); ctx.ellipse(x, y, rx * 0.82, ry * 0.82, 0, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
  // 유리 같은 반짝임
  ctx.globalAlpha = a * 0.55; ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(x - rx * 0.42, y - ry * 0.5, rx * 0.16, ry * 0.08, -0.6, 0, Math.PI * 2); ctx.fill();
  // 맞은 순간 하얗게
  if (o.flash && o.flash > 0) {
    ctx.globalAlpha = a * o.flash * 0.85; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(x, y, rx * 1.02, ry * 1.02, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSprite(ctx: CanvasRenderingContext2D, sp: Spr, x: number, y: number, R: number, sq: number, side: 0 | 1, size: number, cell: number, a: number,
  o: { time: number; phase: number; flash?: number; dim?: boolean }) {
  const w = R * 2.45, h = (w * sp.h) / sp.w, base = y + h * 0.45;
  ctx.save();
  // 바닥을 기준으로 늘어나고 찌그러짐
  ctx.translate(x, base); ctx.scale(sq, 1 / sq); ctx.translate(-x, -base);
  ctx.drawImage(sp.img, x - w / 2, base - h, w, h);
  if (o.flash && o.flash > 0 && sp.white) { ctx.globalAlpha = a * o.flash * 0.9; ctx.drawImage(sp.white, x - w / 2, base - h, w, h); ctx.globalAlpha = a * (o.dim ? 0.55 : 1); }
  // 코어 빛과 크기 마디(코드)
  const cy = base - h * (side === 0 ? 0.5 : 0.53), cr = R * 0.34;
  const gco = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter';
  const cg = ctx.createRadialGradient(x, cy, 0, x, cy, cr * 2);
  cg.addColorStop(0, `rgba(255,255,255,${0.35 + 0.15 * Math.sin(o.time * 3 + o.phase)})`); cg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, cy, cr * 2, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = gco;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2.5, cell * 0.04); ctx.lineCap = 'round';
  ctx.shadowColor = side === 0 ? COL.ally : COL.enemy; ctx.shadowBlur = 8;
  const ring = cr * 1.62, gap = 0.4;
  for (let i = 0; i < Math.round(size); i++) {
    const a0 = -Math.PI / 2 + (i * Math.PI * 2) / 4 + gap / 2, a1 = a0 + (Math.PI * 2) / 4 - gap;
    ctx.beginPath(); ctx.arc(x, cy, ring, a0, a1); ctx.stroke();
  }
  ctx.restore();
  ctx.restore(); // drawSlime의 save
}

export function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, w: number, dash = false) {
  const ang = Math.atan2(y1 - y0, x1 - x0), h = w * 3.2;
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash([w * 2, w * 2]);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(ang) * h * 0.8, y1 - Math.sin(ang) * h * 0.8); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(ang - 0.45) * h, y1 - Math.sin(ang - 0.45) * h);
  ctx.lineTo(x1 - Math.cos(ang + 0.45) * h, y1 - Math.sin(ang + 0.45) * h);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// 손가락 힌트(튜토리얼)
export function drawHand(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number) {
  const b = Math.sin(time * 5) * s * 0.12;
  ctx.save();
  ctx.translate(x + s * 0.15, y + s * 0.2 + b);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-s * 0.08, -s * 0.3, s * 0.16, s * 0.42, s * 0.08);
  ctx.roundRect(-s * 0.08, 0, s * 0.42, s * 0.36, s * 0.12);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
