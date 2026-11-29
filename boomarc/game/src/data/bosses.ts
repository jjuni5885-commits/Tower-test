import type { BossDef } from './types';

// 거대 카툰 보스 탱크 6종. 체력 50% 이하에서 광폭화(페이즈 전환)
export const BOSSES: BossDef[] = [
  {
    id: 'gigaclaw', look: 'crab', hp: 3200, scale: 1.9,
    name: { ko: '기가클로', en: 'Gigaclaw' }, title: { ko: '구름섬의 집게 요새', en: 'Pincer Fortress of the Isles' },
    colors: { body: '#ff6b5a', body2: '#c23a3a', accent: '#ffe08a', track: '#3a2a33', glow: '#ffb0a0' },
    shots: [
      { id: 'b_claw', name: { ko: '집게 포탄', en: 'Claw Shell' }, desc: { ko: '', en: '' }, dmg: 190, radius: 62, delay: 650, fx: 'shell', color: '#ffe08a', size: 1.6 },
      { id: 'b_bubble', name: { ko: '거품 연사', en: 'Bubble Burst' }, desc: { ko: '', en: '' }, dmg: 80, radius: 40, count: 4, spread: 14, delay: 750, fx: 'bomb', color: '#bfe8ff', b: { bounce: 1 } },
    ],
    rage: { name: { ko: '섬 흔들기', en: 'Island Quake' }, mods: { dmg: 0.25, delay: 0.15 }, effect: 'quake' },
  },
  {
    id: 'magmaw', look: 'dragon', hp: 3600, scale: 1.9,
    name: { ko: '마그모', en: 'Magmaw' }, title: { ko: '용암 아궁이 전차', en: 'The Furnace Engine' },
    colors: { body: '#7a3a4a', body2: '#4a1f2e', accent: '#ffb02e', track: '#2a1a22', glow: '#ff6a1a' },
    shots: [
      { id: 'b_lava', name: { ko: '용암 덩어리', en: 'Lava Glob' }, desc: { ko: '', en: '' }, dmg: 150, radius: 55, delay: 650, fx: 'fire', color: '#ff8a2e', size: 1.7, b: { napalm: { turns: 2, dps: 60, w: 130 } } },
      { id: 'b_rain', name: { ko: '화산탄 비', en: 'Ash Rain' }, desc: { ko: '', en: '' }, dmg: 70, radius: 40, delay: 800, fx: 'fire', color: '#ffcf3a', b: { meteor: { n: 6, spreadX: 260, dmg: 90, radius: 46 } } },
    ],
    rage: { name: { ko: '용암 범람', en: 'Lava Surge' }, mods: { dmg: 0.2, radius: 0.2 }, effect: 'lava' },
  },
  {
    id: 'tuskbreaker', look: 'walrus', hp: 3900, scale: 2.0,
    name: { ko: '터스크브레이커', en: 'Tuskbreaker' }, title: { ko: '빙하를 가르는 엄니', en: 'The Glacier Splitter' },
    colors: { body: '#8fb8d8', body2: '#4f7aa8', accent: '#fff6e0', track: '#2a3448', glow: '#d9f6ff' },
    shots: [
      { id: 'b_tusk', name: { ko: '엄니 미사일', en: 'Tusk Missile' }, desc: { ko: '', en: '' }, dmg: 210, radius: 58, delay: 650, fx: 'ice', color: '#ffffff', size: 1.6, b: { freeze: 1 } },
      { id: 'b_slide', name: { ko: '빙판 폭탄', en: 'Slick Bomb' }, desc: { ko: '', en: '' }, dmg: 120, radius: 70, delay: 700, fx: 'ice', color: '#c9f3ff', b: { knock: 2.4 } },
    ],
    rage: { name: { ko: '눈보라', en: 'Whiteout' }, mods: { dmg: 0.2, armor: 0.15 }, effect: 'freeze' },
  },
  {
    id: 'voltspire', look: 'tower', hp: 4200, scale: 2.0,
    name: { ko: '볼트스파이어', en: 'Voltspire' }, title: { ko: '네온 도시의 첨탑 병기', en: 'Spire Weapon of Neon City' },
    colors: { body: '#5a3aa8', body2: '#2e1f6b', accent: '#45e0ff', track: '#1f1a3a', glow: '#ff4fa3' },
    shots: [
      { id: 'b_beam', name: { ko: '첨탑 빔', en: 'Spire Beam' }, desc: { ko: '', en: '' }, dmg: 180, radius: 40, delay: 650, fx: 'laser', color: '#45e0ff', speed: 2.2, b: { beam: true, pierce: true } },
      { id: 'b_emp', name: { ko: 'EMP 폭탄', en: 'EMP Bomb' }, desc: { ko: '', en: '' }, dmg: 140, radius: 75, delay: 700, fx: 'shell', color: '#ff4fa3', b: { emp: true, delayHit: 180 } },
    ],
    rage: { name: { ko: '과부하', en: 'Overload' }, mods: { dmg: 0.25, delay: 0.2 }, effect: 'emp' },
  },
  {
    id: 'scarab', look: 'beetle', hp: 4500, scale: 2.0,
    name: { ko: '스카랍 렉스', en: 'Scarab Rex' }, title: { ko: '모래 늪의 갑충 전차', en: 'Beetle Tank of the Dunes' },
    colors: { body: '#3fae6a', body2: '#1f6b44', accent: '#ffcf4a', track: '#22302a', glow: '#b6ff4a' },
    shots: [
      { id: 'b_spore', name: { ko: '포자 박격', en: 'Spore Mortar' }, desc: { ko: '', en: '' }, dmg: 120, radius: 50, delay: 650, fx: 'bomb', color: '#b6ff4a', b: { splitApex: { n: 3, spread: 50, dmg: 90, radius: 42 } } },
      { id: 'b_horn', name: { ko: '뿔 돌진탄', en: 'Horn Ram' }, desc: { ko: '', en: '' }, dmg: 200, radius: 60, delay: 700, fx: 'drill', color: '#ffcf4a', b: { drill: 60, knock: 2 } },
    ],
    rage: { name: { ko: '새끼 부르기', en: 'Brood Call' }, mods: { dmg: 0.2 }, effect: 'spawn' },
  },
  {
    id: 'overlord', look: 'fortress', hp: 5600, scale: 2.3,
    name: { ko: '아이언 오버로드', en: 'Iron Overlord' }, title: { ko: '시타델의 주인', en: 'Master of the Citadel' },
    colors: { body: '#6a6672', body2: '#3a3842', accent: '#ff9a3a', track: '#22202a', glow: '#ff5a3a' },
    shots: [
      { id: 'b_mega', name: { ko: '요새포', en: 'Siege Gun' }, desc: { ko: '', en: '' }, dmg: 260, radius: 80, terrain: 1.5, delay: 700, fx: 'shell', color: '#ffcf3a', size: 2 },
      { id: 'b_salvo', name: { ko: '포화', en: 'Barrage' }, desc: { ko: '', en: '' }, dmg: 75, radius: 42, burst: 8, spread: 12, delay: 800, fx: 'missile', color: '#ff9a3a', b: { homing: 0.4 } },
      { id: 'b_orbital', name: { ko: '궤도 폭격', en: 'Sky Lance' }, desc: { ko: '', en: '' }, dmg: 300, radius: 70, delay: 850, fx: 'tele', color: '#ffb0a0', b: { orbital: { w: 80 } } },
    ],
    rage: { name: { ko: '최후의 요새', en: 'Last Bastion' }, mods: { dmg: 0.3, delay: 0.2, armor: 0.1 }, effect: 'storm' },
  },
];
export const BOSS_BY_ID: Record<string, BossDef> = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
