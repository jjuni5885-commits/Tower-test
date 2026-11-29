// 전투 시뮬레이션(화면 없이도 돈다: 자동 시험과 AI가 같은 코드를 쓴다)
import { Rng, clamp } from '../core/rng';
import { TANK_BY_ID } from '../data/tanks';
import { BOSS_BY_ID } from '../data/bosses';
import { MAP_BY_ID } from '../data/maps';
import { ITEM_BY_ID } from '../data/items';
import type { MapDef, Mods, Objective, ShotDef, TankDef, BossDef } from '../data/types';
import type { DailyRule } from '../data/progress';
import { generate, type GenResult } from './mapgen';
import { Terrain, DIRT, ICE, EMPTY } from './terrain';
import { emptyMods, addMods, capMods } from './mods';

export const DT = 1 / 60;
export const GRAVITY = 520;
export const MAX_SPEED = 1000;

export interface UnitSpec {
  team: number;
  tank?: string;
  boss?: string;
  ai: number;               // -1 사람, 0~3 AI 수준
  player?: number;          // 사람일 때 몇 번째 플레이어(핫시트)
  hpMul?: number;
  name?: string;
  colors?: Partial<TankDef['colors']>;
  mods?: Partial<Mods>[];
  items?: string[];
  cache?: boolean;
  turret?: boolean;
  elite?: boolean;
}

export interface MatchConfig {
  map: string;
  seed: number;
  units: UnitSpec[];
  obj: Objective;
  turnTime: number;
  rule?: DailyRule;
  tutorial?: boolean;
  mode: 'campaign' | 'expedition' | 'daily' | 'arena' | 'tutorial';
  hazardRise?: boolean;
  sdStart?: number;
  ascension?: number;
}

export interface Unit {
  id: number;
  team: number;
  name: string;
  tank: TankDef | null;
  boss: BossDef | null;
  shots: ShotDef[];
  colors: TankDef['colors'];
  shape: string;
  ai: number;
  player: number;
  x: number; y: number; vx: number; vy: number;
  onGround: boolean;
  tilt: number;
  hp: number; maxHp: number; shield: number;
  delay: number;
  gauge: number;
  angle: number; power: number; facing: number;
  fuel: number; maxFuel: number;
  frozen: number; burn: number; poison: number; poisonDmg: number; stealth: number;
  alive: boolean;
  scale: number;
  phase: number;
  mods: Mods;
  items: { id: string; uses: number }[];
  cache: boolean; turret: boolean; elite: boolean;
  lastAngle: number; lastPower: number; hasShot: boolean;
  lastHitBy: number; lastHitTurn: number;
  face: 'idle' | 'focus' | 'hurt' | 'crisis' | 'win' | 'sad';
  faceT: number;
  recoil: number; crouch: number;
  shotsFired: number;
  angleMin: number; angleMax: number;
  hillTurns: number;
  fallStart: number;
  slide: number;
}

export interface Proj {
  id: number;
  x: number; y: number; vx: number; vy: number;
  shot: ShotDef;
  owner: number;
  dmgMul: number;
  t: number;
  dist: number;
  bounces: number;
  bounced: number;
  apexDone: boolean;
  child: boolean;
  homing: number;
  drill: number;
  drilling: boolean;
  stuck: boolean; fuse: number;
  highLaunch: boolean;
  alive: boolean;
  trail: number[];
  dirt: boolean; tele: boolean;
  diveX: number | null;
  launchX: number;
  empHit: boolean;
  meteor: boolean;
}

export interface Zone { kind: 'fire' | 'spore'; x: number; y: number; w: number; turns: number; dps: number; owner: number }
export interface Crate { id: number; x: number; y: number; vy: number; kind: 'heal' | 'ss' | 'item'; landed: boolean; alive: boolean; t: number }

export type Ev =
  | { k: 'boom'; x: number; y: number; r: number; color: string; fx: string; big: boolean }
  | { k: 'hit'; x: number; y: number; dmg: number; crit: boolean; heal?: boolean; shield?: boolean }
  | { k: 'banner'; id: 'high' | 'bungee' | 'direct' | 'trick' | 'double' | 'triple' | 'sudden' | 'rage' | 'ult' | 'crit' | 'win' | 'lose' | 'extra' | 'supply' | 'weather'; text?: string }
  | { k: 'sfx'; id: string; v?: number; p?: number }
  | { k: 'shake'; a: number }
  | { k: 'stop'; ms: number }
  | { k: 'slow'; t: number }
  | { k: 'kill'; unit: number; bungee: boolean }
  | { k: 'debris'; x: number; y: number; n: number; color: number; vx: number }
  | { k: 'splash'; x: number; y: number }
  | { k: 'turn'; unit: number }
  | { k: 'fire'; unit: number; shot: string }
  | { k: 'beam'; x: number; w: number; color: string }
  | { k: 'freeze'; x: number; y: number }
  | { k: 'tele'; x: number; y: number }
  | { k: 'collapse'; x0: number; x1: number; y: number }
  | { k: 'crate'; x: number; kind: string; unit: number }
  | { k: 'say'; unit: number; text: string };

export interface Stats {
  damage: number; terrain: number; highAngle: number; bungee: number; direct: number; trick: number; double: number;
  kills: number; ults: number; shots: number; hits: number; crates: number; itemsUsed: number; turns: number; maxCombo: number;
}
const emptyStats = (): Stats => ({ damage: 0, terrain: 0, highAngle: 0, bungee: 0, direct: 0, trick: 0, double: 0, kills: 0, ults: 0, shots: 0, hits: 0, crates: 0, itemsUsed: 0, turns: 0, maxCombo: 0 });

export type Phase = 'intro' | 'aim' | 'charge' | 'flight' | 'settle' | 'event' | 'over';

export interface TurnOrder { unit: number; delay: number }

export class Match {
  cfg: MatchConfig;
  map: MapDef;
  gen: GenResult;
  t: Terrain;
  rng: Rng;
  units: Unit[] = [];
  projs: Proj[] = [];
  zones: Zone[] = [];
  crates: Crate[] = [];
  events: Ev[] = [];
  phase: Phase = 'intro';
  phaseT = 0;
  time = 0;
  actor = -1;
  turn = 0;
  wind = 0;
  hazardY: number;
  hazardBase: number;
  sudden = false;
  sdStart: number;
  stats: Stats[] = [];
  winner = -1;
  result: 'win' | 'lose' | null = null;
  selShot = 0;
  turnTimer = 0;
  moved = 0;
  pendingDouble = 0;
  turnMods = { dmg: 1, magnet: 0, tele: false, dirt: false, scope: false, double: false, items: [] as string[] };
  kills: number[] = [];
  turnHitAny = false;
  turnBounceHit = false;
  focus: { x: number; y: number; zoom: number } = { x: 0, y: 0, zoom: 1 };
  private pid = 0;
  private cid = 0;
  private burstQ: { at: number; owner: number; shot: ShotDef; angle: number; speed: number; x: number; y: number; dmgMul: number }[] = [];
  private extraTurn = -1;
  private weatherNext = 7;
  private crateNext = 4;
  weather: 'none' | 'tornado' | 'magnet' | 'meteor' = 'none';
  weatherT = 0;
  hillProgress = 0;
  supplyLeft = 0;
  noItemUsed = true;
  directHits = 0;
  usedHighAngle = false;
  usedBungee = false;
  firstShotDone = new Set<number>();
  watchdog = 0;
  log: string[] = [];
  playerTurns = 0;

  constructor(cfg: MatchConfig) {
    this.cfg = cfg;
    this.map = MAP_BY_ID[cfg.map] ?? MAP_BY_ID.sky;
    this.rng = new Rng(cfg.seed);
    this.gen = generate(this.map, cfg.seed);
    this.t = this.gen.t;
    this.hazardY = this.gen.hazardY;
    this.hazardBase = this.hazardY;
    this.sdStart = cfg.sdStart ?? Math.max(12, cfg.units.filter((u) => !u.cache && !u.turret).length * 6);
    this.wind = this.rollWind(true);
    this.spawnUnits();
    this.supplyLeft = this.units.filter((u) => u.cache && u.alive).length;
    const a = this.units.filter((u) => !u.cache);
    this.focus = { x: this.t.w / 2, y: this.t.h * 0.55, zoom: 0.62 };
    this.stats = this.units.map(() => emptyStats());
    void a;
  }

  // ---------- 준비 ----------
  private gravity(): number { return GRAVITY * this.map.gravity * (this.cfg.rule?.gravMul ?? 1); }

  private rollWind(first = false): number {
    const max = this.map.wind * (this.cfg.rule?.windMul ?? 1);
    if (max <= 0) return 0;
    if (this.map.gust || first) return Math.round(this.rng.range(-max, max));
    return Math.round(clamp(this.wind + this.rng.range(-3, 3), -max, max));
  }

