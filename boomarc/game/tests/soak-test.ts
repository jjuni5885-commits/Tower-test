// 자동 시험: 전 맵 x 전 탱크 x 카드 중첩 조합으로 AI 대 AI 경기를 고속으로 돌려 무결성을 확인한다
// 실행: npm run soak  (인자: 경기 수 배수, 기본 1 = 64 + 보스 6 + 난투 8 + 2v2 8 + 캠페인 30)
import { Match, type UnitSpec, type MatchConfig } from '../src/sim/match';
import { AiBrain } from '../src/sim/ai';
import { MAPS } from '../src/data/maps';
import { TANKS } from '../src/data/tanks';
import { BOSSES } from '../src/data/bosses';
import { CARDS } from '../src/data/cards';
import { ITEMS } from '../src/data/items';
import { STAGES } from '../src/data/campaign';
import { DAILY_RULES } from '../src/data/progress';
import { Rng } from '../src/core/rng';
import { buildStageConfig } from '../src/game/modes';

interface Fail { name: string; why: string }
const fails: Fail[] = [];
let games = 0, totalTurns = 0, totalSimSec = 0, watchdogs = 0, maxTurns = 0;
const t0 = Date.now();
const durations: number[] = [];

function run(name: string, cfg: MatchConfig, brains = true) {
  const m = new Match(cfg);
  const ai = m.units.map(() => new AiBrain());
  let steps = 0, stuckT = 0, lastTurn = 0, lastPhase = m.phase;
  const LIMIT = 60 * 60 * 25; // 시뮬 25분
  const fail = (why: string) => { fails.push({ name, why }); };
  try {
    while (m.phase !== 'over' && steps < LIMIT) {
      const c = m.cur;
      if (c && m.phase === 'aim') {
        if (c.ai < 0) c.ai = 1; // 시험에서는 사람 자리도 AI
        if (brains) ai[c.id]?.update(m, true);
      }
      m.step();
      m.takeEvents();
      steps++;
      // 무결성 검사
      for (const u of m.units) {
        if (!Number.isFinite(u.x) || !Number.isFinite(u.y) || !Number.isFinite(u.hp) || !Number.isFinite(u.delay) || !Number.isFinite(u.gauge) || !Number.isFinite(u.shield)) { fail(`NaN unit ${u.name} x=${u.x} y=${u.y} hp=${u.hp}`); throw new Error('nan'); }
        if (u.hp > u.maxHp + 1) { fail(`hp overflow ${u.name} ${u.hp}/${u.maxHp}`); throw new Error('hp'); }
        if (u.alive && (u.x < 0 || u.x > m.t.w)) { fail(`unit out of bounds ${u.name} x=${u.x}`); throw new Error('oob'); }
      }
      for (const p of m.projs) if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx)) { fail('NaN proj'); throw new Error('nanp'); }
      for (const e of m.events) if (e.k === 'hit' && (!Number.isFinite(e.dmg) || e.dmg > 20000)) { fail(`damage runaway ${e.dmg}`); throw new Error('dmg'); }
      // 소프트락: 같은 턴, 같은 단계로 너무 오래
      if (m.turn !== lastTurn || m.phase !== lastPhase) { lastTurn = m.turn; lastPhase = m.phase; stuckT = 0; } else stuckT++;
      if (stuckT > 60 * 45) { fail(`softlock phase=${m.phase} turn=${m.turn}`); throw new Error('softlock'); }
      if (m.turn > 400) { fail(`turn explosion ${m.turn}`); throw new Error('turns'); }
    }
    if (m.phase !== 'over') fail(`no result after ${(steps / 3600).toFixed(1)} sim-min, turn ${m.turn}`);
  } catch (e) {
    if (!(e instanceof Error) || !['nan', 'hp', 'oob', 'nanp', 'dmg', 'softlock', 'turns'].includes(e.message)) fail('CRASH ' + (e instanceof Error ? e.stack?.split('\n').slice(0, 4).join(' | ') : String(e)));
  }
  // 터널링 검사: 단단한 지형 속에 탱크가 박혀 있지 않은지
  for (const u of m.units) if (u.alive && m.t.solid(u.x, u.y - 12 * u.scale) && m.t.solid(u.x, u.y - 24 * u.scale)) fail(`unit buried ${u.name}`);
  watchdogs += m.log.filter((l) => l.startsWith('watchdog')).length;
  if (m.log.some((l) => l.startsWith('nan'))) fail('nan logged');
  games++; totalTurns += m.turn; maxTurns = Math.max(maxTurns, m.turn); totalSimSec += steps / 60;
  durations.push(steps / 60);
  return m;
}

