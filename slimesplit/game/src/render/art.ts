// 도형으로 그리는 임시 그림(Gemini 그림이 오기 전). 아트 가이드 색과 모양을 따른다
// 아군: 청록 젤 + 둥근 코어, 적: 주황 젤 + 마름모 코어. 크기 = 몸 크기 + 코어 둘레 굵은 마디 수. 눈 없음
import { T_WALL, T_PIT, T_CAT } from '../sim/rules';

export const COL = {
  bg0: '#0d1018', bg1: '#1a1f2b',
  ally: '#2FE0C8', allyDeep: '#0f6f66', enemy: '#FF7A2F', enemyDeep: '#7a2c0c',
  slate: '#262c3a', slate2: '#2c3343', grid: 'rgba(160,180,220,0.07)',
  metal: '#8a7a5a', metalHi: '#d8c08a', text: '#e8ecf4', dim: '#8b93a7', danger: '#ff4d5e',
};

export function slimeRadius(cell: number, size: number) { return cell * (0.2 + 0.065 * size); }

// 판 칸 하나
export function drawTile(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, c: number, seed: number, time: number) {
  const r = ((seed * 9301 + 49297) % 233280) / 233280;
  ctx.fillStyle = r < 0.5 ? COL.slate : COL.slate2;
  ctx.fillRect(x + 1, y + 1, c - 2, c - 2);
  // 판암 결
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + c * r, y + 3); ctx.lineTo(x + c * (1 - r) * 0.8 + 4, y + c - 3);
  ctx.stroke();
  if (r > 0.82) { // 룬 각인
    ctx.strokeStyle = 'rgba(216,192,138,0.10)';
    ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, c * 0.22, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + c / 2, y + c * 0.22); ctx.lineTo(x + c / 2, y + c * 0.78); ctx.stroke();
  }
  if (t === T_PIT) {
    const g = ctx.createRadialGradient(x + c / 2, y + c / 2, 2, x + c / 2, y + c / 2, c * 0.5);
    g.addColorStop(0, '#000'); g.addColorStop(0.75, '#05070b'); g.addColorStop(1, '#1b2130');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x + 5, y + 5, c - 10, c - 10, c * 0.18); ctx.fill();
    ctx.strokeStyle = COL.metal; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x + 5, y + 5, c - 10, c - 10, c * 0.18); ctx.stroke();
  } else if (t === T_WALL) {
    // 흑요석 기둥
    const cx = x + c / 2, cy = y + c / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(cx + 4, cy + c * 0.3, c * 0.34, c * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10121a';
    ctx.beginPath();
    ctx.moveTo(cx - c * 0.3, cy + c * 0.3); ctx.lineTo(cx - c * 0.26, cy - c * 0.28); ctx.lineTo(cx - c * 0.05, cy - c * 0.42);
    ctx.lineTo(cx + c * 0.24, cy - c * 0.3); ctx.lineTo(cx + c * 0.3, cy + c * 0.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a2f44';
    ctx.beginPath();
    ctx.moveTo(cx - c * 0.26, cy - c * 0.28); ctx.lineTo(cx - c * 0.05, cy - c * 0.42); ctx.lineTo(cx - c * 0.02, cy + c * 0.3); ctx.lineTo(cx - c * 0.3, cy + c * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(150,170,255,0.25)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - c * 0.05, cy - c * 0.42); ctx.lineTo(cx - c * 0.02, cy + c * 0.3); ctx.stroke();
  } else if (t === T_CAT) {
    const cx = x + c / 2, cy = y + c / 2, p = 0.8 + 0.2 * Math.sin(time * 3 + seed);
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, c * 0.45);
    g.addColorStop(0, `rgba(190,140,255,${0.45 * p})`); g.addColorStop(1, 'rgba(190,140,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y, c, c);
    ctx.fillStyle = '#c9a6ff';
    ctx.beginPath(); ctx.moveTo(cx, cy - c * 0.22); ctx.lineTo(cx + c * 0.12, cy); ctx.lineTo(cx, cy + c * 0.22); ctx.lineTo(cx - c * 0.12, cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.moveTo(cx, cy - c * 0.22); ctx.lineTo(cx + c * 0.04, cy - c * 0.02); ctx.lineTo(cx - c * 0.06, cy); ctx.closePath(); ctx.fill();
  }
}

// 슬라임 한 마리. squash: 1이면 둥글게, >1이면 옆으로 퍼짐
export function drawSlime(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, size: number, side: 0 | 1,
  o: { time: number; phase: number; alpha?: number; scale?: number; squash?: number; dim?: boolean; ghost?: boolean }) {
  const a = o.alpha ?? 1;
  if (a <= 0.01) return;
  const R = slimeRadius(cell, size) * (o.scale ?? 1);
  const wob = Math.sin(o.time * 2.6 + o.phase) * 0.035;
  const sq = (o.squash ?? 1) + wob;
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
  const glow = ctx.createRadialGradient(x, y, R * 0.4, x, y, R * 1.6);
  glow.addColorStop(0, side === 0 ? 'rgba(47,224,200,0.25)' : 'rgba(255,122,47,0.25)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, R * 1.6, 0, Math.PI * 2); ctx.fill();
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
  ctx.restore();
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
