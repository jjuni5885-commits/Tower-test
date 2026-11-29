// 4단계 AI(루키, 베테랑, 에이스, 마스터). 바람과 지형을 계산하되 사람처럼 조준이 흔들린다
import type { Match, Unit } from './match';
import { clamp } from '../core/rng';

const NOISE_A = [7, 4, 2.2, 1.1];
const NOISE_P = [9, 5.5, 3.2, 1.6];
const ITEM_SKILL = [0, 0.3, 0.6, 0.9];

interface Plan { angle: number; power: number; shot: number; score: number }

export class AiBrain {
  private stage: 'think' | 'move' | 'aim' | 'wait' = 'think';
  private t = 0;
  private plan: Plan | null = null;
  private moveLeft = 0;
  private moveDir = 0;
  private turnId = -1;

  reset() { this.stage = 'think'; this.t = 0; this.plan = null; this.turnId = -1; }

  update(m: Match, fast: boolean) {
    const u = m.cur;
    if (!u || u.ai < 0 || m.phase !== 'aim') return;
    if (this.turnId !== m.turn) { this.turnId = m.turn; this.stage = 'think'; this.t = 0; this.plan = null; }
    this.t += 1 / 60;
    const lv = clamp(u.ai, 0, 3);
    switch (this.stage) {
      case 'think': {
        if (!fast && this.t < 0.55) return;
        // 움직일지 결정
        this.moveLeft = 0;
        if (u.fuel > 0 && u.frozen <= 0 && !u.turret && !u.cache) {
          const r = m.rng.next();
          if (r < 0.35 + lv * 0.05) {
            this.moveDir = this.safeDir(m, u);
            this.moveLeft = m.rng.range(20, Math.min(u.fuel, 110));
          }
        }
        this.stage = this.moveLeft > 0 ? 'move' : 'aim';
        this.t = 0;
        return;
      }
      case 'move': {
        const steps = fast ? 40 : 1;
        for (let i = 0; i < steps && this.moveLeft > 0; i++) {
          const ok = m.move(this.moveDir);
          this.moveLeft -= 70 / 60;
          if (!ok) { this.moveLeft = 0; break; }
          if (this.edgeDanger(m, u)) { this.moveLeft = 0; m.move(-this.moveDir); break; }
        }
        if (this.moveLeft <= 0) { this.stage = 'aim'; this.t = 0; }
        return;
      }
      case 'aim': {
        if (!this.plan) {
          this.useItems(m, u, lv);
          this.plan = this.solve(m, u, lv);
          if (!this.plan) { m.skip(); return; }
          m.selectShot(this.plan.shot);
          // 사람처럼 흔들림
          const na = NOISE_A[lv] * m.rng.gauss() * (m.cfg.mode === 'tutorial' ? 2 : 1);
          const np = NOISE_P[lv] * m.rng.gauss();
          this.plan.angle = clamp(this.plan.angle + na, u.angleMin, u.angleMax);
          this.plan.power = clamp(this.plan.power + np, 8, 100);
          // 바라보는 방향 정하기
        }
        if (fast) { m.setAim(this.plan.angle, this.plan.power); m.fire(); this.stage = 'wait'; return; }
        // 조준이 천천히 움직이는 모습
        const da = this.plan.angle - u.angle, dp = this.plan.power - u.power;
        m.setAim(u.angle + clamp(da, -1.4, 1.4), u.power + clamp(dp, -1.6, 1.6));
        if (Math.abs(da) < 0.5 && Math.abs(dp) < 0.6 && this.t > 0.9) { m.setAim(this.plan.angle, this.plan.power); m.fire(); this.stage = 'wait'; }
        return;
      }
      case 'wait':
        return;
    }
  }

  private safeDir(m: Match, u: Unit): number {
    // 가장자리나 위험 쪽이 아니면 무작위, 적 쪽으로 약간 치우침
    const foe = m.nearestEnemy(u, u.x);
    let dir = m.rng.next() < 0.5 ? -1 : 1;
    if (foe && m.rng.next() < 0.5) dir = Math.sign(foe.x - u.x) || 1;
    const probe = u.x + dir * 60;
    const sy = m.t.surface(Math.floor(probe), Math.max(0, Math.floor(u.y - 40)));
    if (sy > u.y + 50 || sy >= m.hazardY - 10) dir = -dir;
    return dir;
  }

  private edgeDanger(m: Match, u: Unit): boolean {
    const probe = u.x + this.moveDir * 26;
    const sy = m.t.surface(Math.floor(probe), Math.max(0, Math.floor(u.y - 40)));
    return sy > u.y + 40 || sy >= m.hazardY - 10;
  }

