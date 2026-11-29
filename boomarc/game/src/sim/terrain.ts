// 픽셀 단위 파괴 지형. 0 빈칸, 1 흙, 2 바위, 3 얼음, 4 금속(잘 안 부서짐), 5 다리
export const EMPTY = 0, DIRT = 1, ROCK = 2, ICE = 3, METAL = 4, BRIDGE = 5;

export interface Rect { x0: number; y0: number; x1: number; y1: number }
export interface Bridge { x0: number; x1: number; y0: number; y1: number; total: number; alive: boolean }

export class Terrain {
  readonly w: number;
  readonly h: number;
  readonly m: Uint8Array;
  readonly scorch: Uint8Array;
  dirty: Rect[] = [];
  bridges: Bridge[] = [];
  removedTotal = 0;

  constructor(w: number, h: number) {
    this.w = w; this.h = h;
    this.m = new Uint8Array(w * h);
    this.scorch = new Uint8Array(w * h);
  }

  get(x: number, y: number): number {
    x |= 0; y |= 0;
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return EMPTY;
    return this.m[y * this.w + x];
  }
  solid(x: number, y: number): boolean { return this.get(x, y) !== EMPTY; }

  set(x: number, y: number, v: number) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return;
    this.m[y * this.w + x] = v;
  }

  markDirty(x0: number, y0: number, x1: number, y1: number) {
    this.dirty.push({ x0: Math.max(0, Math.floor(x0)), y0: Math.max(0, Math.floor(y0)), x1: Math.min(this.w, Math.ceil(x1)), y1: Math.min(this.h, Math.ceil(y1)) });
  }

  /** 원형으로 지형을 지운다. 금속은 반경이 줄어든다. 지운 픽셀 수를 돌려준다 */
  carve(cx: number, cy: number, r: number, scorch = true): number {
    if (!(r > 0) || !Number.isFinite(cx) || !Number.isFinite(cy)) return 0;
    const r2 = r * r, rm = r * 0.45, rm2 = rm * rm;
    const x0 = Math.max(0, Math.floor(cx - r - 14)), x1 = Math.min(this.w - 1, Math.ceil(cx + r + 14));
    const y0 = Math.max(0, Math.floor(cy - r - 14)), y1 = Math.min(this.h - 1, Math.ceil(cy + r + 14));
    let n = 0;
    const sr = r + 12, sr2 = sr * sr;
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, d2 = dx * dx + dy * dy;
        const i = y * this.w + x, v = this.m[i];
        if (d2 <= r2 && v !== EMPTY) {
          if (v === METAL && d2 > rm2) continue;
          this.m[i] = EMPTY; n++;
          if (v === BRIDGE) this.hitBridge(x, y);
        } else if (scorch && d2 <= sr2 && v !== EMPTY) {
          const s = Math.min(255, this.scorch[i] + Math.floor(150 * (1 - (Math.sqrt(d2) - r) / 12)));
          if (s > this.scorch[i]) this.scorch[i] = s;
        }
      }
    }
    this.markDirty(x0, y0, x1 + 1, y1 + 1);
    this.removedTotal += n;
    return n;
  }

  /** 직사각형 지우기(수직 절단, 다리 붕괴) */
  carveRect(x0: number, y0: number, x1: number, y1: number): number {
    x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(this.w - 1, Math.ceil(x1));
    y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(this.h - 1, Math.ceil(y1));
    let n = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * this.w + x; if (this.m[i] !== EMPTY) { if (this.m[i] === BRIDGE) this.hitBridge(x, y); this.m[i] = EMPTY; n++; }
    }
    for (let y = y0; y <= y1; y++) for (const x of [x0 - 3, x0 - 2, x0 - 1, x1 + 1, x1 + 2, x1 + 3]) {
      if (x >= 0 && x < this.w) { const i = y * this.w + x; if (this.m[i]) this.scorch[i] = Math.max(this.scorch[i], 140); }
    }
    this.markDirty(x0 - 4, y0, x1 + 5, y1 + 1);
    this.removedTotal += n;
    return n;
  }

  /** 원형으로 지형을 더한다(얼음 방벽, 흙 둔덕) */
  add(cx: number, cy: number, r: number, mat: number, avoid?: (x: number, y: number) => boolean): number {
    if (!(r > 0) || !Number.isFinite(cx) || !Number.isFinite(cy)) return 0;
    const r2 = r * r;
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(this.w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(this.h - 1, Math.ceil(cy + r));
    let n = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        const i = y * this.w + x;
        if (this.m[i] === EMPTY && !(avoid && avoid(x, y))) { this.m[i] = mat; this.scorch[i] = 0; n++; }
      }
    }
    this.markDirty(x0, y0, x1 + 1, y1 + 1);
    return n;
  }

  private hitBridge(x: number, y: number) {
    for (const b of this.bridges) if (b.alive && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) b.total--;
  }

  /** 많이 깨진 다리는 통째로 무너진다. 무너진 다리 목록을 돌려준다 */
  collapseBridges(): Bridge[] {
    const out: Bridge[] = [];
    for (const b of this.bridges) {
      if (!b.alive) continue;
      const full = (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1);
      if (b.total < full * 0.9) {
        b.alive = false;
        for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
          const i = y * this.w + x; if (this.m[i] === BRIDGE) { this.m[i] = EMPTY; }
        }
        this.markDirty(b.x0, b.y0, b.x1 + 1, b.y1 + 1);
        out.push(b);
      }
    }
    return out;
  }

  /** x에서 위에서부터 처음 단단한 y. 없으면 h */
  surface(x: number, fromY = 0): number {
    x |= 0;
    if (x < 0 || x >= this.w) return this.h;
    for (let y = Math.max(0, fromY | 0); y < this.h; y++) if (this.m[y * this.w + x] !== EMPTY) return y;
    return this.h;
  }

  /** 땅 표면의 법선(튕김 계산용) */
  normal(x: number, y: number): [number, number] {
    let nx = 0, ny = 0;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      if (dx * dx + dy * dy > 16) continue;
      if (this.solid(x + dx, y + dy)) { nx -= dx; ny -= dy; }
    }
    const l = Math.hypot(nx, ny);
    if (l < 1e-6) return [0, -1];
    return [nx / l, ny / l];
  }

  takeDirty(): Rect[] { const d = this.dirty; this.dirty = []; return d; }
}
