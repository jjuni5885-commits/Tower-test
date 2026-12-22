// 카툰 이펙트: 폭발 퍼프, 충격파, 파편, 연기, 불꽃, 피해 숫자, 팝아트 배너
import { INK, outlineText, shade } from './style';

interface P {
  kind: 'puff' | 'smoke' | 'spark' | 'chunk' | 'ring' | 'flash' | 'num' | 'star' | 'drop' | 'ice' | 'ember' | 'beam' | 'swirl' | 'confetti' | 'leaf' | 'burst' | 'glow';
  x: number; y: number; vx: number; vy: number;
  life: number; max: number;
  r: number; color: string; color2?: string;
  rot: number; vr: number;
  text?: string; crit?: boolean; g?: number;
}

export class Fx {
  ps: P[] = [];
  add(p: Partial<P> & { kind: P['kind']; x: number; y: number }) {
    if (this.ps.length > 1400) this.ps.splice(0, 200);
    this.ps.push({ vx: 0, vy: 0, life: 0, max: 0.6, r: 10, color: '#fff', rot: Math.random() * 6, vr: 0, g: 0, ...p });
  }

  explosion(x: number, y: number, r: number, color: string, kind: string, debris: string[]) {
    const big = r > 70;
    const cold = kind === 'ice' || kind === 'smoke' || kind === 'laser' || kind === 'tele';
    this.add({ kind: 'glow', x, y, r: r * 3.2, max: 0.45, color: cold ? '#bfeaff' : '#ffb347' });
    this.add({ kind: 'flash', x, y, r: r * 1.5, max: 0.12, color: '#fffbe0' });
    if (kind !== 'pop') this.add({ kind: 'burst', x, y, r: r * 1.35, max: big ? 0.26 : 0.2, color: cold ? '#dff6ff' : '#ffe14d', color2: cold ? '#8fd0f4' : '#ff8a2e' });
    this.add({ kind: 'ring', x, y, r: r * 0.4, max: 0.38, color: '#fff' });
    if (big) this.add({ kind: 'ring', x, y, r: r * 0.6, max: 0.55, color: color });
    const n = Math.round(8 + r / 6);
    const hot = kind === 'ice' ? ['#ffffff', '#c9f3ff', '#8fd0f4'] : kind === 'laser' || kind === 'tele' ? ['#ffffff', color, '#7ffcff'] : kind === 'smoke' ? ['#ffffff', '#cfd3ff', '#9aa0d8'] : ['#fff6c0', '#ffcf3a', '#ff8a2e', '#ff5a3a'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (0.3 + Math.random() * 0.8) * r * 2.4;
      this.add({ kind: 'puff', x: x + Math.cos(a) * r * 0.2, y: y + Math.sin(a) * r * 0.2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, r: r * (0.22 + Math.random() * 0.22), max: 0.35 + Math.random() * 0.3, color: hot[i % hot.length] });
    }
    for (let i = 0; i < n * 0.7; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, s = (0.2 + Math.random() * 0.6) * r * 1.6;
      this.add({ kind: 'smoke', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, r: r * (0.25 + Math.random() * 0.25), max: 0.9 + Math.random() * 0.8, color: kind === 'ice' ? '#e6f6ff' : '#6b5f70' });
    }
    for (let i = 0; i < 10 + r / 5; i++) {
      const a = Math.random() * Math.PI * 2, s = 200 + Math.random() * r * 6;
      this.add({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, max: 0.25 + Math.random() * 0.3, color: kind === 'ice' ? '#ffffff' : '#ffe680', r: 3 });
    }
    if (kind === 'ice') for (let i = 0; i < 10; i++) this.add({ kind: 'ice', x, y, vx: (Math.random() - 0.5) * 400, vy: -Math.random() * 400, g: 900, max: 1.2, r: 5 + Math.random() * 5, color: '#e6fbff', vr: (Math.random() - 0.5) * 10 });
    void debris;
  }