  private spawnUnits() {
    const sp = [...this.gen.spawns].sort((a, b) => a - b);
    const used = new Set<number>();
    const pickX = (team: number, idx: number, teamsN: number): number => {
      // 0팀은 왼쪽부터, 나머지 팀은 오른쪽부터. 4인 난투는 고르게
      let order: number[];
      if (teamsN > 2) order = sp.map((_, i) => i).sort((a, b) => ((a * 7 + team * 3) % sp.length) - ((b * 7 + team * 3) % sp.length));
      else order = team === 0 ? sp.map((_, i) => i) : sp.map((_, i) => sp.length - 1 - i);
      for (const i of order) if (!used.has(i)) { used.add(i); return sp[i] + this.rng.range(-20, 20) + idx * 0; }
      return this.rng.range(100, this.t.w - 100);
    };
    const teams = new Set(this.cfg.units.map((u) => u.team)).size;
    const caches: number[] = [...this.gen.cacheXs];
    const turrets: number[] = [...this.gen.turretXs];
    this.cfg.units.forEach((s, i) => {
      let x: number;
      if (s.cache) x = caches.shift() ?? this.rng.range(this.t.w * 0.6, this.t.w * 0.95);
      else if (s.turret) x = turrets.shift() ?? this.rng.range(this.t.w * 0.6, this.t.w * 0.9);
      else x = pickX(s.team, i, teams);
      x = clamp(x, 60, this.t.w - 60);
      const u = this.makeUnit(i, s, x);
      this.units.push(u);
    });
    // 같은 자리에 겹치지 않게 조금 벌림
    for (const u of this.units) for (const v of this.units) if (u !== v && Math.abs(u.x - v.x) < 50) { v.x = clamp(v.x + (v.x >= u.x ? 55 : -55), 40, this.t.w - 40); }
    for (const u of this.units) this.placeOnGround(u);
    // 처음 차례: 사람 쪽이 먼저(튜토리얼, 캠페인)
    this.units.forEach((u, i) => { u.delay = u.ai < 0 ? i * 5 : 100 + i * 37 + this.rng.int(0, 60); });
  }

  private placeOnGround(u: Unit) {
    // 섬 맵에서 허공이면 가까운 땅을 찾는다
    for (let d = 0; d < 600; d += 10) {
      for (const sgn of [1, -1]) {
        const x = clamp(u.x + d * sgn, 30, this.t.w - 30);
        const y = this.t.surface(Math.floor(x));
        if (y < this.hazardY - 20 && y > 60) {
          u.x = x;
          // 탱크가 땅에 묻히지 않게 위쪽 빈칸까지 올림
          u.y = y;
          u.onGround = true;
          return;
        }
      }
    }
    u.y = 100; u.onGround = false;
  }

  makeUnit(id: number, s: UnitSpec, x: number): Unit {
    const tank = s.tank ? TANK_BY_ID[s.tank] ?? TANK_BY_ID.vulcan : null;
    const boss = s.boss ? BOSS_BY_ID[s.boss] ?? null : null;
    const mods = emptyMods();
    if (tank) addMods(mods, tank.passive.mods);
    if (boss) addMods(mods, { armor: 0.05 });
    for (const m of s.mods ?? []) addMods(mods, m);
    if (this.cfg.rule?.mods) addMods(mods, this.cfg.rule.mods);
    capMods(mods);
    let baseHp = boss ? boss.hp : s.cache ? 320 : s.turret ? 600 : tank!.hp;
    const asc = this.cfg.ascension ?? 0;
    if (s.team !== 0 && asc > 0) baseHp *= 1 + asc * 0.08;
    const hp = Math.max(1, Math.round(baseHp * (s.hpMul ?? 1) * (1 + mods.hp) * (this.cfg.rule?.hpMul ?? 1)));
    const colors = { ...(boss ? boss.colors : tank ? tank.colors : { body: '#a08a6a', body2: '#6a5a44', accent: '#ffcf4a', track: '#3a3030', glow: '#ffcf4a' }), ...(s.colors ?? {}) } as TankDef['colors'];
    const shots: ShotDef[] = boss ? boss.shots : tank ? [...tank.shots] : s.turret ? [{ id: 't_shell', name: { ko: '포탑탄', en: 'Turret Shell' }, desc: { ko: '', en: '' }, dmg: 110, radius: 44, delay: 650, fx: 'shell', color: '#ffcf4a' }] : [];
    const fuel = (tank?.fuel ?? (boss ? 60 : 0)) * (1 + mods.fuel) * 1.6;
    const ang = tank?.angle ?? [5, 85];
    const facing = x < this.t.w / 2 ? 1 : -1;
    return {
      id, team: s.team, name: s.name ?? (boss ? boss.name.en : tank ? tank.name.en : s.cache ? 'Cache' : 'Turret'),
      tank, boss, shots, colors, shape: boss ? boss.look : tank ? tank.shape : s.cache ? 'cache' : 'turret',
      ai: s.ai, player: s.player ?? 0,
      x, y: 0, vx: 0, vy: 0, onGround: true, tilt: 0,
      hp, maxHp: hp, shield: mods.startShield, delay: 0, gauge: clamp(mods.ssStart, 0, 100),
      angle: 45, power: 60, facing,
      fuel, maxFuel: fuel,
      frozen: 0, burn: 0, poison: 0, poisonDmg: 0, stealth: 0,
      alive: true, scale: boss ? boss.scale : s.cache ? 0.9 : s.turret ? 1.1 : s.elite ? 1.15 : 1, phase: 1,
      mods, items: (s.items ?? []).map((id) => ({ id, uses: 1 + Math.round(mods.itemCharge) })),
      cache: !!s.cache, turret: !!s.turret, elite: !!s.elite,
      lastAngle: -999, lastPower: -1, hasShot: false,
      lastHitBy: -1, lastHitTurn: -1,
      face: 'idle', faceT: 0, recoil: 0, crouch: 0, shotsFired: 0,
      angleMin: ang[0], angleMax: ang[1], hillTurns: 0, fallStart: 0, slide: 0,
    };
  }

  // ---------- 질의 ----------
  unitR(u: Unit) { return (u.cache ? 22 : 24) * u.scale; }
  unitCy(u: Unit) { return u.y - 16 * u.scale; }
  get cur(): Unit | null { return this.actor >= 0 ? this.units[this.actor] : null; }
  alive(team?: number) { return this.units.filter((u) => u.alive && !u.cache && (team === undefined || u.team === team)); }
  enemiesOf(u: Unit) { return this.units.filter((v) => v.alive && v.team !== u.team); }
  isHumanTurn() { const c = this.cur; return !!c && c.ai < 0 && this.phase === 'aim'; }
  order(n = 8): TurnOrder[] {
    return this.units.filter((u) => u.alive && !u.cache).map((u) => ({ unit: u.id, delay: u.delay })).sort((a, b) => a.delay - b.delay || a.unit - b.unit).slice(0, n);
  }

  /** 발사 각도(절대, 0=수평, 90=위). 바라보는 쪽 기준 */
  launchVec(u: Unit, angle = u.angle, power = u.power, shot?: ShotDef): [number, number, number, number] {
    const a = (angle * Math.PI) / 180;
    const dirx = Math.cos(a) * u.facing, diry = -Math.sin(a);
    const sp = (clamp(power, 0, 100) / 100) * MAX_SPEED * (shot?.speed ?? 1);
    const bx = u.x + dirx * 26 * u.scale, by = this.unitCy(u) - 6 * u.scale + diry * 26 * u.scale;
    return [bx, by, dirx * sp, diry * sp];
  }

  /** 조준 궤적 미리보기(렌더러와 AI가 함께 쓴다) */
  predict(u: Unit, angle: number, power: number, shot: ShotDef, maxT = 8, withUnits = true): { pts: number[]; hit: [number, number] | null; t: number; unit: number } {
    const [x0, y0, vx0, vy0] = this.launchVec(u, angle, power, shot);
    let x = x0, y = y0, vx = vx0, vy = vy0, t = 0;
    const pts: number[] = [x, y];
    const g = this.gravity() * (shot.grav ?? 1), w = this.wind * 12 * (shot.wind ?? 1);
    const beam = !!shot.b?.beam;
    const step = 1 / 60;
    while (t < maxT) {
      const sub = Math.max(1, Math.ceil((Math.hypot(vx, vy) * step) / 4));
      const h = step / sub;
      for (let s = 0; s < sub; s++) {
        if (!beam) { vy += g * h; vx += w * h; vy += this.updraft(x, y) * h; }
        x += vx * h; y += vy * h;
        if (x < -150 || x > this.t.w + 150 || y > this.t.h + 50) return { pts, hit: null, t, unit: -1 };
        if (withUnits) for (const v of this.units) if (v.alive && v.id !== u.id && Math.hypot(v.x - x, this.unitCy(v) - y) < this.unitR(v)) { pts.push(x, y); return { pts, hit: [x, y], t, unit: v.id }; }
        if (!beam && this.t.solid(x, y)) { pts.push(x, y); return { pts, hit: [x, y], t, unit: -1 }; }
      }
      t += step;
      pts.push(x, y);
    }
    return { pts, hit: null, t, unit: -1 };
  }

