import type { StageDef, EnemySpec, Objective, StarRule, T2 } from './types';

// 스토리 캠페인 6장 x 5스테이지. 3스테이지는 중간 보스(정예), 5스테이지는 거대 보스
export const CHAPTERS: { id: number; name: T2; map: string; boss: string }[] = [
  { id: 1, name: { ko: '구름섬 원정', en: 'Isles Above' }, map: 'sky', boss: 'gigaclaw' },
  { id: 2, name: { ko: '불타는 협곡', en: 'Canyon of Fire' }, map: 'magma', boss: 'magmaw' },
  { id: 3, name: { ko: '얼어붙은 전선', en: 'Frozen Front' }, map: 'glacier', boss: 'tuskbreaker' },
  { id: 4, name: { ko: '네온의 밤', en: 'Neon Nights' }, map: 'neon', boss: 'voltspire' },
  { id: 5, name: { ko: '모래와 늪', en: 'Sand and Swamp' }, map: 'desert', boss: 'scarab' },
  { id: 6, name: { ko: '강철 요새', en: 'Iron Bastion' }, map: 'citadel', boss: 'overlord' },
];

type Row = [map: string, ko: string, en: string, obj: Objective, enemies: EnemySpec[], stars: [StarRule, StarRule, StarRule], introKo: string, introEn: string, allies?: EnemySpec[]];
const E = (tank: string, ai: number, hp?: number): EnemySpec => ({ tank, ai, hp });
const B = (boss: string, ai: number): EnemySpec => ({ boss, ai });
const W: StarRule = { type: 'win' };