  debris(x: number, y: number, n: number, colors: string[], vx0 = 0) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, s = 150 + Math.random() * 420;
      this.add({ kind: 'chunk', x, y, vx: Math.cos(a) * s + vx0, vy: Math.sin(a) * s, g: 1100, max: 1.1 + Math.random() * 0.8, r: 3 + Math.random() * 6, color: colors[i % colors.length], vr: (Math.random() - 0.5) * 16 });
    }
  }

  number(x: number, y: number, n: number, opt: { crit?: boolean; heal?: boolean; shield?: boolean }) {
    const color = opt.heal ? '#7dff7a' : opt.shield ? '#8fd8ff' : opt.crit ? '#ff4d6d' : '#fff3a0';
    this.add({ kind: 'num', x: x + (Math.random() - 0.5) * 20, y, vx: (Math.random() - 0.5) * 60, vy: -260, g: 520, max: 1.2, r: opt.crit ? 44 : n > 250 ? 38 : 30, color, text: (opt.heal ? '+' : '') + Math.round(n), crit: opt.crit });
  }

  splash(x: number, y: number, colors: [string, string]) {
    for (let i = 0; i < 22; i++) this.add({ kind: 'drop', x: x + (Math.random() - 0.5) * 20, y, vx: (Math.random() - 0.5) * 300, vy: -200 - Math.random() * 420, g: 1100, max: 0.9, r: 4 + Math.random() * 6, color: i % 2 ? colors[0] : colors[1] });
    this.add({ kind: 'ring', x, y, r: 20, max: 0.4, color: colors[0] });
  }

  stars(x: number, y: number, n = 10, color = '#ffe14d') {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 120 + Math.random() * 260; this.add({ kind: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, g: 500, max: 0.9, r: 7 + Math.random() * 6, color, vr: (Math.random() - 0.5) * 10 }); }
  }

  confetti(x: number, y: number, w: number) {
    const cs = ['#ff5f7e', '#ffd25a', '#5fd8ff', '#7bd84a', '#c44bd8'];
    for (let i = 0; i < 90; i++) this.add({ kind: 'confetti', x: x + (Math.random() - 0.5) * w, y: y - Math.random() * 100, vx: (Math.random() - 0.5) * 200, vy: Math.random() * 120, g: 180, max: 2.5 + Math.random(), r: 5 + Math.random() * 4, color: cs[i % cs.length], vr: (Math.random() - 0.5) * 12 });
  }

  update(dt: number) {
    for (const p of this.ps) {
      p.life += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.g) p.vy += p.g * dt;
      if (p.kind === 'puff') { p.vx *= 1 - 5 * dt; p.vy *= 1 - 5 * dt; }
      if (p.kind === 'smoke') { p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.5 * dt) - 30 * dt; }
      if (p.kind === 'ember') { p.vy -= 40 * dt; p.vx += Math.sin(p.life * 5 + p.rot) * 30 * dt; }
      if (p.kind === 'confetti' || p.kind === 'leaf') { p.vx *= 1 - 1.2 * dt; p.vy = Math.min(p.vy, 140); }
      p.rot += p.vr * dt;
    }
    this.ps = this.ps.filter((p) => p.life < p.max);
  }

  draw(ctx: CanvasRenderingContext2D, layer: 'back' | 'front') {
    for (const p of this.ps) {
      const k = p.life / p.max;
      const back = p.kind === 'smoke';
      if ((layer === 'back') !== back) continue;
      switch (p.kind) {
        case 'smoke': {
          const r = p.r * (0.6 + k * 0.9);
          ctx.globalAlpha = (1 - k) * 0.85;
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(p.x, p.y, r + 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = shade(p.color, 0.25); ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.5, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          break;
        }
        case 'puff': {
          const r = p.r * (k < 0.2 ? 0.5 + k * 2.5 : 1 - (k - 0.2) * 0.9);
          if (r <= 0) break;
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(p.x, p.y, r + 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.38, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'spark': {
          ctx.strokeStyle = p.color; ctx.lineWidth = 3 * (1 - k) + 1; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke();
          break;
        }
        case 'chunk': case 'ice': {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1;
          ctx.fillStyle = p.color; ctx.strokeStyle = INK; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-p.r, -p.r * 0.6); ctx.lineTo(p.r * 0.8, -p.r); ctx.lineTo(p.r, p.r * 0.5); ctx.lineTo(-p.r * 0.4, p.r); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore(); ctx.globalAlpha = 1;
          break;
        }
        case 'ring': {
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = p.color; ctx.lineWidth = 8 * (1 - k) + 1;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r + k * p.r * 3.5, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        }
        case 'flash': {
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + k), 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          break;
        }
        case 'glow': {
          // 폭발 빛이 주변을 물들임
          const r = p.r * (0.7 + k * 0.5);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - k) * 0.55;
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          break;
        }
        case 'burst': {
          // 만화식 뾰족한 폭발 별(먹선 + 주황 + 노랑 + 흰 속)
          const pop = k < 0.3 ? 0.45 + (k / 0.3) * 0.75 : 1.2 - (k - 0.3) * 0.35;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
          const star = (R: number) => { ctx.beginPath(); for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; const rr = i % 2 ? R * 0.52 : R * (0.82 + ((i * 53) % 9) / 40); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); };
          const R = p.r * pop;
          ctx.lineJoin = 'round';
          star(R); ctx.fillStyle = p.color2 ?? '#ff8a2e'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
          star(R * 0.72); ctx.fillStyle = p.color; ctx.fill();
          star(R * 0.4); ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.restore(); ctx.globalAlpha = 1;
          break;
        }
        case 'num': {
          const pop = k < 0.12 ? 0.6 + k * 4 : k < 0.2 ? 1.08 - (k - 0.12) : 1;
          ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1;
          outlineText(ctx, p.text ?? '', p.x, p.y, p.r * pop, p.color, { lw: 7 });
          if (p.crit) outlineText(ctx, 'CRIT!', p.x, p.y - p.r * 0.9, p.r * 0.45 * pop, '#fff', { lw: 5 });
          ctx.globalAlpha = 1;
          break;
        }
        case 'star': case 'confetti': case 'leaf': {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1;
          ctx.fillStyle = p.color; ctx.strokeStyle = INK; ctx.lineWidth = 2;
          if (p.kind === 'star') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? p.r * 0.45 : p.r; const a = (i / 10) * Math.PI * 2; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
          else { ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.strokeRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); }
          ctx.restore(); ctx.globalAlpha = 1;
          break;
        }
        case 'drop': case 'ember': {
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = p.color; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - k * 0.5), 0, Math.PI * 2); ctx.fill(); if (p.kind === 'drop') ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        }
        case 'beam': {
          ctx.globalAlpha = 1 - k;
          const w = p.r * (1 - k * 0.6);
          const g = ctx.createLinearGradient(p.x - w, 0, p.x + w, 0);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, p.color); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.7, p.color); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(p.x - w, -200, w * 2, p.y + 200);
          ctx.globalAlpha = 1;
          break;
        }
        case 'swirl': {
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = p.color; ctx.lineWidth = 4;
          for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + i * 0.3) * (1 + k), p.rot + i * 2, p.rot + i * 2 + 3.5); ctx.stroke(); }
          ctx.globalAlpha = 1;
          break;
        }
      }
    }
  }
}