  updraft(x: number, y: number): number {
    if (!this.map.updraft) return 0;
    for (const z of this.gen.updrafts) if (x > z.x && x < z.x + z.w && y > 200) return -260;
    return 0;
  }

  // ---------- 흐름 ----------
  emit(e: Ev) { this.events.push(e); }

  setPhase(p: Phase) { this.phase = p; this.phaseT = 0; this.watchdog = 0; }

  step() {
    this.time += DT;
    this.phaseT += DT;
    this.watchdog += DT;
    this.updateUnits();
    this.updateCrates();
    if (this.weatherT > 0) this.weatherT -= DT;
    switch (this.phase) {
      case 'intro':
        if (this.phaseT > (this.cfg.tutorial ? 0.6 : 1.2)) this.nextTurn();
        break;
      case 'aim':
        if (this.cur && !this.cur.alive) { this.endAction(300); break; }
        this.turnTimer -= DT;
        if (this.turnTimer <= 0 && !this.cfg.tutorial) { this.emit({ k: 'sfx', id: 'timeout' }); this.endAction(450); }
        break;
      case 'charge':
        if (this.phaseT > 0.16) this.launch();
        break;
      case 'flight':
        this.updateProjs();
        if (this.projs.length === 0 && this.burstQ.length === 0) {
          if (this.pendingDouble > 0) { this.pendingDouble--; this.setPhase('charge'); this.emit({ k: 'sfx', id: 'charge' }); }
          else this.setPhase('settle');
        }
        if (this.phaseT > 14) { this.projs = []; this.burstQ = []; this.pendingDouble = 0; this.log.push('watchdog:flight'); this.setPhase('settle'); }
        break;
      case 'settle': {
        const moving = this.units.some((u) => u.alive && !u.onGround);
        if ((!moving && this.phaseT > 0.5) || this.phaseT > 5) {
          if (this.phaseT > 5) this.log.push('watchdog:settle');
          for (const u of this.units) if (u.alive && !u.onGround) { this.placeOrKill(u); }
          this.afterShot();
        }
        break;
      }
      case 'event':
        if ((this.crates.every((c) => c.landed || !c.alive) && this.phaseT > 0.4) || this.phaseT > 4) this.nextTurn();
        break;
      case 'over':
        break;
    }
    // 그 밖의 안전장치: 한 단계가 너무 길면 다음으로
    if (this.phase !== 'over' && this.phase !== 'aim' && this.watchdog > 20) { this.log.push('watchdog:' + this.phase); this.projs = []; this.burstQ = []; this.setPhase('settle'); this.watchdog = 0; this.afterShot(); }
  }

  private placeOrKill(u: Unit) {
    const y = this.t.surface(Math.floor(u.x), Math.max(0, Math.floor(u.y - 30)));
    if (y < this.hazardY - 4) { u.y = y; u.onGround = true; u.vx = u.vy = 0; }
    else this.killUnit(u, true);
  }

  nextTurn() {
    if (this.checkEnd()) return;
    const live = this.units.filter((u) => u.alive && !u.cache);
    if (!live.length) { this.finish(-1); return; }
    let next: Unit;
    if (this.extraTurn >= 0 && this.units[this.extraTurn].alive) { next = this.units[this.extraTurn]; this.extraTurn = -1; this.emit({ k: 'banner', id: 'extra' }); }
    else {
      next = live.reduce((a, b) => (b.delay < a.delay || (b.delay === a.delay && b.id < a.id) ? b : a));
    }
    const base = next.delay;
    for (const u of live) u.delay = Math.max(0, u.delay - base);
    this.actor = next.id;
    this.turn++;
    this.wind = this.weather === 'tornado' && this.weatherT > 0 ? this.wind : this.rollWind();
    this.selShot = 0;
    this.moved = 0;
    this.turnMods = { dmg: 1, magnet: 0, tele: false, dirt: false, scope: false, double: false, items: [] };
    this.kills = [];
    this.turnHitAny = false;
    next.fuel = next.maxFuel;
    this.turnTimer = this.cfg.turnTime;
    // 턴 시작 효과: 재생, 독, 화상, 빙결 해제
    if (next.mods.regen > 0 && next.hp < next.maxHp) this.heal(next, next.maxHp * next.mods.regen);
    if (next.poison > 0) { next.poison--; this.damage(next, next.poisonDmg, next.lastHitBy, { dot: true }); }
    if (!next.alive) { this.endAction(200); return; }
    if (next.ai < 0 && !next.cache) this.playerTurns++;
    this.emit({ k: 'turn', unit: next.id });
    this.focus = { x: next.x, y: this.unitCy(next), zoom: 0.95 };
    if (next.frozen > 0) {
      next.frozen--;
      this.emit({ k: 'say', unit: next.id, text: 'frozen' });
    }
    if (next.turret) next.fuel = 0;
    next.face = 'focus';
    this.setPhase('aim');
  }

  // ---------- 행동(사람, AI 공통) ----------
  move(dir: number): boolean {
    const u = this.cur;
    if (!u || this.phase !== 'aim' || !u.onGround || u.fuel <= 0 || u.frozen > 0 || u.turret || u.boss && u.fuel <= 0) return false;
    if (dir !== 0) u.facing = dir > 0 ? 1 : -1;
    const sp = 70 * DT;
    const nx = clamp(u.x + dir * sp, 20, this.t.w - 20);
    // 오를 수 있는 높이 제한(최대 등반각)
    const maxClimb = 3.2 * u.scale;
    let ny = u.y;
    if (this.t.solid(nx, u.y - 1)) {
      let up = 0;
      while (up <= maxClimb + 1 && this.t.solid(nx, u.y - 1 - up)) up++;
      if (up > maxClimb) return false;
      ny = u.y - up;
    }
    u.x = nx; u.y = ny;
    u.fuel -= sp;
    this.moved += sp;
    return true;
  }

  setAim(angle: number, power: number) {
    const u = this.cur; if (!u || this.phase !== 'aim') return;
    u.angle = clamp(angle, u.angleMin, u.angleMax);
    u.power = clamp(power, 5, 100);
  }

  canUlt(u = this.cur): boolean { return !!u && u.gauge >= 100; }

  selectShot(i: number): boolean {
    const u = this.cur; if (!u || this.phase !== 'aim') return false;
    if (i < 0 || i >= u.shots.length) return false;
    if (i === 2 && u.tank && !this.canUlt(u)) return false;
    this.selShot = i;
    return true;
  }

  useItem(slot: number): boolean {
    const u = this.cur; if (!u || this.phase !== 'aim') return false;
    const it = u.items[slot];
    const free = it && it.id === 'double' && this.cfg.rule?.freeDouble;
    if (!it || (it.uses <= 0 && !free)) return false;
    const def = ITEM_BY_ID[it.id]; if (!def) return false;
    if (this.turnMods.items.includes(it.id) && it.id !== 'windbreak') return false;
    switch (it.id) {
      case 'double': this.turnMods.double = true; break;
      case 'overcharge': this.turnMods.dmg *= 1.35; break;
      case 'repair': if (u.hp >= u.maxHp) return false; this.heal(u, u.maxHp * 0.3); break;
      case 'barrier': u.shield += 200; this.emit({ k: 'hit', x: u.x, y: this.unitCy(u) - 30, dmg: 200, crit: false, shield: true }); break;
      case 'scope': this.turnMods.scope = true; break;
      case 'teleport': this.turnMods.tele = true; break;
      case 'windbreak': this.wind = this.turnMods.items.includes('windbreak') ? -this.wind || 0 : 0; if (!this.turnMods.items.includes('windbreak')) { this.wind = 0; } break;
      case 'rebuild': this.turnMods.dirt = true; break;
      case 'hack': for (const e of this.enemiesOf(u)) e.delay += 250; break;
      case 'magnet': this.turnMods.magnet = 1; break;
    }
    if (!(free)) it.uses--;
    this.turnMods.items.push(it.id);
    u.delay += def.delay * (1 - u.mods.delay);
    this.noItemUsed = this.noItemUsed && u.ai >= 0;
    if (u.ai < 0) this.noItemUsed = false;
    this.stats[u.id].itemsUsed++;
    this.emit({ k: 'sfx', id: 'item' });
    return true;
  }

  fire() {
    const u = this.cur; if (!u || this.phase !== 'aim') return;
    if (this.selShot === 2 && u.tank && !this.canUlt(u)) this.selShot = 0;
    if (this.turnMods.double) this.pendingDouble = 1;
    u.lastAngle = u.angle; u.lastPower = u.power; u.hasShot = true;
    u.crouch = 1;
    this.emit({ k: 'sfx', id: 'charge' });
    this.setPhase('charge');
  }

