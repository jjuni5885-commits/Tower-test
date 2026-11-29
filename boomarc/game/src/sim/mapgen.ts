import { Rng } from '../core/rng';
import { Terrain, DIRT, ROCK, ICE, METAL, BRIDGE } from './terrain';
import type { MapDef } from '../data/types';

export interface GenResult {
  t: Terrain;
  spawns: number[];          // 탱크가 설 수 있는 x 후보(왼쪽부터)
  hazardY: number;           // 이 아래는 위험(용암, 물, 산성) 또는 허공
  updrafts: { x: number; w: number }[];
  emp: { y: number; h: number }[];
  spores: { x: number; y: number; r: number }[];
  hill: { x: number; w: number } | null;
  turretXs: number[];
  cacheXs: number[];
}

export const WORLD_W = 2000, WORLD_H = 1000;

/** 1차원 부드러운 잡음(높이 굴곡) */
function noise1(rng: Rng, n: number, oct: number[]): Float32Array {
  const out = new Float32Array(n);
  for (const [i, period] of oct.entries()) {
    const amp = 1 / (i + 1) ** 1.3;
    const pts = Math.ceil(n / period) + 2, v = Array.from({ length: pts }, () => rng.range(-1, 1));
    for (let x = 0; x < n; x++) {
      const f = x / period, k = Math.floor(f), t = f - k, s = t * t * (3 - 2 * t);
      out[x] += (v[k] * (1 - s) + v[k + 1] * s) * amp;
    }
  }
  return out;
}

function fillColumn(t: Terrain, x: number, top: number, bottom: number, mat = DIRT, rockBelow = 9999) {
  for (let y = Math.max(0, Math.floor(top)); y < Math.min(t.h, bottom); y++) t.set(x, y, y > rockBelow ? ROCK : mat);
}

function blob(t: Terrain, rng: Rng, cx: number, cy: number, w: number, hTop: number, hBot: number, mat = DIRT) {
  // 떠 있는 섬: 위는 완만한 굴곡, 아래는 뾰족하게 좁아짐
  const nz = noise1(rng, Math.ceil(w) + 2, [70, 23]);
  for (let i = 0; i < w; i++) {
    const x = Math.floor(cx - w / 2 + i), u = (i / w) * 2 - 1;
    const top = cy - hTop * Math.sqrt(Math.max(0, 1 - u ** 6)) - nz[i] * 10;
    const bot = cy + hBot * Math.pow(Math.max(0, 1 - u * u), 1.6) + nz[i] * 14;
    if (bot - top < 4) continue;
    fillColumn(t, x, top, bot, mat, top + 70);
  }
}