const ROWS: Row[] = [
  // 1장 구름섬
  ['sky', '첫 포성', 'First Boom', { type: 'destroy' }, [E('vulcan', 0, 0.7)], [W, { type: 'turns', n: 6 }, { type: 'hp', pct: 60 }], '구름 위 섬에 고철 포대가 나타났다. 날려 버리자!', 'Scrap gunners on the isles. Blast them off!'],
  ['sky', '낭떠러지 수업', 'Edge Lesson', { type: 'destroy' }, [E('vulcan', 0, 0.8), E('swarm', 0, 0.7)], [W, { type: 'bungee' }, { type: 'turns', n: 9 }], '섬 끝에 선 적은 땅만 날려도 떨어진다', 'Foes near the edge fall if you blast the ground'],
  ['sky', '정예 포수', 'Elite Gunner', { type: 'destroy' }, [E('swarm', 1, 2.0)], [W, { type: 'highAngle' }, { type: 'hp', pct: 50 }], '하늘섬 정예 포수. 체력이 두 배다', 'An elite gunner with double armor'],
  ['sky', '보급선 습격', 'Supply Raid', { type: 'supply', n: 3 }, [E('vulcan', 1, 0.9), E('vulcan', 0, 0.9)], [W, { type: 'turns', n: 10 }, { type: 'noItem' }], '적 보급품 3개를 부숴라', 'Destroy 3 enemy supply caches'],
  ['sky', '집게 요새', 'The Pincer', { type: 'boss' }, [B('gigaclaw', 1)], [W, { type: 'hp', pct: 40 }, { type: 'direct', n: 3 }], '거대한 집게 전차가 섬을 흔든다!', 'A giant crab tank shakes the isles!'],
  // 2장 마그마
  ['magma', '뜨거운 환영', 'Hot Welcome', { type: 'destroy' }, [E('inferno', 1, 0.9), E('vulcan', 1, 0.9)], [W, { type: 'turns', n: 10 }, { type: 'hp', pct: 50 }], '상승 기류가 포탄을 띄운다. 바람만 보지 말 것', 'Updrafts lift shells. Watch more than the wind'],
  ['magma', '용암 위 버티기', 'Hold the Ledge', { type: 'survive', turns: 8 }, [E('swarm', 1), E('inferno', 1)], [W, { type: 'hp', pct: 40 }, { type: 'bungee' }], '8턴 동안 살아남아라', 'Survive for 8 turns'],
  ['magma', '협곡 수문장', 'Gatekeeper', { type: 'destroy' }, [E('drill', 2, 2.2)], [W, { type: 'highAngle' }, { type: 'turns', n: 9 }], '드릴 정예가 길을 막았다', 'An elite driller blocks the pass'],
  ['magma', '고지 탈환', 'Take the Peak', { type: 'hill', turns: 3 }, [E('vulcan', 1), E('inferno', 1)], [W, { type: 'turns', n: 12 }, { type: 'noItem' }], '깃발 언덕을 3턴 점령하라', 'Hold the flag hill for 3 turns'],
  ['magma', '아궁이 전차', 'The Furnace', { type: 'boss' }, [B('magmaw', 1)], [W, { type: 'hp', pct: 40 }, { type: 'direct', n: 3 }], '용암을 먹고 자란 괴물 전차!', 'A monster engine fed on lava!'],
  // 3장 빙하
  ['glacier', '얼음판 결투', 'Ice Duel', { type: 'destroy' }, [E('frost', 1), E('vulcan', 1)], [W, { type: 'bungee' }, { type: 'turns', n: 10 }], '얼음 경사에서는 미끄러진다', 'Tanks slide on icy slopes'],
  ['glacier', '무너지는 다리', 'Falling Bridges', { type: 'destroy' }, [E('swarm', 2), E('frost', 1)], [W, { type: 'bungee' }, { type: 'hp', pct: 50 }], '다리를 부수면 위에 선 적이 떨어진다', 'Break a bridge to drop whoever stands on it'],
  ['glacier', '설원의 사냥꾼', 'Snow Hunter', { type: 'destroy' }, [E('shadow', 2, 2.2)], [W, { type: 'highAngle' }, { type: 'turns', n: 9 }], '보이지 않는 저격 정예', 'An elite sniper hides in the snow'],
  ['glacier', '보급 차단', 'Cut the Line', { type: 'supply', n: 4 }, [E('frost', 2), E('bounce', 1)], [W, { type: 'turns', n: 11 }, { type: 'noItem' }], '보급품 4개를 부숴라', 'Destroy 4 supply caches'],
  ['glacier', '빙하 가르는 엄니', 'Tuskbreaker', { type: 'boss' }, [B('tuskbreaker', 2)], [W, { type: 'hp', pct: 40 }, { type: 'direct', n: 3 }], '거대한 엄니가 빙하를 가른다!', 'Giant tusks split the glacier!'],
  // 4장 네온
  ['neon', '옥상 전쟁', 'Rooftop War', { type: 'destroy' }, [E('arc', 2), E('swarm', 2)], [W, { type: 'turns', n: 10 }, { type: 'hp', pct: 50 }], 'EMP 띠를 지나면 포탄이 꺾인다', 'EMP bands bend shells that cross them'],
  ['neon', '밤샘 버티기', 'All-Nighter', { type: 'survive', turns: 9 }, [E('arc', 2), E('bounce', 2), E('vulcan', 1)], [W, { type: 'hp', pct: 35 }, { type: 'highAngle' }], '세 대의 추격을 9턴 버텨라', 'Survive three hunters for 9 turns'],
  ['neon', '네온 정예', 'Neon Elite', { type: 'destroy' }, [E('bounce', 2, 2.3)], [W, { type: 'direct', n: 2 }, { type: 'turns', n: 9 }], '튕기는 폭탄의 달인', 'A master of ricochets'],
  ['neon', '송신탑 점령', 'Seize the Tower', { type: 'hill', turns: 3 }, [E('arc', 2), E('shadow', 2)], [W, { type: 'turns', n: 12 }, { type: 'noItem' }], '송신탑 언덕을 3턴 지켜라', 'Hold the tower hill for 3 turns'],
  ['neon', '첨탑 병기', 'The Spire', { type: 'boss' }, [B('voltspire', 2)], [W, { type: 'hp', pct: 40 }, { type: 'direct', n: 3 }], '도시 꼭대기의 전기 첨탑이 깨어났다!', 'The electric spire awakens!'],
  // 5장 사막, 정글
  ['desert', '모래 폭풍', 'Sandstorm', { type: 'destroy' }, [E('inferno', 2), E('shadow', 2)], [W, { type: 'turns', n: 10 }, { type: 'hp', pct: 50 }], '돌풍이 턴마다 크게 바뀐다', 'Gusts swing hard each turn'],
  ['desert', '유적 보급로', 'Ruin Road', { type: 'supply', n: 4 }, [E('drill', 2), E('swarm', 2)], [W, { type: 'turns', n: 11 }, { type: 'noItem' }], '기둥 뒤 보급품을 노려라', 'Hit the caches behind the pillars'],
  ['jungle', '독 포자의 숲', 'Spore Woods', { type: 'destroy' }, [E('frost', 3, 2.4)], [W, { type: 'highAngle' }, { type: 'turns', n: 9 }], '포자 구름 속에 서 있으면 독 피해', 'Standing in spores poisons you'],
  ['jungle', '늪 생존', 'Bog Survival', { type: 'survive', turns: 10 }, [E('bounce', 2), E('inferno', 2), E('drill', 2)], [W, { type: 'hp', pct: 35 }, { type: 'bungee' }], '늪 지반이 무너진다. 10턴 버텨라', 'The bog erodes. Survive 10 turns'],
  ['jungle', '갑충 전차', 'Scarab Rex', { type: 'boss' }, [B('scarab', 2)], [W, { type: 'hp', pct: 40 }, { type: 'direct', n: 3 }], '늪의 왕 갑충 전차!', 'The beetle king of the bog!'],
  // 6장 우주, 시타델
  ['orbit', '무중력 결투', 'Zero-G Duel', { type: 'destroy' }, [E('shadow', 3), E('arc', 2)], [W, { type: 'turns', n: 10 }, { type: 'hp', pct: 50 }], '중력이 약해 포탄이 멀리 난다', 'Low gravity: shells fly far'],
  ['orbit', '외벽 돌파', 'Hull Breach', { type: 'destroy' }, [E('drill', 3), E('vulcan', 3), E('swarm', 2)], [W, { type: 'bungee' }, { type: 'turns', n: 12 }], '정거장 바닥을 뚫으면 우주로 떨어진다', 'Breach the floor to drop foes into space'],
  ['orbit', '정거장 사령관', 'Station Chief', { type: 'destroy' }, [E('arc', 3, 2.6)], [W, { type: 'highAngle' }, { type: 'direct', n: 2 }], '궤도의 정예 사령관', 'The elite station commander'],
  ['citadel', '요새 성벽', 'Citadel Walls', { type: 'hill', turns: 3 }, [E('vulcan', 3), E('frost', 3)], [W, { type: 'turns', n: 12 }, { type: 'noItem' }], '포탑이 지키는 성벽 위를 점령하라', 'Take the turret-guarded wall'],
  ['citadel', '최후의 요새', 'Last Bastion', { type: 'boss' }, [B('overlord', 3)], [W, { type: 'hp', pct: 40 }, { type: 'direct', n: 3 }], '아이언 오버로드와의 마지막 결전!', 'Final showdown with the Iron Overlord!'],
];