  skip() { if (this.phase === 'aim') this.endAction(400); }

  private launch() {
    const u = this.cur; if (!u) { this.setPhase('settle'); return; }
    const shot = u.shots[this.selShot] ?? u.shots[0];
    if (!shot) { this.endAction(400); return; }
    const isUlt = this.selShot === 2 && !!u.tank;
    if (isUlt) { u.gauge = 0; this.stats[u.id].ults++; this.emit({ k: 'banner', id: 'ult', text: shot.name.en }); }
    u.recoil = 1; u.crouch = 0; u.shotsFired++;
    this.stats[u.id].shots++;
    const [bx, by, vx0, vy0] = this.launchVec(u, u.angle, u.power, shot);
    const sp = Math.hypot(vx0, vy0), baseAng = Math.atan2(vy0, vx0);
    let count = shot.count ?? 1;
    if (this.selShot === 0) count += Math.round(u.mods.extraShell);
    const spread = ((shot.spread ?? 6) * Math.PI) / 180;
    let dmgMul = this.turnMods.dmg;
    if (!this.firstShotDone.has(u.id)) { dmgMul *= 1 + u.mods.firstStrike; this.firstShotDone.add(u.id); }
    const burst = shot.burst ?? 1;
    for (let b = 0; b < burst; b++) {
      for (let i = 0; i < count; i++) {
        const off = count > 1 ? (i - (count - 1) / 2) * (spread / Math.max(1, count - 1)) * 2 : 0;
        const jit = burst > 1 ? ((b % 2 ? 1 : -1) * (b * 0.012) + (this.rng.next() - 0.5) * spread * 0.5) : 0;
        const a = baseAng + off * u.facing * -1 + jit;
        if (b === 0) this.spawnProj(u, shot, bx, by, Math.cos(a) * sp, Math.sin(a) * sp, dmgMul, false);
        else this.burstQ.push({ at: this.phaseT + b * 0.11, owner: u.id, shot, angle: a, speed: sp, x: bx, y: by, dmgMul });
      }
    }
    this.emit({ k: 'fire', unit: u.id, shot: shot.id });
    this.emit({ k: 'sfx', id: 'fire_' + shot.fx, v: 1 });
    this.emit({ k: 'shake', a: 3 + (isUlt ? 6 : 0) });
    this.setPhase('flight');
    this.phaseT = 0;
  }

  spawnProj(u: Unit, shot: ShotDef, x: number, y: number, vx: number, vy: number, dmgMul: number, child: boolean, extra?: Partial<Proj>): Proj {
    const elev = Math.atan2(-vy, Math.abs(vx)) * 180 / Math.PI;
    const p: Proj = {
      id: ++this.pid, x, y, vx, vy, shot, owner: u.id, dmgMul, t: 0, dist: 0,
      bounces: (shot.b?.bounce ?? 0) + (shot.b?.bounce ? Math.round(u.mods.bounceAdd) : 0), bounced: 0,
      apexDone: false, child, homing: (shot.b?.homing ?? 0) + u.mods.homing + this.turnMods.magnet + (this.weather === 'magnet' && this.weatherT > 0 ? 0.8 : 0),
      drill: shot.b?.drill ?? 0, drilling: false, stuck: false, fuse: shot.b?.sticky ?? 0,
      highLaunch: elev >= 60, alive: true, trail: [], dirt: this.turnMods.dirt, tele: this.turnMods.tele && !child,
      diveX: null, launchX: x, empHit: false, meteor: false,
      ...extra,
    };
    this.projs.push(p);
    return p;
  }

