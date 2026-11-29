// 지형 렌더러: 마스크에서 픽셀마다 카툰 질감을 만든다(굵은 외곽선, 2단 셀, 좌상단 림 라이트, 파단면 그을음)
import type { Terrain, Rect } from '../sim/terrain';
import { EMPTY, DIRT, ROCK, ICE, METAL, BRIDGE } from '../sim/terrain';
import type { MapDef } from '../data/types';
import { hexRgb, INK_RGB } from './style';

const N = 256;
let noiseA: Float32Array | null = null, noiseB: Float32Array | null = null;
function makeNoise(period: number, seed: number): Float32Array {
  const g = new Float32Array((N / period + 1) ** 2);
  let s = seed;
  for (let i = 0; i < g.length; i++) { s = (s * 1103515245 + 12345) >>> 0; g[i] = (s >>> 8) / 16777216; }
  const out = new Float32Array(N * N), gw = N / period + 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = x / period, fy = y / period, ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const ixw = (ix + 1) % (gw - 1), iyw = (iy + 1) % (gw - 1);
    const a = g[iy * gw + ix], b = g[iy * gw + ixw], c = g[iyw * gw + ix], d = g[iyw * gw + ixw];
    out[y * N + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  }
  return out;
}
function hash(x: number, y: number): number { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h & 0xffff) / 65536; }

export interface TexData { w: number; h: number; d: Uint8ClampedArray }
const texCache = new Map<HTMLImageElement, TexData>();
/** 제미나이 지형 질감 그림을 픽셀 배열로(한 번만) */
export function texFromImage(img: HTMLImageElement | null): TexData | null {
  if (!img) return null;
  const hit = texCache.get(img); if (hit) return hit;
  try {
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0);
    const t = { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
    texCache.set(img, t); return t;
  } catch { return null; }
}

