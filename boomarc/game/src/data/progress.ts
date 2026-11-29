import type { PassTier, QuestDef, AchievementDef, T2, Mods } from './types';

// 30단계 마스터리 패스(무료). 경기마다 패스 경험치가 쌓여 티어가 오른다
export const PASS_XP_PER_TIER = 300;
export const PASS: PassTier[] = [
  { tier: 1, reward: { kind: 'gold', n: 150 } },
  { tier: 2, reward: { kind: 'trail', id: 'spark' } },
  { tier: 3, reward: { kind: 'gold', n: 200 } },
  { tier: 4, reward: { kind: 'tank', id: 'arc' } },
  { tier: 5, reward: { kind: 'title', id: 'rookie', name: { ko: '포탄 신병', en: 'Shell Rookie' } } },
  { tier: 6, reward: { kind: 'skin', id: 'vulcan_camo' } },
  { tier: 7, reward: { kind: 'gold', n: 250 } },
  { tier: 8, reward: { kind: 'trail', id: 'hearts' } },
  { tier: 9, reward: { kind: 'skin', id: 'swarm_sky' } },
  { tier: 10, reward: { kind: 'tank', id: 'frost' } },
  { tier: 11, reward: { kind: 'gold', n: 300 } },
  { tier: 12, reward: { kind: 'title', id: 'lobber', name: { ko: '고각의 달인', en: 'Lob Master' } } },
  { tier: 13, reward: { kind: 'skin', id: 'inferno_ash' } },
  { tier: 14, reward: { kind: 'trail', id: 'rainbow' } },
  { tier: 15, reward: { kind: 'gold', n: 400 } },
  { tier: 16, reward: { kind: 'tank', id: 'bounce' } },
  { tier: 17, reward: { kind: 'skin', id: 'arc_ruby' } },
  { tier: 18, reward: { kind: 'gold', n: 450 } },
  { tier: 19, reward: { kind: 'trail', id: 'stars' } },
  { tier: 20, reward: { kind: 'title', id: 'bungee', name: { ko: '번지 장인', en: 'Bungee Artist' } } },
  { tier: 21, reward: { kind: 'skin', id: 'drill_chrome' } },
  { tier: 22, reward: { kind: 'tank', id: 'shadow' } },
  { tier: 23, reward: { kind: 'gold', n: 500 } },
  { tier: 24, reward: { kind: 'skin', id: 'frost_aurora' } },
  { tier: 25, reward: { kind: 'trail', id: 'comet' } },
  { tier: 26, reward: { kind: 'gold', n: 600 } },
  { tier: 27, reward: { kind: 'skin', id: 'bounce_candy' } },
  { tier: 28, reward: { kind: 'title', id: 'ace', name: { ko: '포격 에이스', en: 'Artillery Ace' } } },
  { tier: 29, reward: { kind: 'skin', id: 'shadow_void' } },
  { tier: 30, reward: { kind: 'title', id: 'legend', name: { ko: '붐아크 전설', en: 'BOOMARC Legend' } } },
];

