// 런(섬 8개 연속) 시뮬: npm run run -- <런 수>
import { genIsland, nextRoster } from '../src/sim/gen';
import { RULES } from '../src/sim/config';
import { offer, enemyMut, modsFor } from '../src/game/mutations';
import { actionsOf } from '../src/sim/rules';
const MUTS = process.env.MUTS !== '0';
import { playGame, greedyBot, randomBot, W_BALANCED, W_SPREAD, W_CLUMP, Bot } from '../src/sim/bot';
Object.assign(RULES, JSON.parse(process.env.RULES_JSON || '{}'));
const N = Number(process.argv[2] || 50);
const bots: [string, (seed: number) => Bot][] = [['균형', () => greedyBot(W_BALANCED)], ['뭉치기', () => greedyBot(W_CLUMP)], ['퍼지기', () => greedyBot(W_SPREAD)], ['무작위', (s) => randomBot(s)]];
const t0 = Date.now();
for (const [name, mk] of bots) {
  const reached = new Array(10).fill(0);
  let turns = 0, clears = 0, chains = 0;
  for (let seed = 1; seed <= N; seed++) {
    let roster = [4, 2, 1];
    const muts: Record<string, number> = {};
    let i = 1;
    for (; i <= 8; i++) {
      if (MUTS && i > 1) { const o = offer(seed, i, muts); const m = o[(seed + i) % o.length]; if (m) muts[m.id] = (muts[m.id] || 0) + 1; }
      const foe = MUTS ? enemyMut(seed, i) : null;
      const st = genIsland(seed * 101 + i, i, roster, foe?.id === 'cats' ? 2 : 0);
      st.mods = MUTS ? modsFor(muts, foe) : {}; st.actionsLeft = actionsOf(st);
      const r = playGame(st, mk(seed * 7 + i));
      turns += r.turns; chains += r.stats.chain;
      if (r.result !== 1) break;
      roster = nextRoster(r.survivors, RULES.runRegen, RULES.runMaxMass);
    }
    reached[i]++;
    if (i > 8) clears++;
  }
  const dist = reached.slice(1, 10).map((v, k) => `${k + 1 > 8 ? '클리어' : k + 1 + '섬'} ${v}`).join(', ');
  console.log(`${name}: 클리어 ${(100 * clears / N).toFixed(0)}%, 런당 평균 ${(turns / N).toFixed(0)}턴, 연쇄 ${(chains / N).toFixed(1)}회 | 끝난 곳: ${dist}`);
}
console.log(`${((Date.now() - t0) / 1000).toFixed(1)}초`);