export class TerrainRenderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  img: ImageData;
  private pal: Record<string, [number, number, number]>;
  private gain: number;
  constructor(private t: Terrain, map: MapDef, private tex: TexData | null = null) {
    this.gain = map.texGain ?? 1;
    if (!noiseA) { noiseA = makeNoise(32, 7); noiseB = makeNoise(8, 99); }
    this.canvas = document.createElement('canvas');
    this.canvas.width = t.w; this.canvas.height = t.h;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;
    this.img = this.ctx.createImageData(t.w, t.h);
    const g = map.ground;
    this.pal = {
      top: hexRgb(g.top), top2: hexRgb(g.top2), dirt: hexRgb(g.dirt), dirt2: hexRgb(g.dirt2), deep: hexRgb(g.deep), rock: hexRgb(g.rock), speck: hexRgb(g.speck),
      ice: hexRgb('#cfefff'), ice2: hexRgb('#8fd0f4'), metal: hexRgb('#8d93a6'), metal2: hexRgb('#666c80'), bridge: hexRgb('#c98a4a'), bridge2: hexRgb('#8e5a2e'),
      soot: hexRgb('#2a1c22'),
    };
    if (map.id === 'magma' || map.id === 'citadel') this.pal.ice = hexRgb('#cfefff');
  }

  /** 바뀐 영역만 다시 칠한다 */
  update() {
    const rects = this.t.takeDirty();
    if (!rects.length) return;
    // 겹치는 영역을 크게 하나로 합치지 않고, 각자 처리(작아서 빠름)
    for (const r of rects) this.paint(r);
  }

  private paint(r: Rect) {
    const t = this.t, W = t.w, H = t.h, m = t.m, sc = t.scorch, d = this.img.data, P = this.pal;
    const x0 = Math.max(0, r.x0 - 3), x1 = Math.min(W, r.x1 + 3), y0 = Math.max(0, r.y0 - 3), y1 = Math.min(H, r.y1 + 3);
    const nA = noiseA!, nB = noiseB!;
    for (let x = x0; x < x1; x++) {
      // 위쪽 빈칸에서부터의 깊이(표면 띠 계산)
      let depth = 0;
      for (let yy = Math.max(0, y0 - 200); yy < y0; yy++) depth = m[yy * W + x] ? depth + 1 : 0;
      for (let y = y0; y < y1; y++) {
        const i = y * W + x, v = m[i], o = i * 4;
        if (v === EMPTY) { depth = 0; d[o + 3] = 0; continue; }
        depth++;
        // 외곽선: 2px 안에 빈칸
        const e1 = (x > 0 && !m[i - 1]) || (x < W - 1 && !m[i + 1]) || (y > 0 && !m[i - W]) || (y < H - 1 && !m[i + W]);
        const e2 = !e1 && ((x > 1 && !m[i - 2]) || (x < W - 2 && !m[i + 2]) || (y > 1 && !m[i - 2 * W]) || (y < H - 2 && !m[i + 2 * W]) || (x > 0 && y > 0 && !m[i - W - 1]) || (x < W - 1 && y > 0 && !m[i - W + 1]));
        const nx = x & 255, ny = y & 255;
        const lo = nA[ny * N + nx], hi = nB[ny * N + nx];
        let c: [number, number, number];
        // 바닥 아래쪽 외곽은 얇게(아래 경계 y=H에서 선이 생기지 않게)
        if (e1 || e2) {
          c = INK_RGB as unknown as [number, number, number];
          d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
          continue;
        }
        // 좌상단 림 라이트: 왼쪽 위 3~4px에 빈칸이면 밝게
        const rim = (y > 3 && x > 3 && !m[i - 3 * W - 3]) || (y > 3 && !m[i - 3 * W]);
        // 풀 띠 아래 경계를 들쭉날쭉하게(풀잎이 흙으로 늘어진 모양)
        const blade = hash(x >> 1, 7) ; const topBand = 9 + lo * 10 + (blade > 0.7 ? (blade - 0.7) * 22 : 0);
        switch (v) {
          case ICE: {
            const stripe = ((x + y * 0.6) % 46) < 5;
            c = rim || stripe ? [240, 252, 255] : hi > 0.62 ? P.ice2 : P.ice;
            if (depth > 60) c = [c[0] * 0.85, c[1] * 0.9, c[2] * 0.95];
            break;
          }
          case METAL: {
            const px = x % 48, py = y % 36;
            const seam = px < 2 || py < 2;
            const rivet = (px === 6 || px === 41) && (py === 6 || py === 29);
            c = seam ? [58, 60, 74] : rivet ? [200, 206, 220] : rim ? [196, 202, 218] : lo > 0.55 ? P.metal2 : P.metal;
            break;
          }
          case BRIDGE: {
            const plank = x % 22 < 2;
            c = plank ? [90, 52, 30] : rim ? [236, 178, 110] : y % 16 > 10 ? P.bridge2 : P.bridge;
            break;
          }
          case ROCK: {
            if (this.tex) {
              const T = this.tex, pw = T.w * 2, ph = T.h * 2;
              let u = (x + 97) % pw, w2 = (y + 53) % ph; if (u >= T.w) u = pw - 1 - u; if (w2 >= T.h) w2 = ph - 1 - w2;
              const q = (w2 * T.w + u) * 4, k = rim ? 1.15 : 0.7;
              const gr = (T.d[q] + T.d[q + 1] + T.d[q + 2]) / 3;
              c = [Math.min(255, (T.d[q] * 0.5 + gr * 0.5) * k + (P.rock[0] - 128) * 0.3), Math.min(255, (T.d[q + 1] * 0.5 + gr * 0.5) * k + (P.rock[1] - 128) * 0.3), Math.min(255, (T.d[q + 2] * 0.5 + gr * 0.5) * k + (P.rock[2] - 128) * 0.3)];
              break;
            }
            const crack = Math.abs(lo - 0.5) < 0.012 || (hi > 0.86 && lo > 0.5);
            c = crack ? [P.rock[0] * 0.55, P.rock[1] * 0.55, P.rock[2] * 0.55] : rim ? [Math.min(255, P.rock[0] * 1.3 + 20), Math.min(255, P.rock[1] * 1.3 + 20), Math.min(255, P.rock[2] * 1.3 + 20)] : lo > 0.52 ? [P.rock[0] * 0.82, P.rock[1] * 0.82, P.rock[2] * 0.82] : P.rock;
            break;
          }
          default: {
            if (depth <= topBand) {
              // 표면 띠(풀, 눈, 모래): 아래 경계에 셀 그림자 한 줄
              if (depth > topBand - 2.5) c = [P.top2[0] * 0.7, P.top2[1] * 0.7, P.top2[2] * 0.7];
              else c = rim ? [Math.min(255, P.top[0] + 45), Math.min(255, P.top[1] + 45), Math.min(255, P.top[2] + 45)] : hi > 0.66 ? P.top2 : P.top;
            } else if (this.tex) {
              // 질감 그림(거울 반복이라 이음매 없음), 깊을수록 어둡게
              const T = this.tex, pw = T.w * 2, ph = T.h * 2;
              let u = x % pw, w2 = y % ph; if (u >= T.w) u = pw - 1 - u; if (w2 >= T.h) w2 = ph - 1 - w2;
              const q = (w2 * T.w + u) * 4;
              const k = (depth > 170 ? 0.72 : 1 - Math.min(1, depth / 170) * 0.22) * this.gain;
              c = [Math.min(255, T.d[q] * k), Math.min(255, T.d[q + 1] * k), Math.min(255, T.d[q + 2] * k)];
              if (rim) c = [Math.min(255, c[0] * 1.2 + 14), Math.min(255, c[1] * 1.2 + 14), Math.min(255, c[2] * 1.2 + 14)];
            } else if (depth > 170) {
              c = lo > 0.5 ? P.deep : [P.deep[0] * 0.85, P.deep[1] * 0.85, P.deep[2] * 0.85];
            } else {
              const band = lo + (depth / 170) * 0.35;
              c = band > 0.62 ? P.dirt2 : P.dirt;
              if (rim) c = [Math.min(255, c[0] * 1.18 + 12), Math.min(255, c[1] * 1.18 + 12), Math.min(255, c[2] * 1.18 + 12)];
              const sp = hash(x >> 2, y >> 2);
              if (sp > 0.985) c = P.speck;
              else if (sp < 0.008) c = P.rock;
            }
          }
        }
        let r0 = c[0], g0 = c[1], b0 = c[2];
        // 파단면 그을음
        const s = sc[i];
        if (s) { const k = (s / 255) * 0.78; r0 += (P.soot[0] - r0) * k; g0 += (P.soot[1] - g0) * k; b0 += (P.soot[2] - b0) * k; }
        d[o] = r0; d[o + 1] = g0; d[o + 2] = b0; d[o + 3] = 255;
      }
    }
    this.ctx.putImageData(this.img, 0, 0, x0, y0, x1 - x0, y1 - y0);
  }
}