// 스킨: 탱크 색만 바꾼다. 숙련 7(네온), 10(황금)은 모든 탱크에 있다
export const SKINS: Record<string, { tank: string; name: T2; body: string; body2: string; accent: string }> = {
  vulcan_camo: { tank: 'vulcan', name: { ko: '위장 무늬', en: 'Camo' }, body: '#7a9a4a', body2: '#4a6a2e', accent: '#e8d48a' },
  swarm_sky: { tank: 'swarm', name: { ko: '하늘색', en: 'Sky' }, body: '#9fe0ff', body2: '#4aa3e0', accent: '#ffffff' },
  inferno_ash: { tank: 'inferno', name: { ko: '잿빛', en: 'Ashen' }, body: '#5a5462', body2: '#33303a', accent: '#ff5a1f' },
  arc_ruby: { tank: 'arc', name: { ko: '루비', en: 'Ruby' }, body: '#ff4d6d', body2: '#a8223e', accent: '#ffe0e8' },
  drill_chrome: { tank: 'drill', name: { ko: '크롬', en: 'Chrome' }, body: '#d8dde8', body2: '#8a93a8', accent: '#ff9a3a' },
  frost_aurora: { tank: 'frost', name: { ko: '오로라', en: 'Aurora' }, body: '#8affc8', body2: '#3aa88a', accent: '#d08aff' },
  bounce_candy: { tank: 'bounce', name: { ko: '사탕', en: 'Candy' }, body: '#ff9ad8', body2: '#d85aa8', accent: '#8affff' },
  shadow_void: { tank: 'shadow', name: { ko: '공허', en: 'Void' }, body: '#2a1f4a', body2: '#140f2a', accent: '#b04aff' },
};
export const MASTERY_SKINS = {
  neon: { name: { ko: '네온 마스터리', en: 'Neon Mastery' }, level: 7, body: '#1f1a3a', body2: '#0f0c22', accent: '#45f0ff' },
  gold: { name: { ko: '황금 마스터리', en: 'Gold Mastery' }, level: 10, body: '#ffcf3a', body2: '#c48a12', accent: '#fff6c0' },
};
export const TRAILS: Record<string, { name: T2; color: string }> = {
  basic: { name: { ko: '기본 연기', en: 'Smoke' }, color: '#ffffff' },
  spark: { name: { ko: '불꽃', en: 'Sparks' }, color: '#ffcf3a' },
  hearts: { name: { ko: '하트', en: 'Hearts' }, color: '#ff6fa8' },
  rainbow: { name: { ko: '무지개', en: 'Rainbow' }, color: '#8affff' },
  stars: { name: { ko: '별빛', en: 'Stardust' }, color: '#fff6a0' },
  comet: { name: { ko: '혜성', en: 'Comet' }, color: '#9fd8ff' },
};

// 탱크 숙련도: 그 탱크로 경기를 할수록 오른다(Lv.1~10). 5에서 특성 선택
export const MASTERY_XP = [0, 120, 300, 550, 900, 1350, 1900, 2600, 3450, 4500];

// 계정 레벨: 아이템 해금에 쓰인다
export const LEVEL_XP = (lv: number) => 200 + lv * 120;

// 일일, 주간 퀘스트(매일 3개, 매주 3개를 날짜 시드로 고름)
export const QUESTS: QuestDef[] = [
  { id: 'd_play', kind: 'daily', name: { ko: '3판 플레이', en: 'Play 3 battles' }, stat: 'battles', n: 3, gold: 120, xp: 80 },
  { id: 'd_win', kind: 'daily', name: { ko: '2번 승리', en: 'Win 2 battles' }, stat: 'wins', n: 2, gold: 150, xp: 100 },
  { id: 'd_high', kind: 'daily', name: { ko: '고각샷 3번', en: '3 HIGH ANGLE hits' }, stat: 'highAngle', n: 3, gold: 130, xp: 90 },
  { id: 'd_bungee', kind: 'daily', name: { ko: '번지 킬 1번', en: '1 BUNGEE KILL' }, stat: 'bungee', n: 1, gold: 140, xp: 90 },
  { id: 'd_direct', kind: 'daily', name: { ko: '직격 5번', en: '5 direct hits' }, stat: 'direct', n: 5, gold: 120, xp: 80 },
  { id: 'd_dmg', kind: 'daily', name: { ko: '피해 3000 주기', en: 'Deal 3000 damage' }, stat: 'damage', n: 3000, gold: 120, xp: 80 },
  { id: 'd_terrain', kind: 'daily', name: { ko: '지형 많이 부수기', en: 'Destroy lots of terrain' }, stat: 'terrain', n: 60000, gold: 110, xp: 70 },
  { id: 'd_ult', kind: 'daily', name: { ko: '궁극기 2번', en: 'Fire 2 ultimates' }, stat: 'ults', n: 2, gold: 120, xp: 80 },
  { id: 'd_daily', kind: 'daily', name: { ko: '일일 작전 1번', en: 'Play the Daily Op' }, stat: 'dailyOps', n: 1, gold: 150, xp: 100 },
  { id: 'd_exp', kind: 'daily', name: { ko: '원정 전투 3번 승리', en: 'Win 3 expedition fights' }, stat: 'expWins', n: 3, gold: 150, xp: 100 },
  { id: 'w_wins', kind: 'weekly', name: { ko: '15번 승리', en: 'Win 15 battles' }, stat: 'wins', n: 15, gold: 600, xp: 400 },
  { id: 'w_stars', kind: 'weekly', name: { ko: '별 10개 모으기', en: 'Earn 10 stars' }, stat: 'stars', n: 10, gold: 600, xp: 400 },
  { id: 'w_boss', kind: 'weekly', name: { ko: '보스 2마리 격파', en: 'Defeat 2 bosses' }, stat: 'bosses', n: 2, gold: 700, xp: 450 },
  { id: 'w_exp', kind: 'weekly', name: { ko: '원정 5층 도달', en: 'Reach expedition floor 5' }, stat: 'expFloor5', n: 1, gold: 650, xp: 420 },
  { id: 'w_kills', kind: 'weekly', name: { ko: '25대 격파', en: 'Destroy 25 tanks' }, stat: 'kills', n: 25, gold: 600, xp: 400 },
  { id: 'w_combo', kind: 'weekly', name: { ko: '트릭샷 5번', en: '5 TRICK SHOTs' }, stat: 'trick', n: 5, gold: 600, xp: 400 },
];