export const STAGES: StageDef[] = ROWS.map((r, i) => {
  const ch = Math.floor(i / 5) + 1, n = (i % 5) + 1;
  return {
    id: `c${ch}s${n}`, ch, n, map: r[0], name: { ko: r[1], en: r[2] }, obj: r[3], enemies: r[4], stars: r[5],
    intro: { ko: r[6], en: r[7] }, allies: r[8], seed: 1000 + i * 37,
    gold: 80 + ch * 30 + (n === 5 ? 150 : 0), xp: 60 + ch * 20 + (n === 5 ? 120 : 0),
  };
});
export const STAGE_BY_ID: Record<string, StageDef> = Object.fromEntries(STAGES.map((s) => [s.id, s]));

export function starText(r: StarRule): T2 {
  switch (r.type) {
    case 'win': return { ko: '승리', en: 'Win' };
    case 'turns': return { ko: `${r.n}턴 안에 승리`, en: `Win within ${r.n} turns` };
    case 'hp': return { ko: `체력 ${r.pct}% 이상 남기기`, en: `Finish with ${r.pct}%+ HP` };
    case 'highAngle': return { ko: '고각샷 명중 1번', en: 'Land a HIGH ANGLE hit' };
    case 'bungee': return { ko: '번지 킬 1번', en: 'Score a BUNGEE KILL' };
    case 'noItem': return { ko: '아이템 없이 승리', en: 'Win without items' };
    case 'direct': return { ko: `직격 ${r.n}번`, en: `${r.n} direct hits` };
  }
}
