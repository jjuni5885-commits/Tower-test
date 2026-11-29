// 아트 바이블 공통 값(렌더러, UI, 제미나이 프롬프트가 모두 같은 값을 쓴다)
export const INK = '#1A1423';
export const INK_RGB = [0x1a, 0x14, 0x23] as const;
export const FONT = '"Baloo 2","Arial Rounded MT Bold","Trebuchet MS","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';

export function hexRgb(h: string): [number, number, number] {
  const s = h.replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgb(r: number, g: number, b: number, a = 1) { return a >= 1 ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${a})`; }
export function shade(h: string, k: number): string {
  const [r, g, b] = hexRgb(h);
  if (k >= 0) return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k);
  return rgb(r * (1 + k), g * (1 + k), b * (1 + k));
}
export function mix(a: string, b: string, t: number) {
  const A = hexRgb(a), B = hexRgb(b);
  return rgb(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}

/** 둥근 사각형 경로 */
export function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 카툰 채우기: 기본색 + 아래쪽 어두운 셀 + 굵은 잉크 외곽선 */
export function celFill(ctx: CanvasRenderingContext2D, path: () => void, base: string, opts: { lw?: number; dark?: string; light?: string; split?: number; y0?: number; y1?: number } = {}) {
  const lw = opts.lw ?? 3;
  path();
  ctx.fillStyle = base;
  ctx.fill();
  if (opts.dark && opts.y0 !== undefined && opts.y1 !== undefined) {
    ctx.save();
    path();
    ctx.clip();
    ctx.fillStyle = opts.dark;
    const sy = opts.y0 + (opts.y1 - opts.y0) * (opts.split ?? 0.58);
    ctx.fillRect(-9999, sy, 19999, 9999);
    if (opts.light) {
      ctx.fillStyle = opts.light;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(-9999, opts.y0, 19999, (opts.y1 - opts.y0) * 0.16);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  path();
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** 외곽선 있는 글자 */
export function outlineText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, opts: { align?: CanvasTextAlign; base?: CanvasTextBaseline; lw?: number; stroke?: string; weight?: number; shadow?: boolean; maxW?: number } = {}) {
  ctx.font = `${opts.weight ?? 800} ${size}px ${FONT}`;
  ctx.textAlign = opts.align ?? 'center';
  ctx.textBaseline = opts.base ?? 'middle';
  ctx.lineJoin = 'round';
  let sx = 1;
  if (opts.maxW) { const w = ctx.measureText(text).width; if (w > opts.maxW) sx = opts.maxW / w; }
  ctx.save();
  ctx.translate(x, y);
  if (sx !== 1) ctx.scale(sx, 1);
  if (opts.shadow !== false) {
    ctx.fillStyle = 'rgba(26,20,35,0.55)';
    ctx.fillText(text, 0, size * 0.09);
  }
  ctx.lineWidth = opts.lw ?? Math.max(3, size * 0.18);
  ctx.strokeStyle = opts.stroke ?? INK;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