// 업적(도감에서 수집률로 보여 줌)
const A = (id: string, ko: string, en: string, dko: string, den: string, stat: string, n: number): AchievementDef => ({ id, name: { ko, en }, desc: { ko: dko, en: den }, stat, n });
export const ACHIEVEMENTS: AchievementDef[] = [
  A('first_win', '첫 승리', 'First Victory', '첫 승리를 거둔다', 'Win your first battle', 'wins', 1),
  A('win10', '포병', 'Gunner', '10번 승리', 'Win 10 battles', 'wins', 10),
  A('win50', '포격 지휘관', 'Battery Chief', '50번 승리', 'Win 50 battles', 'wins', 50),
  A('win200', '살아있는 전설', 'Living Legend', '200번 승리', 'Win 200 battles', 'wins', 200),
  A('kill25', '고철 수집가', 'Scrap Collector', '25대 격파', 'Destroy 25 tanks', 'kills', 25),
  A('kill100', '고철 왕', 'Scrap King', '100대 격파', 'Destroy 100 tanks', 'kills', 100),
  A('kill500', '전장의 폭풍', 'Warstorm', '500대 격파', 'Destroy 500 tanks', 'kills', 500),
  A('high1', '하늘을 보라', 'Look Up', '고각샷 명중', 'Land a HIGH ANGLE hit', 'highAngle', 1),
  A('high50', '구름 포수', 'Cloud Gunner', '고각샷 50번', '50 HIGH ANGLE hits', 'highAngle', 50),
  A('bungee1', '안녕히', 'Bye Bye', '번지 킬', 'Score a BUNGEE KILL', 'bungee', 1),
  A('bungee25', '낭떠러지 장인', 'Cliff Artist', '번지 킬 25번', '25 BUNGEE KILLs', 'bungee', 25),
  A('direct1', '정조준', 'Dead On', '직격', 'Land a direct hit', 'direct', 1),
  A('direct100', '백발백중', 'Never Miss', '직격 100번', '100 direct hits', 'direct', 100),
  A('trick1', '묘기', 'Trickster', '트릭샷', 'Land a TRICK SHOT', 'trick', 1),
  A('trick25', '서커스', 'Circus Act', '트릭샷 25번', '25 TRICK SHOTs', 'trick', 25),
  A('double1', '일석이조', 'Two Birds', '더블 킬', 'Score a DOUBLE KILL', 'double', 1),
  A('dmg10k', '파괴 전문가', 'Demolisher', '누적 피해 10,000', 'Deal 10,000 total damage', 'damage', 10000),
  A('dmg100k', '종말의 포성', 'Doomsday', '누적 피해 100,000', 'Deal 100,000 total damage', 'damage', 100000),
  A('terrain1m', '지형 개조가', 'Terraformer', '지형 1,000,000px 파괴', 'Destroy 1,000,000 px of terrain', 'terrain', 1000000),
  A('ult10', '필살기', 'Ultimate', '궁극기 10번', 'Fire 10 ultimates', 'ults', 10),
  A('boss1', '거인 사냥', 'Giant Slayer', '보스 격파', 'Defeat a boss', 'bosses', 1),
  A('boss6', '보스 전멸', 'Boss Hunter', '보스 6마리 모두 격파', 'Defeat all 6 bosses', 'bossKinds', 6),
  A('ch3', '중반 돌파', 'Halfway', '3장 클리어', 'Clear chapter 3', 'chapters', 3),
  A('ch6', '캠페인 완주', 'Campaign Hero', '6장 클리어', 'Clear chapter 6', 'chapters', 6),
  A('stars45', '별 수집가', 'Star Collector', '별 45개', 'Earn 45 stars', 'stars', 45),
  A('stars90', '완벽주의자', 'Perfectionist', '별 90개 모두', 'Earn all 90 stars', 'stars', 90),
  A('exp1', '원정 완주', 'Expedition Clear', '원정 10층 클리어', 'Clear a full expedition', 'expClears', 1),
  A('asc5', '승천 5', 'Ascended V', '승천 5 클리어', 'Clear Ascension 5', 'ascension', 5),
  A('asc10', '승천 10', 'Ascended X', '승천 10 클리어', 'Clear Ascension 10', 'ascension', 10),
  A('daily7', '7일 작전', 'Week of Ops', '일일 작전 7번', 'Play 7 Daily Ops', 'dailyOps', 7),
  A('tanks8', '격납고 완성', 'Full Hangar', '탱크 8종 모두 보유', 'Own all 8 tanks', 'tanksOwned', 8),
  A('master10', '마스터', 'Grandmaster', '탱크 숙련 Lv.10', 'Reach mastery Lv.10 with a tank', 'maxMastery', 10),
  A('cards30', '덱 수집가', 'Deck Builder', '카드 30종 발견', 'Discover 30 cards', 'cardsSeen', 30),
  A('hotseat', '친구와 한판', 'Couch Rivals', '로컬 2인 대전', 'Play a local 2-player match', 'hotseat', 1),
  A('supply10', '보급 수령', 'Special Delivery', '보급 상자 10개', 'Grab 10 supply crates', 'crates', 10),
];