const mult = Number(process.argv[2] ?? 1);
const rng = new Rng(20261130);
const cardIds = CARDS.map((c) => c.id);
const itemIds = ITEMS.map((i) => i.id);
const pickCards = (n: number) => Array.from({ length: n }, () => CARDS[rng.int(0, cardIds.length - 1)].mods);
const pickItems = () => rng.shuffle([...itemIds]).slice(0, 4);

for (let rep = 0; rep < mult; rep++) {
  // 1) 전 맵 x 전 탱크, 카드 다중 중첩
  for (const map of MAPS) for (const tank of TANKS) {
    const foe = TANKS[rng.int(0, TANKS.length - 1)];
    const units: UnitSpec[] = [
      { team: 0, tank: tank.id, ai: rng.int(0, 3), mods: pickCards(rng.int(2, 12)), items: pickItems() },
      { team: 1, tank: foe.id, ai: rng.int(0, 3), mods: pickCards(rng.int(0, 6)), items: pickItems() },
    ];
    run(`${map.id}/${tank.id} vs ${foe.id}`, { map: map.id, seed: rng.int(1, 1e9), units, obj: { type: 'destroy' }, turnTime: 20, mode: 'arena', rule: rng.chance(0.3) ? rng.pick(DAILY_RULES) : undefined });
  }
  // 2) 보스전
  for (const b of BOSSES) {
    run(`boss ${b.id}`, { map: 'citadel', seed: rng.int(1, 1e9), units: [{ team: 0, tank: rng.pick(TANKS).id, ai: 3, mods: pickCards(8), items: pickItems() }, { team: 0, tank: rng.pick(TANKS).id, ai: 3, mods: pickCards(8) }, { team: 1, boss: b.id, ai: 2 }], obj: { type: 'boss' }, turnTime: 20, mode: 'campaign' });
  }
  // 3) 4인 난투, 2v2
  for (let i = 0; i < 8; i++) {
    const map = rng.pick(MAPS).id;
    run(`ffa ${map}`, { map, seed: rng.int(1, 1e9), units: [0, 1, 2, 3].map((t) => ({ team: t, tank: rng.pick(TANKS).id, ai: rng.int(0, 3), mods: pickCards(rng.int(0, 5)), items: pickItems() })), obj: { type: 'destroy' }, turnTime: 20, mode: 'arena' });
    run(`2v2 ${map}`, { map, seed: rng.int(1, 1e9), units: [0, 0, 1, 1].map((t) => ({ team: t, tank: rng.pick(TANKS).id, ai: rng.int(0, 3), items: pickItems() })), obj: { type: 'destroy' }, turnTime: 20, mode: 'arena' });
  }
  // 4) 캠페인 30스테이지(목표 종류 전부)
  for (const s of STAGES) {
    const cfg = buildStageConfig(s, rng.pick(TANKS).id, pickItems(), []);
    cfg.seed += rep;
    run(`stage ${s.id} (${s.obj.type})`, cfg);
  }
}

const sec = (Date.now() - t0) / 1000;
durations.sort((a, b) => a - b);
const med = durations[Math.floor(durations.length / 2)] ?? 0;
console.log(`\n=== BOOMARC soak test ===`);
console.log(`games: ${games}  wall: ${sec.toFixed(1)}s  sim: ${(totalSimSec / 60).toFixed(1)} min`);
console.log(`avg turns: ${(totalTurns / Math.max(1, games)).toFixed(1)}  max turns: ${maxTurns}  median sim length: ${(med / 60).toFixed(1)} min (AI fast mode, no animation pauses)`);
console.log(`watchdog recoveries: ${watchdogs}`);
console.log(`failures: ${fails.length}`);
for (const f of fails.slice(0, 40)) console.log('  FAIL', f.name, '->', f.why);
process.exit(fails.length ? 1 : 0);