export function generate(map: MapDef, seed: number): GenResult {
  const rng = new Rng(seed);
  const W = WORLD_W, H = WORLD_H;
  const t = new Terrain(W, H);
  const r: GenResult = { t, spawns: [], hazardY: H - 60, updrafts: [], emp: [], spores: [], hill: null, turretXs: [], cacheXs: [] };
  const heights = (base: number, amp: number, oct = [420, 160, 55]) => { const nz = noise1(rng, W, oct); return Array.from(nz, (v) => base + v * amp); };
  const ground = (hs: number[], mat = DIRT, rockDepth = 90) => { for (let x = 0; x < W; x++) fillColumn(t, x, hs[x], H, mat, hs[x] + rockDepth); };

  switch (map.gen) {
    case 'islands': {
      r.hazardY = H + 40;
      const n = rng.int(5, 6);
      for (let i = 0; i < n; i++) {
        const cx = 170 + (i * (W - 340)) / (n - 1) + rng.range(-40, 40);
        const cy = rng.range(520, 700) - (i % 2) * 70;
        const w = rng.range(260, 360);
        blob(t, rng, cx, cy, w, rng.range(24, 44), rng.range(150, 230));
        r.spawns.push(cx + rng.range(-w * 0.15, w * 0.15));
      }
      // 작은 디딤 섬
      for (let i = 0; i < 4; i++) blob(t, rng, rng.range(200, W - 200), rng.range(300, 420), rng.range(90, 140), 16, 60);
      break;
    }
    case 'canyon': {
      r.hazardY = H - 90;
      const hs = heights(560, 120);
      for (let x = 0; x < W; x++) {
        const u = x / W, valley = Math.exp(-(((u - 0.5) / 0.14) ** 2)) * 330 + Math.exp(-(((u - 0.22) / 0.05) ** 2)) * 140 + Math.exp(-(((u - 0.78) / 0.05) ** 2)) * 140;
        hs[x] += valley;
      }
      ground(hs, DIRT, 60);
      // 돌 아치 다리
      const ax = W / 2;
      for (let x = ax - 170; x < ax + 170; x++) {
        const u = (x - ax) / 170, top = 470 + u * u * 70, th = 34 + u * u * 40;
        fillColumn(t, x, top, top + th, ROCK);
      }
      r.updrafts.push({ x: W * 0.22 - 50, w: 100 }, { x: W * 0.5 - 80, w: 160 }, { x: W * 0.78 - 50, w: 100 });
      r.spawns = [W * 0.08, W * 0.33, W * 0.5, W * 0.67, W * 0.92, W * 0.15, W * 0.85];
      r.hill = { x: W * 0.5 - 90, w: 180 };
      break;
    }
    case 'glacier': {
      r.hazardY = H - 110;
      const hs = heights(600, 140);
      for (let x = 0; x < W; x++) { const u = x / W; hs[x] += Math.exp(-(((u - 0.36) / 0.06) ** 2)) * 380 + Math.exp(-(((u - 0.64) / 0.06) ** 2)) * 380; }
      for (let x = 0; x < W; x++) {
        for (let y = Math.max(0, Math.floor(hs[x])); y < H; y++) t.set(x, y, y < hs[x] + 26 ? ICE : y > hs[x] + 130 ? ROCK : DIRT);
      }
      // 다리 두 개
      for (const cxu of [0.36, 0.64]) {
        const cx = W * cxu, x0 = Math.floor(cx - 110), x1 = Math.floor(cx + 110);
        const y0 = Math.floor(Math.min(hs[x0], hs[x1]) - 2);
        for (let x = x0; x <= x1; x++) for (let y = y0; y < y0 + 16; y++) if (!t.solid(x, y)) t.set(x, y, BRIDGE);
        let total = 0; for (let x = x0; x <= x1; x++) for (let y = y0; y < y0 + 16; y++) if (t.get(x, y) === BRIDGE) total++;
        t.bridges.push({ x0, x1, y0, y1: y0 + 15, total, alive: true });
      }
      r.spawns = [W * 0.07, W * 0.5, W * 0.93, W * 0.2, W * 0.8, W * 0.43, W * 0.57];
      r.hill = { x: W * 0.5 - 100, w: 200 };
      break;
    }
    case 'city': {
      r.hazardY = H - 70;
      for (let x = 0; x < W; x++) fillColumn(t, x, H - 150 + Math.sin(x / 90) * 10, H, DIRT, H - 100);
      let x = 30;
      while (x < W - 60) {
        const bw = rng.int(120, 210), bh = rng.int(180, 470), top = H - 150 - bh;
        for (let i = 0; i < bw; i++) for (let y = top; y < H - 140; y++) {
          const edge = i < 6 || i > bw - 7 || (y - top) % 70 < 8;
          t.set(x + i, y, edge ? METAL : ROCK);
        }
        // 창문 구멍(작은 실내 공간)
        for (let fy = top + 24; fy < H - 170; fy += 70) for (let wx = x + 22; wx < x + bw - 40; wx += 52) t.carveRect(wx, fy, wx + 22, fy + 28);
        r.spawns.push(x + bw / 2);
        x += bw + rng.int(50, 110);
      }
      r.emp.push({ y: 260, h: 40 }, { y: 520, h: 30 });
      r.hill = { x: r.spawns[Math.floor(r.spawns.length / 2)] - 70, w: 140 };
      break;
    }
    case 'ruins': {
      r.hazardY = H + 40;
      const hs = heights(640, 110, [380, 140, 45]);
      for (let x = 0; x < W; x++) { const u = x / W; hs[x] += Math.exp(-(((u - 0.5) / 0.09) ** 2)) * 420; }
      ground(hs, DIRT, 110);
      // 낭떠러지(가운데 깊은 틈)
      t.carveRect(W / 2 - 40, 0, W / 2 + 40, H);
      for (let i = 0; i < 6; i++) {
        const px = rng.range(140, W - 140), pw = rng.range(36, 60), ph = rng.range(140, 260);
        if (Math.abs(px - W / 2) < 120) continue;
        const base = t.surface(Math.floor(px));
        for (let xx = px - pw / 2; xx < px + pw / 2; xx++) for (let y = base - ph; y < base + 10; y++) t.set(Math.floor(xx), Math.floor(y), ROCK);
        for (let xx = px - pw / 2 - 12; xx < px + pw / 2 + 12; xx++) for (let y = base - ph - 18; y < base - ph; y++) t.set(Math.floor(xx), Math.floor(y), ROCK);
      }
      r.spawns = [W * 0.07, W * 0.3, W * 0.7, W * 0.93, W * 0.18, W * 0.82, W * 0.4, W * 0.6];
      r.hill = { x: W * 0.3 - 80, w: 160 };
      break;
    }
    case 'swamp': {
      r.hazardY = H - 120;
      const hs = heights(690, 120, [300, 110, 40]);
      ground(hs, DIRT, 140);
      // 둥근 나무 둔덕
      for (let i = 0; i < 5; i++) { const cx = rng.range(150, W - 150); t.add(cx, t.surface(Math.floor(cx)) + 20, rng.range(60, 100), DIRT); }
      for (let i = 0; i < 4; i++) r.spores.push({ x: rng.range(250, W - 250), y: rng.range(450, 620), r: rng.range(90, 130) });
      r.spawns = [W * 0.08, W * 0.92, W * 0.3, W * 0.7, W * 0.5, W * 0.2, W * 0.8];
      r.hill = { x: W * 0.5 - 90, w: 180 };
      break;
    }
    case 'station': {
      r.hazardY = H + 40;
      const decks = [[0.02, 0.3, 640], [0.36, 0.64, 560], [0.7, 0.98, 640], [0.2, 0.46, 380], [0.54, 0.8, 380]];
      for (const [a, b, y] of decks) {
        for (let x = Math.floor(W * a); x < W * b; x++) for (let yy = y; yy < y + 70; yy++) t.set(x, yy, yy < y + 10 || yy > y + 60 ? METAL : ROCK);
        r.spawns.push(W * (a + b) / 2);
      }
      // 아래 큰 덮개(뚫으면 우주)
      for (let x = 0; x < W; x++) for (let y = 860; y < 900; y++) t.set(x, y, ROCK);
      r.hill = { x: W * 0.5 - 90, w: 180 };
      break;
    }
    case 'citadel': {
      r.hazardY = H - 80;
      const hs = heights(700, 50);
      ground(hs, DIRT, 60);
      // 오른쪽으로 갈수록 높아지는 성벽 3층
      const steps = [[0.55, 0.7, 560], [0.68, 0.84, 440], [0.82, 1.0, 330]];
      for (const [a, b, top] of steps) {
        for (let x = Math.floor(W * a); x < W * b; x++) for (let y = top; y < H; y++) if (!t.solid(x, y)) t.set(x, y, (y - top) < 14 ? METAL : ROCK);
        for (let x = Math.floor(W * a); x < W * b; x += 46) for (let y = top - 22; y < top; y++) for (let k = 0; k < 24; k++) t.set(x + k, y, METAL);
      }
      r.turretXs = [W * 0.62, W * 0.76];
      r.spawns = [W * 0.08, W * 0.9, W * 0.22, W * 0.75, W * 0.35, W * 0.62, W * 0.45];
      r.hill = { x: W * 0.62 - 80, w: 160 };
      break;
    }
  }
  // 보급품 자리(캐시)
  r.cacheXs = [W * 0.6, W * 0.72, W * 0.84, W * 0.95, W * 0.66, W * 0.9].map((x) => x + rng.range(-20, 20));
  t.dirty = [{ x0: 0, y0: 0, x1: W, y1: H }];
  t.removedTotal = 0;
  t.scorch.fill(0);
  return r;
}

/** x에서 탱크가 설 표면 y(허공이면 null) */
export function standY(t: Terrain, x: number, below = 0): number | null {
  const y = t.surface(Math.floor(x), below);
  return y >= t.h - 2 ? null : y;
}
