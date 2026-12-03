// 시뮬 봇 분석: npm run sim -- <섬 단계당 판 수, 기본 40>
// 봇: 균형(기준), 뭉치기 편향, 퍼지기 편향, 무작위. 단계 1~8, 아군 [4,2,1]
import { genIsland } from '../src/sim/gen';
import { RULES } from '../src/sim/config';
// 실험용: RULES_JSON='{"actionsPerTurn":2}' npm run sim
Object.assign(RULES, JSON.parse(process.env.RULES_JSON || '{}'));
const ONLY = process.env.BOTS ? process.env.BOTS.split(',') : null;
import { playGame, greedyBot, randomBot, W_BALANCED, W_CLUMP, W_SPREAD, Bot, GameResult } from '../src/sim/bot';

const N = Number(process.argv[2] || 40);
const ROSTER = (process.argv[3] || '4,2,1').split(',').map(Number);
const bots: [string, (seed: number) => Bot][] = [
  ['균형', () => greedyBot(W_BALANCED)],
  ['뭉치기', () => greedyBot(W_CLUMP)],
  ['퍼지기', () => greedyBot(W_SPREAD)],
  ['무작위', (seed) => randomBot(seed)],
];

const t0 = Date.now();
const kindsTotal: Record<string, Record<string, number>> = {};
console.log(`아군 ${ROSTER.join('+')}, 단계당 ${N}판\n`);
console.log('봇      단계  승률   평균턴  남은질량  잃은질량  적끼리  합체  자기분열');
for (const [name, mk] of bots) {
  if (ONLY && !ONLY.includes(name)) continue;
  const kt: Record<string, number> = (kindsTotal[name] = {});
  for (let lv = 1; lv <= 8; lv++) {
    const rs: GameResult[] = [];
    for (let seed = 1; seed <= N; seed++) rs.push(playGame(genIsland(seed, lv, ROSTER), mk(seed)));
    const wins = rs.filter((r) => r.result === 1);
    for (const r of rs) for (const [k, v] of Object.entries(r.kinds)) kt[k] = (kt[k] || 0) + v;
    const avg = (f: (r: GameResult) => number, arr = rs) => (arr.length ? arr.reduce((a, r) => a + f(r), 0) / arr.length : 0);
    console.log(
      `${name.padEnd(5)}  ${String(lv).padStart(3)}  ${(100 * wins.length / rs.length).toFixed(0).padStart(4)}%  ${avg((r) => r.turns, wins).toFixed(1).padStart(6)}  ${avg((r) => r.pMassEnd, wins).toFixed(1).padStart(7)}  ${avg((r) => r.stats.pMassLost).toFixed(1).padStart(7)}  ${avg((r) => r.stats.ff).toFixed(2).padStart(6)}  ${avg((r) => r.stats.merges).toFixed(1).padStart(4)}  ${avg((r) => r.stats.selfSplits).toFixed(2).padStart(6)}`,
    );
  }
}
console.log('\n행동 결과 비율(지배 전략 확인: 한 종류가 60%를 넘으면 경고)');
for (const [name, kt] of Object.entries(kindsTotal)) {
  const tot = Object.values(kt).reduce((a, b) => a + b, 0);
  const parts = Object.entries(kt).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / tot).toFixed(0)}%`);
  const top = Math.max(...Object.values(kt)) / tot;
  console.log(`${name}: ${parts.join(', ')}${top > 0.6 ? '  ← 경고' : ''}`);
}
console.log(`\n${((Date.now() - t0) / 1000).toFixed(1)}초`);