/** 팝아트 배너(HIGH ANGLE!, BUNGEE KILL! 등). 화면 좌표 */
export interface Banner { text: string; sub?: string; color: string; t: number; max: number; big: boolean }
export function drawBanner(ctx: CanvasRenderingContext2D, b: Banner, cx: number, cy: number, scale: number) {
  const k = b.t / b.max;
  const pop = k < 0.12 ? k / 0.12 * 1.15 : k < 0.2 ? 1.15 - (k - 0.12) * 1.9 : 1;
  const out = k > 0.82 ? 1 - (k - 0.82) / 0.18 : 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.06);
  ctx.scale(pop * scale, pop * scale);
  ctx.globalAlpha = Math.max(0, out);
  // 별 모양 터짐
  const R = b.big ? 190 : 140;
  ctx.beginPath();
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; const r = i % 2 ? R * 0.55 : R * (0.75 + ((i * 37) % 7) / 30); ctx.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.62); }
  ctx.closePath();
  ctx.fillStyle = b.color; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  // 하프톤 점
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let y = -R; y < R; y += 12) for (let x = -R * 1.5; x < R * 1.5; x += 12) { ctx.beginPath(); ctx.arc(x + (y % 24 ? 6 : 0), y, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  outlineText(ctx, b.text, 0, b.sub ? -10 : 0, b.big ? 64 : 50, '#ffffff', { lw: 11, weight: 900 });
  if (b.sub) outlineText(ctx, b.sub, 0, 38, 24, '#fff6c0', { lw: 6 });
  ctx.restore();
}