  private updateProjs() {
    // 차례로 나가는 포화
    for (let i = this.burstQ.length - 1; i >= 0; i--) {
      const q = this.burstQ[i];
      if (this.phaseT >= q.at) {
        const u = this.units[q.owner];
        this.spawnProj(u, q.shot, q.x, q.y, Math.cos(q.angle) * q.speed, Math.sin(q.angle) * q.speed, q.dmgMul, false);
        this.emit({ k: 'sfx', id: 'fire_missile', v: 0.5 });
        this.burstQ.splice(i, 1);
      }
    }
    const g = this.gravity();
    for (const p of this.projs) {
      if (!p.alive) continue;
      p.t += DT;
      if (p.t > 12) { p.alive = false; continue; }
      if (p.stuck) {
        p.fuse -= DT;
        if (p.fuse <= 0) this.explode(p, p.x, p.y, -1);
        continue;
      }
      const sh = p.shot, beam = !!sh.b?.beam;
      const spd = Math.hypot(p.vx, p.vy);
      const sub = Math.max(1, Math.ceil((spd * DT) / 2)); // 2px 이하로 쪼개 터널링 방지
      const h = DT / sub;
      const prevVy = p.vy;
      for (let s = 0; s < sub && p.alive; s++) {
        if (!beam && !p.drilling) {
          p.vy += g * (sh.grav ?? 1) * h;
          p.vx += this.wind * 12 * (sh.wind ?? 1) * h;
          p.vy += this.updraft(p.x, p.y) * h;
          if (p.homing > 0 && p.vy > 0) this.home(p, h);
          if (p.diveX !== null) { p.vx += (p.diveX - p.x) * 6 * h; p.vx *= 1 - 3 * h; }
        }
        // EMP 띠: 지나가면 꺾임
        if (this.map.emp && !p.empHit) for (const b of this.gen.emp) if (p.y > b.y && p.y < b.y + b.h) { p.empHit = true; const a = Math.atan2(p.vy, p.vx) + (this.rng.next() < 0.5 ? -0.35 : 0.35); const v = Math.hypot(p.vx, p.vy); p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; this.emit({ k: 'sfx', id: 'emp' }); }
        const ox = p.x, oy = p.y;
        p.x += p.vx * h; p.y += p.vy * h;
        p.dist += Math.hypot(p.x - ox, p.y - oy);
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) { p.alive = false; this.log.push('nan-proj'); break; }
        if (p.x < -200 || p.x > this.t.w + 200 || p.y > this.t.h + 80) { p.alive = false; if (p.y > this.hazardY) this.emit({ k: 'splash', x: p.x, y: Math.min(this.hazardY, this.t.h) }); break; }
        if (p.y > this.hazardY && this.map.hazard !== 'void') { p.alive = false; this.emit({ k: 'splash', x: p.x, y: this.hazardY }); break; }
        // 탱크 직격
        for (const v of this.units) {
          if (!v.alive || (v.id === p.owner && p.t < 0.4)) continue;
          if (Math.hypot(v.x - p.x, this.unitCy(v) - p.y) < this.unitR(v)) {
            if (sh.b?.sticky && !p.stuck) { p.stuck = true; p.vx = p.vy = 0; this.emit({ k: 'sfx', id: 'stick' }); break; }
            this.explode(p, p.x, p.y, v.id); break;
          }
        }
        if (!p.alive || p.stuck) break;
        // 지형
        if (this.t.solid(p.x, p.y)) {
          if (sh.b?.pierce) { if (this.rng.next() < 0.25) this.t.carve(p.x, p.y, 7, true); continue; }
          if (p.drill > 0) {
            if (!p.drilling) { p.drilling = true; const v = Math.hypot(p.vx, p.vy) || 1; p.vx = (p.vx / v) * 260; p.vy = (p.vy / v) * 260; this.emit({ k: 'sfx', id: 'drill' }); }
            p.drill -= Math.hypot(p.vx, p.vy) * h;
            this.t.carve(p.x, p.y, 9, false);
            if (p.drill <= 0) { this.explode(p, p.x, p.y, -1); }
            continue;
          }
          if (sh.b?.sticky && !p.stuck) { p.stuck = true; p.x = ox; p.y = oy; p.vx = p.vy = 0; this.emit({ k: 'sfx', id: 'stick' }); break; }
          if (p.bounces > 0) {
            const [nx, ny] = this.t.normal(p.x, p.y);
            const d = p.vx * nx + p.vy * ny;
            p.vx = (p.vx - 2 * d * nx) * 0.72; p.vy = (p.vy - 2 * d * ny) * 0.72;
            p.x = ox + nx * 2; p.y = oy + ny * 2;
            // 안쪽에 갇히면 빼냄
            let guard = 0; while (this.t.solid(p.x, p.y) && guard++ < 20) { p.x += nx * 2; p.y += ny * 2; }
            p.bounces--; p.bounced++;
            this.emit({ k: 'sfx', id: 'bounce' });
            if (sh.b?.explodeOnBounce) this.blast(p, p.x, p.y, sh.radius * 0.7, sh.dmg * 0.55 * p.dmgMul, -1, false);
            if (Math.hypot(p.vx, p.vy) < 60) this.explode(p, p.x, p.y, -1);
            continue;
          }
          this.explode(p, ox, oy, -1);
        }
      }
      if (!p.alive || p.stuck) continue;
      // 정점: 분열, 강하
      if (!p.apexDone && prevVy < 0 && p.vy >= 0 && !beam) {
        p.apexDone = true;
        this.onApex(p);
      }
      if (p.t > 0.02) { p.trail.push(p.x, p.y); if (p.trail.length > 48) p.trail.splice(0, 2); }
    }
    this.projs = this.projs.filter((p) => p.alive);
    // 카메라가 따라갈 곳: 가장 앞선 포탄
    if (this.projs.length) {
      const p = this.projs[0];
      this.focus = { x: p.x, y: p.y, zoom: 0.9 };
    }
  }

  private home(p: Proj, h: number) {
    let best: Unit | null = null, bd = 260;
    for (const v of this.units) {
      if (!v.alive || v.team === this.units[p.owner].team) continue;
      const d = Math.hypot(v.x - p.x, this.unitCy(v) - p.y);
      if (d < bd) { bd = d; best = v; }
    }
    if (!best) return;
    const ax = (best.x - p.x) / bd, ay = (this.unitCy(best) - p.y) / bd;
    const v = Math.hypot(p.vx, p.vy);
    p.vx += ax * v * p.homing * 2.2 * h; p.vy += ay * v * p.homing * 2.2 * h;
    const nv = Math.hypot(p.vx, p.vy); if (nv > 0) { p.vx *= v / nv; p.vy *= v / nv; }
  }

  private onApex(p: Proj) {
    const u = this.units[p.owner], sh = p.shot;
    const sp = sh.b?.splitApex;
    let n = sp ? sp.n : 0;
    const extra = !p.child && p.highLaunch ? Math.round(u.mods.apexSplit) : 0;
    if (p.child) return;
    if (n === 0 && extra === 0) return;
    const childShot: ShotDef = sp
      ? { ...sh, id: sh.id + '_c', dmg: sp.dmg, radius: sp.radius, b: { ...(sh.b ?? {}), splitApex: undefined, dive: undefined } }
      : { ...sh, id: sh.id + '_s', dmg: Math.round(sh.dmg * 0.45), radius: Math.round(sh.radius * 0.7), b: { ...(sh.b ?? {}), splitApex: undefined, meteor: undefined, orbital: undefined } };
    const total = n + extra;
    const spread = sp ? sp.spread : 60;
    const target = this.nearestEnemy(u, p.x);
    for (let i = 0; i < total; i++) {
      const f = total > 1 ? i / (total - 1) - 0.5 : 0;
      const vx = p.vx + f * spread * 4, vy = p.vy + this.rng.range(-20, 20);
      const c = this.spawnProj(u, childShot, p.x, p.y, vx, vy, p.dmgMul, true, { apexDone: true, highLaunch: p.highLaunch, t: p.t });
      if (sh.b?.dive && target) { c.diveX = target.x + f * 120; c.vy = 200; c.vx = 0; }
      if (u.mods.splitFire > 0) c.shot = { ...c.shot, b: { ...(c.shot.b ?? {}), napalm: { turns: Math.round(u.mods.splitFire), dps: 45, w: 70 } } };
    }
    if (sp) p.alive = false;
    this.emit({ k: 'sfx', id: 'split' });
    this.emit({ k: 'boom', x: p.x, y: p.y, r: 18, color: sh.color, fx: 'pop', big: false });
  }

  nearestEnemy(u: Unit, x: number): Unit | null {
    let best: Unit | null = null, bd = 1e9;
    for (const v of this.units) if (v.alive && v.team !== u.team) { const d = Math.abs(v.x - x); if (d < bd) { bd = d; best = v; } }
    return best;
  }

  // ---------- 폭발과 피해 ----------
  explode(p: Proj, x: number, y: number, directId: number) {
    if (!p.alive) return;
    p.alive = false;
    const sh = p.shot, u = this.units[p.owner], b = sh.b ?? {};
    if (p.dirt || b.build) {
      const r = (b.build ?? 80) * (p.dirt ? 1 : 1);
      this.t.add(x, y, p.dirt ? 85 : r, DIRT, (xx, yy) => this.units.some((v) => v.alive && Math.abs(v.x - xx) < 22 * v.scale && yy > v.y - 34 * v.scale && yy <= v.y + 1));
      this.emit({ k: 'boom', x, y, r: 50, color: '#c08a5a', fx: 'dirt', big: false });
      this.emit({ k: 'sfx', id: 'dirt' });
      if (p.tele) this.teleport(u, x, y);
      return;
    }
    if (b.smokeTp) {
      this.blast(p, x, y, sh.radius, sh.dmg * p.dmgMul, directId, true);
      this.teleport(u, x, y);
      u.stealth = 1;
      this.emit({ k: 'boom', x, y, r: 80, color: '#cfd3ff', fx: 'smoke', big: false });
      return;
    }
    const isUltBig = (this.selShot === 2 && !p.child) || sh.radius >= 100;
    this.blast(p, x, y, sh.radius, sh.dmg * p.dmgMul, directId, true);
    if (b.iceWall) {
      this.t.add(x, y - b.iceWall * 0.4, b.iceWall, ICE, (xx, yy) => this.units.some((v) => v.alive && Math.abs(v.x - xx) < 22 * v.scale && yy > v.y - 34 * v.scale && yy <= v.y + 1));
      this.emit({ k: 'freeze', x, y });
    }
    if (b.napalm || (u.mods.fireOnHit > 0 && !p.child)) {
      const n = b.napalm ?? { turns: Math.round(u.mods.fireOnHit), dps: 50, w: 110 };
      const gy = this.t.surface(Math.floor(x), Math.max(0, Math.floor(y - 40)));
      this.zones.push({ kind: 'fire', x: x - n.w / 2, y: Math.min(gy, this.t.h), w: n.w, turns: n.turns, dps: n.dps, owner: u.id });
      this.emit({ k: 'sfx', id: 'fire' });
    }
    if (b.meteor) {
      for (let i = 0; i < b.meteor.n; i++) {
        const mx = x + this.rng.range(-b.meteor.spreadX / 2, b.meteor.spreadX / 2);
        const ms: ShotDef = { ...sh, id: sh.id + '_m', dmg: b.meteor.dmg, radius: b.meteor.radius, b: { napalm: sh.id === 'meteor' ? { turns: 1, dps: 40, w: 60 } : undefined } };
        this.spawnProj(u, ms, mx + 120 * (i % 2 ? 1 : -1), -60 - i * 70, (i % 2 ? -1 : 1) * 90, 420, p.dmgMul, true, { apexDone: true, meteor: true });
      }
      this.emit({ k: 'sfx', id: 'meteor' });
    }
    if (b.orbital) {
      this.emit({ k: 'beam', x, w: b.orbital.w, color: sh.color });
      this.t.carveRect(x - b.orbital.w / 2, 0, x + b.orbital.w / 2, Math.min(this.t.h, y + 40));
      for (const v of this.units) if (v.alive && Math.abs(v.x - x) < b.orbital.w / 2 + this.unitR(v)) this.hitUnit(u, v, sh.dmg * p.dmgMul * 0.9, { direct: false, p, dist: 0 });
      this.emit({ k: 'shake', a: 18 }); this.emit({ k: 'stop', ms: 90 }); this.emit({ k: 'sfx', id: 'ion' });
    }
    if (b.cut) {
      this.t.carveRect(x - b.cut.w / 2, y - 40, x + b.cut.w / 2, Math.min(this.t.h, y + b.cut.depth));
      this.emit({ k: 'debris', x, y, n: 30, color: 0, vx: 0 });
      this.emit({ k: 'shake', a: 14 }); this.emit({ k: 'sfx', id: 'cut' });
    }
    if (b.blizzard) {
      for (const v of this.units) if (v.alive && v.team !== u.team && Math.hypot(v.x - x, this.unitCy(v) - y) < b.blizzard.r) { this.hitUnit(u, v, sh.dmg * p.dmgMul * 0.6, { direct: false, p, dist: 0 }); v.frozen = Math.max(v.frozen, 1); v.delay += 120; this.emit({ k: 'freeze', x: v.x, y: v.y }); }
      this.emit({ k: 'boom', x, y, r: b.blizzard.r, color: '#e6fbff', fx: 'blizzard', big: true });
    }
    if (p.tele) this.teleport(u, x, y);
    if (isUltBig) { this.emit({ k: 'shake', a: 16 }); }
  }

  private teleport(u: Unit, x: number, y: number) {
    if (!u.alive) return;
    const sx = clamp(x, 30, this.t.w - 30);
    let sy = Math.max(10, y - 40);
    while (sy > 10 && this.t.solid(sx, sy)) sy -= 4;
    this.emit({ k: 'tele', x: u.x, y: this.unitCy(u) });
    u.x = sx; u.y = sy; u.onGround = false; u.vx = 0; u.vy = 0; u.fallStart = sy;
    this.emit({ k: 'tele', x: sx, y: sy });
    this.emit({ k: 'sfx', id: 'tele' });
  }

  /** 폭발 하나: 지형 파기 + 범위 피해 + 넉백 */
  blast(p: Proj, x: number, y: number, radius: number, dmg: number, directId: number, main: boolean) {
    const u = this.units[p.owner], sh = p.shot;
    const r = radius * (1 + u.mods.radius);
    const tr = r * (sh.terrain ?? 1) * (1 + u.mods.terrain) * 0.95;
    const removed = this.t.carve(x, y, tr);
    this.stats[u.id].terrain += removed;
    if (u.mods.craterShield > 0 && u.alive) u.shield += (removed / 1000) * u.mods.craterShield;
    const collapsed = this.t.collapseBridges();
    for (const c of collapsed) { this.emit({ k: 'collapse', x0: c.x0, x1: c.x1, y: c.y0 }); this.emit({ k: 'sfx', id: 'collapse' }); }
    this.emit({ k: 'boom', x, y, r, color: sh.color, fx: sh.fx, big: r > 75 });
    this.emit({ k: 'debris', x, y, n: Math.min(40, 8 + Math.floor(removed / 120)), color: 1, vx: p.vx * 0.05 });
    this.emit({ k: 'sfx', id: r > 75 ? 'boom_big' : 'boom', v: Math.min(1, 0.5 + r / 120) });
    this.emit({ k: 'shake', a: Math.min(14, 2 + r / 10) });
    let hitAny = false;
    const knockMul = (sh.b?.knock ?? 1) * (1 + u.mods.knock);
    for (const v of this.units) {
      if (!v.alive) continue;
      const d = Math.hypot(v.x - x, this.unitCy(v) - y);
      const R = r + this.unitR(v);
      if (d > R && v.id !== directId) continue;
      const direct = v.id === directId;
      const fall = direct ? 1 : clamp(1 - Math.max(0, d - this.unitR(v) * 0.6) / R, 0, 1);
      const amt = dmg * (direct ? 1 : Math.max(0.2, Math.pow(fall, 0.85)));
      if (v.id === u.id && !direct) {
        // 자기 피해는 절반
        this.hitUnit(u, v, amt * 0.5, { direct: false, p, dist: 0 });
      } else if (v.team !== u.team || v.id !== u.id) {
        if (v.team === u.team && v.id !== u.id) this.hitUnit(u, v, amt * 0.5, { direct: false, p, dist: 0 });
        else { this.hitUnit(u, v, amt, { direct, p, dist: Math.abs(v.x - p.launchX) }); hitAny = true; }
      }
      // 넉백
      if (!v.turret && !v.cache && v.alive) {
        const dx = v.x - x, dy = this.unitCy(v) - y, l = Math.hypot(dx, dy) || 1;
        const k = r * 3.4 * knockMul * fall / Math.max(1, v.scale * v.scale);
        if (k > 40) {
          v.vx += (dx / l) * k; v.vy += Math.min(-k * 0.55, (dy / l) * k);
          v.onGround = false; v.fallStart = v.y;
          if (v.id !== u.id) { v.lastHitBy = u.id; v.lastHitTurn = this.turn; }
        }
      }
    }
    if (hitAny && main) this.turnHitAny = true;
    // 보급 상자 맞히면 쏜 사람이 받음
    for (const c of this.crates) if (c.alive && Math.hypot(c.x - x, c.y - 10 - y) < r + 20) this.takeCrate(c, u);
    // 맞은 뒤 땅이 사라진 탱크는 떨어짐
    for (const v of this.units) if (v.alive && v.onGround && !this.supported(v)) { v.onGround = false; v.fallStart = v.y; if (v.id !== u.id) { v.lastHitBy = u.id; v.lastHitTurn = this.turn; } }
  }

  hitUnit(att: Unit, v: Unit, amt: number, o: { direct: boolean; p?: Proj; dist: number }) {
    if (!v.alive || !(amt > 0)) return;
    const m = att.mods, p = o.p, sh = p?.shot;
    let mul = 1 + m.dmg;
    let crit = false;
    const enemy = v.team !== att.team;
    if (enemy) {
      if (o.direct) { mul += m.direct; if (sh?.b?.weak) mul *= sh.b.weak; }
      if (p && p.t >= 2.5 && (p.highLaunch || p.child)) { mul += 0.2 + m.highAngle; if (!this.usedHighAngleThisTurn) { this.usedHighAngleThisTurn = true; this.stats[att.id].highAngle++; this.usedHighAngle = this.usedHighAngle || att.ai < 0; this.emit({ k: 'banner', id: 'high' }); this.emit({ k: 'slow', t: 0.25 }); } }
      if (m.windDmg > 0) mul += m.windDmg * Math.min(1, Math.abs(this.wind) / 10);
      if (v.burn > 0) mul += m.burnCrit;
      if (v.frozen > 0) mul += m.frozenDmg;
      if (att.hp < att.maxHp * 0.35) mul += m.lowHpDmg;
      if (m.distDmg > 0) mul += m.distDmg * (o.dist / 500);
      if (sh?.b?.railDist && p) mul += sh.b.railDist * (p.dist / 100);
      if (this.rng.next() < m.crit) { crit = true; mul *= 1.6 + m.critMul; }
      if (p && p.bounced > 0 && !this.turnBounceHit) { this.turnBounceHit = true; this.stats[att.id].trick++; this.emit({ k: 'banner', id: 'trick' }); }
      if (o.direct && p && !p.child) { this.stats[att.id].direct++; if (att.ai < 0 || att.team === 0) this.directHits++; this.emit({ k: 'banner', id: 'direct' }); this.emit({ k: 'stop', ms: 85 }); }
    }
    let dmg = amt * mul * (1 - v.mods.armor);
    if (v.stealth > 0) { dmg *= 0.5; v.stealth = 0; }
    dmg = Math.round(Math.min(dmg, 99999));
    // 실드
    if (sh?.b?.emp && v.shield > 0) { v.shield = 0; v.delay += sh.b.delayHit ?? 0; }
    if (v.shield > 0) {
      const sb = 1 + m.shieldBreak;
      const absorbed = Math.min(v.shield, dmg * sb);
      v.shield -= absorbed; dmg -= absorbed / sb;
      this.emit({ k: 'hit', x: v.x, y: this.unitCy(v) - 26, dmg: Math.round(absorbed), crit: false, shield: true });
      dmg = Math.max(0, Math.round(dmg));
    }
    if (dmg > 0) this.damage(v, dmg, att.id, { crit });
    if (enemy) {
      this.stats[att.id].damage += dmg; this.stats[att.id].hits += o.direct ? 1 : 0;
      att.gauge = clamp(att.gauge + dmg * 0.12 * (1 + m.gauge), 0, 100);
      v.gauge = clamp(v.gauge + dmg * 0.08 * (1 + v.mods.gauge), 0, 100);
      if (m.lifesteal > 0 && att.alive) this.heal(att, dmg * m.lifesteal);
      if (v.mods.thorns > 0 && att.alive && att.id !== v.id) this.damage(att, Math.round(dmg * v.mods.thorns), v.id, {});
      if (sh?.b?.freeze || (m.freezeChance > 0 && this.rng.next() < m.freezeChance)) { v.frozen = Math.max(v.frozen, sh?.b?.freeze ?? 1); this.emit({ k: 'freeze', x: v.x, y: v.y }); }
      if (sh?.b?.delayHit) v.delay += sh.b.delayHit;
      if (m.poison > 0) { v.poison = 3; v.poisonDmg = m.poison; }
      if (sh?.b?.napalm || sh?.fx === 'fire') v.burn = Math.max(v.burn, 2);
      v.lastHitBy = att.id; v.lastHitTurn = this.turn;
    }
  }
  private usedHighAngleThisTurn = false;

  damage(v: Unit, dmg: number, by: number, o: { crit?: boolean; dot?: boolean }) {
    if (!v.alive || !(dmg > 0)) return;
    dmg = Math.round(dmg);
    v.hp -= dmg;
    v.face = 'hurt'; v.faceT = 1.2;
    this.emit({ k: 'hit', x: v.x, y: this.unitCy(v) - 30 * v.scale, dmg, crit: !!o.crit });
    if (o.crit) this.emit({ k: 'banner', id: 'crit' });
    if (!o.dot) { this.emit({ k: 'stop', ms: Math.min(90, 50 + dmg / 12) }); this.emit({ k: 'sfx', id: 'hit', v: Math.min(1, 0.4 + dmg / 300) }); }
    // 보스 광폭화
    if (v.boss && v.phase === 1 && v.hp > 0 && v.hp <= v.maxHp * 0.5) this.enrage(v);
    if (v.hp <= 0) { v.hp = 0; this.killUnit(v, false, by); }
  }

  heal(u: Unit, amt: number) {
    if (!u.alive) return;
    const a = Math.round(Math.min(u.maxHp - u.hp, amt));
    if (a <= 0) return;
    u.hp += a;
    this.emit({ k: 'hit', x: u.x, y: this.unitCy(u) - 30, dmg: a, crit: false, heal: true });
  }

  private enrage(b: Unit) {
    b.phase = 2;
    addMods(b.mods, b.boss!.rage.mods); capMods(b.mods);
    this.emit({ k: 'banner', id: 'rage', text: b.boss!.rage.name.en });
    this.emit({ k: 'shake', a: 20 }); this.emit({ k: 'sfx', id: 'rage' });
    const foes = this.enemiesOf(b);
    switch (b.boss!.rage.effect) {
      case 'lava': this.hazardY = Math.max(this.hazardY - 70, 300); break;
      case 'quake': for (let i = 0; i < 6; i++) this.t.carve(this.rng.range(100, this.t.w - 100), this.rng.range(400, 800), this.rng.range(30, 60)); for (const v of this.units) if (v.alive && !this.supported(v)) v.onGround = false; break;
      case 'freeze': for (const f of foes) { f.frozen = 1; this.emit({ k: 'freeze', x: f.x, y: f.y }); } break;
      case 'emp': for (const f of foes) { f.delay += 200; f.shield = 0; } break;
      case 'storm': this.weather = 'meteor'; this.weatherT = 30; this.wind = this.map.wind * Math.sign(this.wind || 1); break;
      case 'spawn': {
        for (let i = 0; i < 2; i++) {
          const s: UnitSpec = { team: b.team, tank: i ? 'bounce' : 'swarm', ai: 1, hpMul: 0.35, name: 'Larva' };
          const u = this.makeUnit(this.units.length, s, clamp(b.x + (i ? 120 : -120), 50, this.t.w - 50));
          u.scale = 0.75; u.delay = 200 + i * 100;
          this.placeOnGround(u);
          this.units.push(u); this.stats.push(emptyStats());
        }
        break;
      }
    }
  }

  killUnit(v: Unit, fell: boolean, by = v.lastHitBy) {
    if (!v.alive) return;
    v.alive = false; v.hp = 0;
    const killer = by >= 0 ? this.units[by] : null;
    const bungee = fell && v.lastHitBy >= 0 && v.lastHitBy !== v.id && this.units[v.lastHitBy].team !== v.team && this.turn - v.lastHitTurn <= 1;
    this.emit({ k: 'kill', unit: v.id, bungee });
    this.emit({ k: 'boom', x: v.x, y: fell ? Math.min(v.y, this.hazardY) : this.unitCy(v), r: 70 * v.scale, color: '#ffcf4a', fx: 'kill', big: true });
    this.emit({ k: 'sfx', id: v.boss ? 'boss_die' : 'kill' });
    this.emit({ k: 'shake', a: v.boss ? 26 : 12 });
    const credit = bungee ? this.units[v.lastHitBy] : killer;
    if (credit && credit.team !== v.team && !v.cache) {
      this.stats[credit.id].kills++;
      this.kills.push(v.id);
      if (credit.mods.killHeal > 0) this.heal(credit, credit.maxHp * credit.mods.killHeal);
      if (this.kills.length === 2) { this.stats[credit.id].double++; this.emit({ k: 'banner', id: 'double' }); }
      if (this.kills.length === 3) this.emit({ k: 'banner', id: 'triple' });
    }
    if (bungee && credit) {
      this.stats[credit.id].bungee++;
      if (credit.team === 0) this.usedBungee = true;
      this.emit({ k: 'banner', id: 'bungee' }); this.emit({ k: 'slow', t: 1.1 }); this.emit({ k: 'sfx', id: 'bungee' });
      if (credit.mods.bungeeTurn > 0 && credit.alive) this.extraTurn = credit.id;
    }
    if (v.cache) this.supplyLeft = this.units.filter((u) => u.cache && u.alive).length;
    for (const u of this.units) if (u.alive && u.team !== v.team) { u.face = 'win'; u.faceT = 1.5; }
  }

  supported(u: Unit): boolean {
    const w = 10 * u.scale;
    for (let dx = -w; dx <= w; dx += 2) if (this.t.solid(u.x + dx, u.y + 1) || this.t.solid(u.x + dx, u.y)) return true;
    return false;
  }

  private updateUnits() {
    const g = this.gravity();
    for (const u of this.units) {
      if (!u.alive) continue;
      if (u.recoil > 0) u.recoil = Math.max(0, u.recoil - DT * 4);
      if (u.faceT > 0) { u.faceT -= DT; if (u.faceT <= 0) u.face = u.hp < u.maxHp * 0.3 ? 'crisis' : 'idle'; }
      if (u.onGround) {
        if (!this.supported(u)) { u.onGround = false; u.fallStart = u.y; }
        else {
          // 땅에 파묻혔으면 위로 밀어냄
          let up = 0; while (this.t.solid(u.x, u.y - 1) && up < 40) { u.y--; up++; }
          // 완전히 묻혔으면(흙 둔덕, 얼음 방벽 아래) 위로 빠져나온다
          if (this.t.solid(u.x, u.y - 12 * u.scale) && this.t.solid(u.x, u.y - 24 * u.scale)) { let k = 0; while (k++ < 400 && (this.t.solid(u.x, u.y - 12 * u.scale) || this.t.solid(u.x, u.y - 24 * u.scale) || this.t.solid(u.x, u.y - 1))) u.y--; }
          // 경사 기울기
          const yl = this.footY(u.x - 12 * u.scale, u.y), yr = this.footY(u.x + 12 * u.scale, u.y);
          const target = Math.atan2(yr - yl, 24 * u.scale);
          u.tilt += (clamp(target, -0.6, 0.6) - u.tilt) * 0.25;
          // 얼음 미끄러짐
          const icy = this.map.ice || this.cfg.rule?.iceAll;
          if (icy && !u.turret && !u.cache && Math.abs(u.tilt) > 0.32 && this.t.get(u.x, u.y + 1) !== EMPTY && (this.t.get(u.x, u.y + 1) === ICE || this.cfg.rule?.iceAll)) {
            u.slide += Math.sign(u.tilt) * 40 * DT;
            u.slide = clamp(u.slide, -60, 60);
          } else u.slide *= 0.85;
          if (Math.abs(u.slide) > 1) {
            const nx = clamp(u.x + u.slide * DT, 20, this.t.w - 20);
            if (!this.t.solid(nx, u.y - 6)) { u.x = nx; while (!this.t.solid(u.x, u.y + 1) && u.y < this.t.h) { u.y++; if (u.y > this.hazardY) break; } }
            else u.slide = 0;
          }
        }
      }
      if (!u.onGround) {
        u.vy += g * DT;
        u.vx *= 1 - 0.6 * DT;
        const sp = Math.hypot(u.vx, u.vy);
        const sub = Math.max(1, Math.ceil((sp * DT) / 2));
        for (let s = 0; s < sub; s++) {
          const nx = u.x + (u.vx * DT) / sub, ny = u.y + (u.vy * DT) / sub;
          if (nx < 15 || nx > this.t.w - 15) { u.vx = -u.vx * 0.3; }
          else if (this.t.solid(nx, ny - 8 * u.scale) && u.vy < 0) { u.vy = 0; u.vx *= 0.5; }
          else if (this.t.solid(nx, ny - 10 * u.scale) && Math.abs(u.vx) > 0) { u.vx = -u.vx * 0.25; }
          else { u.x = nx; u.y = ny; }
          if (u.vy >= 0 && this.supported(u)) {
            const drop = u.y - u.fallStart;
            // 착지 탄성
            if (u.vy > 260 && Math.abs(u.vx) > 30) { u.vy = -u.vy * 0.18; u.vx *= 0.5; this.emit({ k: 'sfx', id: 'land' }); }
            else {
              u.vy = 0; u.vx = 0; u.onGround = true;
              if (drop > 140 && !u.cache) this.damage(u, Math.min(150, (drop - 140) * 0.25), u.lastHitBy, { dot: true });
              this.emit({ k: 'sfx', id: 'land', v: 0.5 });
              this.emit({ k: 'debris', x: u.x, y: u.y, n: 6, color: 1, vx: 0 });
            }
            break;
          }
        }
        if (!Number.isFinite(u.x) || !Number.isFinite(u.y)) { this.log.push('nan-unit'); u.x = this.t.w / 2; u.y = 0; }
      }
      // 위험 구역(용암, 물, 산성, 허공)
      if (u.y > this.hazardY + 6 || u.y > this.t.h + 30) {
        this.emit({ k: 'splash', x: u.x, y: Math.min(this.hazardY, this.t.h) });
        this.killUnit(u, true);
      }
    }
  }

  private footY(x: number, y: number): number {
    for (let d = -20; d < 30; d++) if (this.t.solid(x, y + d)) return y + d;
    return y + 30;
  }

  private updateCrates() {
    const g = this.gravity();
    for (const c of this.crates) {
      if (!c.alive) continue;
      c.t += DT;
      if (!c.landed) {
        c.vy = Math.min(c.vy + g * DT * 0.2, 110);
        c.y += c.vy * DT;
        if (this.t.solid(c.x, c.y)) { c.landed = true; while (this.t.solid(c.x, c.y - 1) && c.y > 0) c.y--; this.emit({ k: 'sfx', id: 'land', v: 0.4 }); }
        if (c.y > this.hazardY || c.y > this.t.h) { c.alive = false; this.emit({ k: 'splash', x: c.x, y: this.hazardY }); }
      } else if (!this.t.solid(c.x, c.y + 1)) { c.landed = false; c.vy = 0; }
      // 탱크가 닿으면 획득
      for (const u of this.units) if (u.alive && !u.cache && !u.turret && Math.abs(u.x - c.x) < 28 * u.scale && Math.abs(u.y - c.y) < 34) { this.takeCrate(c, u); break; }
    }
    this.crates = this.crates.filter((c) => c.alive);
  }

  private takeCrate(c: Crate, u: Unit) {
    if (!c.alive || !u.alive) return;
    c.alive = false;
    const bonus = 1 + u.mods.supplyBonus;
    if (c.kind === 'heal') this.heal(u, u.maxHp * 0.25 * bonus);
    else if (c.kind === 'ss') u.gauge = clamp(u.gauge + 50 * bonus, 0, 100);
    else {
      const ids = ['double', 'overcharge', 'barrier', 'magnet', 'scope'];
      const id = ids[this.rng.int(0, ids.length - 1)];
      const ex = u.items.find((i) => i.id === id);
      if (ex) ex.uses++; else if (u.items.length < 5) u.items.push({ id, uses: 1 }); else u.shield += 150 * bonus;
    }
    this.stats[u.id].crates++;
    this.emit({ k: 'crate', x: c.x, kind: c.kind, unit: u.id });
    this.emit({ k: 'sfx', id: 'crate' });
  }

  // ---------- 턴 끝 ----------
  private afterShot() {
    const u = this.cur;
    let cost = 400;
    if (u) {
      const shot = u.shots[this.selShot] ?? u.shots[0];
      cost = (shot?.delay ?? 600);
    }
    this.endAction(cost);
  }

  endAction(cost: number) {
    const u = this.cur;
    if (u && u.alive) {
      u.delay += cost * (1 - u.mods.delay) + this.moved * 1.2;
      // 고지 점령
      if (this.cfg.obj.type === 'hill' && u.team === 0 && this.gen.hill && u.x > this.gen.hill.x && u.x < this.gen.hill.x + this.gen.hill.w) { u.hillTurns++; this.hillProgress++; this.emit({ k: 'sfx', id: 'flag' }); }
      if (u.hp < u.maxHp * 0.3) u.face = 'crisis';
    }
    this.usedHighAngleThisTurn = false;
    this.turnBounceHit = false;
    if (u) this.stats[u.id].turns++;
    // 화염, 포자 장판
    for (const z of this.zones) {
      for (const v of this.units) if (v.alive && v.x > z.x && v.x < z.x + z.w && Math.abs(v.y - z.y) < 60) {
        const o = this.units[z.owner];
        if (z.kind === 'fire' && o && o.team === v.team) continue;
        v.burn = z.kind === 'fire' ? 2 : v.burn;
        this.damage(v, z.dps, z.owner, { dot: true });
      }
    }
    if (u) this.zones.forEach((z) => { if (z.owner === u.id || z.kind === 'spore') z.turns -= 0.5; });
    this.zones = this.zones.filter((z) => z.turns > 0);
    for (const v of this.units) if (v.alive && v.burn > 0 && u && v.id === u.id) v.burn--;
    // 포자 구름
    if (this.map.spores) for (const s of this.gen.spores) for (const v of this.units) if (v.alive && !v.cache && Math.hypot(v.x - s.x, v.y - s.y) < s.r && u && v.id === u.id) this.damage(v, 35, -1, { dot: true });
    if (this.checkEnd()) return;
    // 서든데스
    if (this.turn >= this.sdStart) {
      if (!this.sudden) { this.sudden = true; this.emit({ k: 'banner', id: 'sudden' }); this.emit({ k: 'sfx', id: 'sudden' }); }
      this.hazardY = Math.max(260, this.hazardY - 16);
      if (this.map.hazard === 'void' || this.map.spores) {
        // 침식: 양끝에서 깎아 들어옴
        const k = this.turn - this.sdStart + 1;
        this.t.carveRect(0, 0, 22 * k, this.t.h); this.t.carveRect(this.t.w - 22 * k, 0, this.t.w, this.t.h);
        for (const v of this.units) if (v.alive && !this.supported(v)) v.onGround = false;
      }
    }
    // 날씨 이벤트, 보급 상자
    const every = this.cfg.rule?.supplyEvery;
    let spawned = false;
    if (!this.cfg.tutorial && (this.turn >= this.crateNext || (every && this.turn % every === 0))) {
      this.crateNext = this.turn + this.rng.int(3, 4);
      const kinds: Crate['kind'][] = ['heal', 'ss', 'item'];
      const x = this.rng.range(120, this.t.w - 120);
      this.crates.push({ id: ++this.cid, x, y: -40, vy: 30, kind: kinds[this.rng.int(0, 2)], landed: false, alive: true, t: 0 });
      this.emit({ k: 'banner', id: 'supply' });
      this.focus = { x, y: 300, zoom: 0.8 };
      spawned = true;
    }
    if (!this.cfg.tutorial && this.turn >= this.weatherNext) {
      this.weatherNext = this.turn + this.rng.int(5, 7);
      const w = this.rng.pick(['tornado', 'magnet', 'meteor'] as const);
      this.weather = w; this.weatherT = 8;
      this.emit({ k: 'banner', id: 'weather', text: w });
      if (w === 'tornado') this.wind = (this.rng.next() < 0.5 ? -1 : 1) * Math.max(6, this.map.wind || 6);
      if (w === 'meteor') {
        const ms: ShotDef = { id: 'wx_meteor', name: { ko: '유성', en: 'Meteor' }, desc: { ko: '', en: '' }, dmg: 70, radius: 40, delay: 0, fx: 'meteor', color: '#ffb347' };
        const any = this.alive()[0];
        if (any) {
          const neutral = this.units.find((x) => x.cache) ?? any;
          for (let i = 0; i < 5; i++) this.spawnProj(neutral, ms, this.rng.range(100, this.t.w - 100), -80 - i * 90, this.rng.range(-60, 60), 300, 1, true, { apexDone: true, meteor: true });
          // 유성은 아무 편도 아님: owner 팀 판정에서 빠지게 별도 처리
          for (const p of this.projs) if (p.shot.id === 'wx_meteor') p.owner = neutral.id;
          this.setPhase('flight');
          this.actor = -1;
          return;
        }
      }
    }
    if (spawned) { this.setPhase('event'); return; }
    this.nextTurn();
  }

  checkEnd(): boolean {
    if (this.phase === 'over') return true;
    const o = this.cfg.obj;
    const humanTeam = 0;
    const mine = this.alive(humanTeam).length;
    const teams = new Set(this.alive().map((u) => u.team));
    if (this.cfg.mode === 'arena' || this.cfg.mode === 'daily' && false) {
      if (teams.size <= 1) { this.finish(teams.size ? [...teams][0] : -1); return true; }
      return false;
    }
    if (mine === 0) { this.finish(1); return true; }
    const foes = this.alive().filter((u) => u.team !== humanTeam && !u.turret);
    switch (o.type) {
      case 'boss': if (!this.units.some((u) => u.boss && u.alive)) { this.finish(0); return true; } break;
      case 'survive': if (this.playerTurns >= o.turns && this.phase !== 'aim') { this.finish(0); return true; } break;
      case 'supply': if (this.units.filter((u) => u.cache).every((u) => !u.alive)) { this.finish(0); return true; } break;
      case 'hill': if (this.hillProgress >= o.turns) { this.finish(0); return true; } break;
    }
    if (foes.length === 0 && o.type !== 'supply') { this.finish(0); return true; }
    if (foes.length === 0 && o.type === 'supply' && this.units.filter((u) => u.cache && u.alive).length === 0) { this.finish(0); return true; }
    if (o.type === 'supply' && foes.length === 0) { /* 적이 다 죽어도 보급품은 부숴야 함: 계속 */ }
    return false;
  }

  finish(winTeam: number) {
    if (this.phase === 'over') return;
    this.winner = winTeam;
    this.result = winTeam === 0 ? 'win' : 'lose';
    this.projs = []; this.burstQ = [];
    this.setPhase('over');
    this.emit({ k: 'banner', id: winTeam === 0 || this.cfg.mode === 'arena' ? 'win' : 'lose' });
    for (const u of this.units) if (u.alive) { u.face = u.team === winTeam ? 'win' : 'sad'; u.faceT = 99; }
  }

  takeEvents(): Ev[] { const e = this.events; this.events = []; return e; }
}