// 일일 특수 작전 규칙(날짜 시드로 1~2개)
export interface DailyRule { id: string; name: T2; desc: T2; mods?: Partial<Mods>; windMul?: number; gravMul?: number; iceAll?: boolean; freeDouble?: boolean; supplyEvery?: number; hpMul?: number }
export const DAILY_RULES: DailyRule[] = [
  { id: 'gale', name: { ko: '초강풍', en: 'Hurricane' }, desc: { ko: '바람 2배, 더블샷 무제한', en: 'Double wind, unlimited Double Shot' }, windMul: 2, freeDouble: true },
  { id: 'moon', name: { ko: '달 표면', en: 'Moon Walk' }, desc: { ko: '중력 40%', en: '40% gravity' }, gravMul: 0.4 },
  { id: 'icerink', name: { ko: '전 맵 빙판', en: 'Ice Rink' }, desc: { ko: '모든 경사가 미끄럽다. 번지 킬 피해 보너스', en: 'Everything is slippery' }, iceAll: true, mods: { knock: 0.5 } },
  { id: 'bigbang', name: { ko: '빅뱅', en: 'Big Bang' }, desc: { ko: '폭발 반경 +50%', en: '+50% blast radius for all' }, mods: { radius: 0.5, terrain: 0.5 } },
  { id: 'glass', name: { ko: '유리 전차', en: 'Glass Tanks' }, desc: { ko: '모두 체력 50%', en: 'Everyone has 50% HP' }, hpMul: 0.5 },
  { id: 'crates', name: { ko: '보급 폭우', en: 'Crate Storm' }, desc: { ko: '매 턴 보급 상자', en: 'A supply crate every turn' }, supplyEvery: 1 },
  { id: 'crit', name: { ko: '치명의 날', en: 'Crit Day' }, desc: { ko: '치명타 확률 +30%', en: '+30% crit chance' }, mods: { crit: 0.3 } },
  { id: 'fire', name: { ko: '불바다', en: 'Firestorm' }, desc: { ko: '모든 착탄에 화염', en: 'Every impact burns' }, mods: { fireOnHit: 2 } },
];