  private useItems(m: Match, u: Unit, lv: number) {
    if (m.rng.next() > ITEM_SKILL[lv]) return;
    const slot = (id: string) => u.items.findIndex((i) => i.id === id && i.uses > 0);
    if (u.hp < u.maxHp * 0.45) { const s = slot('repair'); if (s >= 0) { m.useItem(s); return; } }
    if (u.hp < u.maxHp * 0.6 && u.shield <= 0) { const s = slot('barrier'); if (s >= 0) { m.useItem(s); return; } }
    if (m.rng.next() < 0.3) { const s = slot('overcharge'); if (s >= 0) { m.useItem(s); return; } }
    if (m.rng.next() < 0.25) { const s = slot('double'); if (s >= 0) { m.useItem(s); return; } }
    if (Math.abs(m.wind) > 6) { const s = slot('windbreak'); if (s >= 0) { m.useItem(s); return; } }
    if (m.rng.next() < 0.2) { const s = slot('hack'); if (s >= 0) m.useItem(s); }
  }

  /** 각도와 세기를 훑어 목표에 가장 가까이 떨어지는 조합을 찾는다 */
  solve(m: Match, u: Unit, lv: number): Plan | null {
    const foes = m.units.filter((v) => v.alive && v.team !== u.team);
    if (!foes.length) return null;
    // 목표: 체력이 적고 가까운 적. 보급품은 뒤로
    foes.sort((a, b) => this.targetScore(m, u, a) - this.targetScore(m, u, b));
    const target = foes[0];
    u.facing = target.x >= u.x ? 1 : -1;
    let shot = 0;
    if (u.tank) {
      if (u.gauge >= 100 && m.rng.next() < 0.85) shot = 2;
      else {
        const sp = u.shots[1];
        const utility = !!(sp.b?.iceWall || sp.b?.smokeTp);
        if (m.rng.next() < (utility ? 0.1 : 0.38)) shot = 1;
      }
    } else if (u.boss) shot = m.rng.int(0, u.shots.length - 1);
    const sh = u.shots[shot] ?? u.shots[0];
    if (!sh) return null;
    const tx = target.x, ty = m.unitCy(target);
    let best: Plan | null = null;
    const aStep = lv >= 2 ? 2 : 3, pStep = lv >= 2 ? 3 : 4;
    const beam = !!sh.b?.beam;
    if (beam) {
      const ang = (Math.atan2(-(ty - (m.unitCy(u) - 6)), Math.abs(tx - u.x)) * 180) / Math.PI;
      return { angle: clamp(ang, u.angleMin, u.angleMax), power: 80, shot, score: 0 };
    }
    for (let a = u.angleMin; a <= u.angleMax; a += aStep) {
      for (let p = 18; p <= 100; p += pStep) {
        const r = m.predict(u, a, p, sh, 7, true);
        let score: number;
        if (!r.hit) score = 5000;
        else {
          const [hx, hy] = r.hit;
          score = Math.hypot(hx - tx, (hy - ty) * 0.8);
          if (r.unit === target.id) score = 0;
          else if (r.unit >= 0 && m.units[r.unit].team === u.team) score += 800;
          if (Math.hypot(hx - u.x, hy - m.unitCy(u)) < sh.radius + 30) score += 900;
          // 엄폐를 피하는 높은 각도는 아주 약간 선호(사람 같은 선택)
          score += (90 - a) * 0.02;
        }
        if (!best || score < best.score) best = { angle: a, power: p, shot, score };
      }
      if (best && best.score < 4 && lv < 3) break;
    }
    // 세부 조정(에이스 이상)
    if (best && lv >= 2) {
      const b0 = best;
      for (let a = b0.angle - aStep; a <= b0.angle + aStep; a += 0.5) for (let p = b0.power - pStep; p <= b0.power + pStep; p += 0.5) {
        if (a < u.angleMin || a > u.angleMax || p < 5 || p > 100) continue;
        const r = m.predict(u, a, p, sh, 7, true);
        if (!r.hit) continue;
        let score = r.unit === target.id ? 0 : Math.hypot(r.hit[0] - tx, (r.hit[1] - ty) * 0.8);
        if (Math.hypot(r.hit[0] - u.x, r.hit[1] - m.unitCy(u)) < sh.radius + 30) score += 900;
        if (score < best.score) best = { angle: a, power: p, shot, score };
      }
    }
    if (best && best.score > 900 && shot !== 0) { shot = 0; return this.solveWith(m, u, lv, 0, target); }
    return best;
  }

  private solveWith(m: Match, u: Unit, _lv: number, shot: number, target: Unit): Plan | null {
    const sh = u.shots[shot]; if (!sh) return null;
    let best: Plan | null = null;
    for (let a = u.angleMin; a <= u.angleMax; a += 3) for (let p = 18; p <= 100; p += 4) {
      const r = m.predict(u, a, p, sh, 7, true);
      const score = r.hit ? Math.hypot(r.hit[0] - target.x, r.hit[1] - m.unitCy(target)) : 5000;
      if (!best || score < best.score) best = { angle: a, power: p, shot, score };
    }
    return best;
  }

  private targetScore(m: Match, u: Unit, v: Unit): number {
    const d = Math.abs(v.x - u.x);
    return (v.hp / Math.max(1, v.maxHp)) * 600 + d * 0.5 + (v.cache ? 400 : 0) + (v.turret ? 200 : 0) - (v.ai < 0 ? 100 : 0) + m.rng.range(0, 120);
  }
}
