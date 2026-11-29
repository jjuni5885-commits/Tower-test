import type { TankDef } from './types';

// 탱크 8종. 각자 일반탄, 특수탄, 궁극기(SS), 패시브, 숙련 특성 2종
export const TANKS: TankDef[] = [
  {
    id: 'vulcan', shape: 'vulcan',
    name: { ko: '발칸 캐논', en: 'Vulcan Cannon' },
    role: { ko: '밸런스', en: 'All-rounder' },
    blurb: { ko: '튼튼한 차체와 정직한 포탄. 처음 잡기 좋은 기본기 탱크', en: 'Sturdy hull, honest shells. The perfect first tank.' },
    colors: { body: '#e8613a', body2: '#b23a22', accent: '#ffd25a', track: '#3b3446', glow: '#ffb347' },
    hp: 1100, fuel: 100, angle: [5, 85],
    shots: [
      { id: 'ap', name: { ko: '철갑탄', en: 'AP Shell' }, desc: { ko: '빠르고 곧은 한 발', en: 'A fast, true shot' }, dmg: 210, radius: 52, delay: 600, fx: 'shell', color: '#ffd25a', b: { weak: 1.25 } },
      { id: 'he', name: { ko: '고폭탄', en: 'HE Blaster' }, desc: { ko: '지형을 크게 날리는 폭탄', en: 'Blows huge craters in the ground' }, dmg: 230, radius: 80, terrain: 1.8, delay: 750, fx: 'bomb', color: '#ff7a3a', b: { knock: 1.3 } },
      { id: 'mega', name: { ko: '메가 캐논', en: 'Mega Cannon' }, desc: { ko: '거대한 포탄 한 발. 반경과 넉백 최대', en: 'One colossal shell with massive blast and knockback' }, dmg: 480, radius: 130, terrain: 1.5, delay: 850, fx: 'shell', color: '#ffe066', size: 2.2, b: { knock: 2 } },
    ],
    passive: { name: { ko: '강철 장갑', en: 'Steel Plating' }, desc: { ko: '받는 피해 -10%', en: 'Take 10% less damage' }, mods: { armor: 0.1 } },
    traits: [
      { id: 'vulcan_a', name: { ko: '중포', en: 'Heavy Bore' }, desc: { ko: '폭발 반경 +15%', en: '+15% blast radius' }, mods: { radius: 0.15 } },
      { id: 'vulcan_b', name: { ko: '속사 장전', en: 'Quick Loader' }, desc: { ko: '행동 딜레이 -12%', en: '-12% action delay' }, mods: { delay: 0.12 } },
    ],
    unlock: { kind: 'start' }, stats: { power: 3, range: 3, control: 4, mobility: 3 },
  },
  {
    id: 'swarm', shape: 'swarm',
    name: { ko: '스웜 미사일', en: 'Swarm Launcher' },
    role: { ko: '다연장', en: 'Multi-shot' },
    blurb: { ko: '여러 발을 흩뿌려 넓게 맞히는 미사일 차량', en: 'Rains a spread of rockets across the field.' },
    colors: { body: '#4aa3ff', body2: '#2a63c4', accent: '#ffe14d', track: '#30334a', glow: '#8fd3ff' },
    hp: 950, fuel: 110, angle: [10, 88],
    shots: [
      { id: 'tri', name: { ko: '3발 확산', en: 'Tri-Rocket' }, desc: { ko: '세 발이 부채꼴로', en: 'Three rockets in a fan' }, dmg: 95, radius: 40, count: 3, spread: 8, delay: 600, fx: 'missile', color: '#ffe14d' },
      { id: 'dive', name: { ko: '수직 강하 유도탄', en: 'Sky Divers' }, desc: { ko: '정점에서 5발로 갈라져 적 위로 수직 강하', en: 'Splits into 5 at the apex and dives onto the nearest foe' }, dmg: 60, radius: 30, delay: 800, fx: 'missile', color: '#7fd8ff', b: { splitApex: { n: 5, spread: 70, dmg: 70, radius: 36 }, dive: true } },
      { id: 'salvo', name: { ko: '전탄 포화', en: 'Full Salvo' }, desc: { ko: '12발 미사일이 차례로 쏟아짐', en: 'Twelve rockets in a rolling barrage' }, dmg: 70, radius: 42, burst: 12, spread: 10, delay: 900, fx: 'missile', color: '#ffb84d', b: { homing: 0.6 } },
    ],
    passive: { name: { ko: '사격 통제', en: 'Fire Control' }, desc: { ko: '궁극기 게이지 +20%', en: '+20% ultimate charge' }, mods: { gauge: 0.2 } },
    traits: [
      { id: 'swarm_a', name: { ko: '추가 발사관', en: 'Extra Tube' }, desc: { ko: '일반탄 +1발', en: '+1 rocket on normal shots' }, mods: { extraShell: 1 } },
      { id: 'swarm_b', name: { ko: '추적 탄두', en: 'Seeker Heads' }, desc: { ko: '모든 탄이 적 근처에서 휨', en: 'All rockets curve toward nearby foes' }, mods: { homing: 0.5 } },
    ],
    unlock: { kind: 'start' }, stats: { power: 3, range: 3, control: 3, mobility: 4 },
  },
  {
    id: 'inferno', shape: 'catapult',
    name: { ko: '인페르노 캐터펄트', en: 'Inferno Catapult' },
    role: { ko: '고각, 장판', en: 'Lobber / Zones' },
    blurb: { ko: '높이 던져 불바다를 만든다. 고각샷의 왕', en: 'Lobs fire high into the sky. King of high-angle shots.' },
    colors: { body: '#c44bd8', body2: '#7d2a98', accent: '#ff9a2e', track: '#3a2c3f', glow: '#ff7b2e' },
    hp: 1000, fuel: 90, angle: [30, 89],
    shots: [
      { id: 'cluster', name: { ko: '공중분열 집속탄', en: 'Cluster Pot' }, desc: { ko: '정점에서 4발로 갈라짐', en: 'Bursts into 4 bomblets at the apex' }, dmg: 60, radius: 32, delay: 650, fx: 'bomb', color: '#ff9a2e', b: { splitApex: { n: 4, spread: 40, dmg: 70, radius: 38 } } },
      { id: 'napalm', name: { ko: '네이팜', en: 'Napalm Jar' }, desc: { ko: '2턴 동안 타는 불바다', en: 'Leaves a sea of fire for 2 turns' }, dmg: 120, radius: 46, delay: 750, fx: 'fire', color: '#ff5a1f', b: { napalm: { turns: 2, dps: 70, w: 150 } } },
      { id: 'meteor', name: { ko: '유성 폭격', en: 'Meteor Call' }, desc: { ko: '착탄 지점 위로 유성 7개', en: 'Calls 7 meteors down on the impact zone' }, dmg: 80, radius: 40, delay: 900, fx: 'fire', color: '#ffcf3a', b: { meteor: { n: 7, spreadX: 220, dmg: 110, radius: 55 } } },
    ],
    passive: { name: { ko: '높은 하늘', en: 'Sky High' }, desc: { ko: '고각샷 피해 +15%', en: '+15% high-angle damage' }, mods: { highAngle: 0.15 } },
    traits: [
      { id: 'inferno_a', name: { ko: '끈적 연료', en: 'Sticky Fuel' }, desc: { ko: '모든 착탄에 1턴 화염', en: 'Every impact leaves fire for 1 turn' }, mods: { fireOnHit: 1 } },
      { id: 'inferno_b', name: { ko: '화상 집중', en: 'Searing' }, desc: { ko: '불타는 적에게 피해 +25%', en: '+25% damage to burning foes' }, mods: { burnCrit: 0.25 } },
    ],
    unlock: { kind: 'stage', stage: 'c1s3' }, stats: { power: 3, range: 4, control: 2, mobility: 2 },
  },
  {
    id: 'arc', shape: 'laser',
    name: { ko: '아크 레이저', en: 'Arc Lancer' },
    role: { ko: '정밀, 관통', en: 'Precision / Pierce' },
    blurb: { ko: '지형을 꿰뚫는 빔. 엄폐도 소용없다', en: 'Beams that cut straight through cover.' },
    colors: { body: '#35d6c3', body2: '#1a8f8c', accent: '#f2f7ff', track: '#2b3b44', glow: '#7ffcff' },
    hp: 900, fuel: 100, angle: [-10, 70],
    shots: [
      { id: 'beam', name: { ko: '관통 빔', en: 'Pierce Beam' }, desc: { ko: '중력, 바람 무시 직선 빔. 지형 관통', en: 'Straight beam, ignores gravity and wind, pierces terrain' }, dmg: 170, radius: 34, delay: 650, fx: 'laser', color: '#7ffcff', speed: 2.2, b: { beam: true, pierce: true } },
      { id: 'pulse', name: { ko: '감전 펄스', en: 'Shock Pulse' }, desc: { ko: '실드를 깨고 적 딜레이 +200', en: 'Shatters shields and adds +200 delay' }, dmg: 160, radius: 60, delay: 700, fx: 'shell', color: '#b4f0ff', b: { emp: true, delayHit: 200 } },
      { id: 'ion', name: { ko: '궤도 이온캐논', en: 'Orbital Ion' }, desc: { ko: '착탄 지점에 하늘에서 거대한 빔', en: 'A giant beam strikes down from orbit' }, dmg: 420, radius: 70, delay: 900, fx: 'tele', color: '#bffcff', b: { orbital: { w: 90 } } },
    ],
    passive: { name: { ko: '집광 렌즈', en: 'Focus Lens' }, desc: { ko: '치명타 확률 15%', en: '15% critical chance' }, mods: { crit: 0.15 } },
    traits: [
      { id: 'arc_a', name: { ko: '과충전 코일', en: 'Overcoil' }, desc: { ko: '직격 피해 +30%', en: '+30% direct hit damage' }, mods: { direct: 0.3 } },
      { id: 'arc_b', name: { ko: '방전기', en: 'Discharger' }, desc: { ko: '실드 피해 +50%, 게이지 +10%', en: '+50% shield damage, +10% charge' }, mods: { shieldBreak: 0.5, gauge: 0.1 } },
    ],
    unlock: { kind: 'pass', tier: 4 }, stats: { power: 3, range: 5, control: 5, mobility: 3 },
  },
  {
    id: 'drill', shape: 'drill',
    name: { ko: '드릴 크러셔', en: 'Drill Crusher' },
    role: { ko: '번지 특화', en: 'Bungee Maker' },
    blurb: { ko: '땅을 파고 밀어내 적을 낭떠러지로', en: 'Digs and shoves foes off the edge.' },
    colors: { body: '#f0b429', body2: '#b37a12', accent: '#4a4458', track: '#2d2833', glow: '#ffe08a' },
    hp: 1150, fuel: 110, angle: [5, 80],
    shots: [
      { id: 'drillshot', name: { ko: '드릴탄', en: 'Drill Round' }, desc: { ko: '지반을 뚫고 들어가 속에서 폭발', en: 'Bores into the ground and explodes inside' }, dmg: 190, radius: 62, terrain: 1.4, delay: 650, fx: 'drill', color: '#ffd166', b: { drill: 90 } },
      { id: 'shock', name: { ko: '충격탄', en: 'Shove Shell' }, desc: { ko: '피해는 적지만 넉백이 엄청나다', en: 'Low damage, colossal knockback' }, dmg: 110, radius: 70, delay: 700, fx: 'shell', color: '#ffe8a3', b: { knock: 3.2 } },
      { id: 'cut', name: { ko: '수직 지반절단', en: 'Ground Splitter' }, desc: { ko: '착탄 지점을 바닥까지 잘라낸다', en: 'Slices the ground all the way down' }, dmg: 260, radius: 60, delay: 900, fx: 'drill', color: '#ffbf3a', b: { cut: { w: 70, depth: 1400 } } },
    ],
    passive: { name: { ko: '굴착 엔진', en: 'Excavator' }, desc: { ko: '지형 파괴 +25%, 넉백 +20%', en: '+25% terrain destruction, +20% knockback' }, mods: { terrain: 0.25, knock: 0.2 } },
    traits: [
      { id: 'drill_a', name: { ko: '낙하 추격', en: 'Edge Hunter' }, desc: { ko: '번지 킬 때 추가 턴', en: 'Bungee kills grant an extra turn' }, mods: { bungeeTurn: 1 } },
      { id: 'drill_b', name: { ko: '흙 방패', en: 'Dirt Armor' }, desc: { ko: '파괴한 지형만큼 실드', en: 'Gain shield from terrain destroyed' }, mods: { craterShield: 22 } },
    ],
    unlock: { kind: 'gold', cost: 1500 }, stats: { power: 4, range: 2, control: 3, mobility: 4 },
  },
  {
    id: 'frost', shape: 'frost',
    name: { ko: '프로스트 가디언', en: 'Frost Warden' },
    role: { ko: '제어, 유틸', en: 'Control' },
    blurb: { ko: '얼리고 막고 늦춘다. 판을 지배하는 탱크', en: 'Freeze, wall, and slow. Controls the board.' },
    colors: { body: '#9fe3ff', body2: '#4f9fd8', accent: '#ffffff', track: '#2e3a52', glow: '#d9f6ff' },
    hp: 1050, fuel: 95, angle: [5, 85],
    shots: [
      { id: 'icebolt', name: { ko: '빙결탄', en: 'Frost Bolt' }, desc: { ko: '맞은 적은 1턴 이동 불가, 딜레이 +150', en: 'Frozen for 1 turn and +150 delay' }, dmg: 150, radius: 50, delay: 650, fx: 'ice', color: '#c9f3ff', b: { freeze: 1, delayHit: 150 } },
      { id: 'icewall', name: { ko: '얼음 방벽', en: 'Ice Wall' }, desc: { ko: '착탄 지점에 얼음 언덕을 만든다', en: 'Raises a mound of ice where it lands' }, dmg: 60, radius: 30, terrain: 0.2, delay: 600, fx: 'ice', color: '#e6fbff', b: { iceWall: 70 } },
      { id: 'blizzard', name: { ko: '광역 블리자드', en: 'Blizzard' }, desc: { ko: '넓은 범위를 얼리고 피해', en: 'Freezes and damages a huge area' }, dmg: 240, radius: 80, delay: 900, fx: 'ice', color: '#ffffff', b: { blizzard: { r: 260 }, freeze: 1 } },
    ],
    passive: { name: { ko: '냉각 장갑', en: 'Cryo Shell' }, desc: { ko: '시작 실드 120', en: 'Start with a 120 shield' }, mods: { startShield: 120 } },
    traits: [
      { id: 'frost_a', name: { ko: '깨지는 얼음', en: 'Shatter' }, desc: { ko: '빙결 적에게 피해 +35%', en: '+35% damage to frozen foes' }, mods: { frozenDmg: 0.35 } },
      { id: 'frost_b', name: { ko: '서리 손길', en: 'Frostbite' }, desc: { ko: '모든 명중 20% 확률로 빙결', en: '20% chance to freeze on any hit' }, mods: { freezeChance: 0.2 } },
    ],
    unlock: { kind: 'pass', tier: 10 }, stats: { power: 2, range: 3, control: 5, mobility: 3 },
  },
  {
    id: 'bounce', shape: 'bounce',
    name: { ko: '바운스 봄버', en: 'Bounce Bomber' },
    role: { ko: '트릭샷', en: 'Trick Shots' },
    blurb: { ko: '벽에 튕겨 엄폐물 뒤를 노린다', en: 'Ricochets around cover to reach hidden foes.' },
    colors: { body: '#7bd84a', body2: '#3f9a2a', accent: '#ff5fa2', track: '#2f3a2b', glow: '#d2ff8a' },
    hp: 1000, fuel: 105, angle: [5, 88],
    shots: [
      { id: 'ricochet', name: { ko: '도탄 폭탄', en: 'Ricochet Bomb' }, desc: { ko: '지형에 2번 튕긴 뒤 폭발', en: 'Bounces twice before exploding' }, dmg: 200, radius: 56, delay: 600, fx: 'bomb', color: '#ff5fa2', b: { bounce: 2 } },
      { id: 'sticky', name: { ko: '흡착 시한폭탄', en: 'Sticky Timer' }, desc: { ko: '닿은 곳에 붙어 잠시 뒤 큰 폭발', en: 'Sticks on contact, then a big boom' }, dmg: 280, radius: 70, delay: 750, fx: 'bomb', color: '#ffd166', b: { sticky: 1.2 } },
      { id: 'pinball', name: { ko: '연쇄 핀볼탄', en: 'Pinball Chain' }, desc: { ko: '5번 튕기며 매번 폭발', en: 'Bounces 5 times, exploding each time' }, dmg: 150, radius: 55, delay: 900, fx: 'bomb', color: '#ff8fd0', size: 1.5, b: { bounce: 5, explodeOnBounce: true } },
    ],
    passive: { name: { ko: '탄성 코어', en: 'Rubber Core' }, desc: { ko: '튕김 +1', en: '+1 bounce' }, mods: { bounceAdd: 1 } },
    traits: [
      { id: 'bounce_a', name: { ko: '트릭 마스터', en: 'Trickster' }, desc: { ko: '직격 피해 +25%', en: '+25% direct hit damage' }, mods: { direct: 0.25 } },
      { id: 'bounce_b', name: { ko: '파편 폭탄', en: 'Shrapnel' }, desc: { ko: '폭발 반경 +20%', en: '+20% blast radius' }, mods: { radius: 0.2 } },
    ],
    unlock: { kind: 'pass', tier: 16 }, stats: { power: 3, range: 3, control: 3, mobility: 4 },
  },
  {
    id: 'shadow', shape: 'sniper',
    name: { ko: '쉐도우 스나이퍼', en: 'Shadow Sniper' },
    role: { ko: '치명타, 기동', en: 'Crit / Mobility' },
    blurb: { ko: '멀수록 강해지는 레일건. 숨고 쏘고 사라진다', en: 'Railgun that hits harder the farther it flies.' },
    colors: { body: '#5b5f8f', body2: '#33365c', accent: '#ff4d6d', track: '#22223a', glow: '#ff8aa0' },
    hp: 850, fuel: 130, angle: [0, 80],
    shots: [
      { id: 'rail', name: { ko: '레일건', en: 'Railgun' }, desc: { ko: '빠르고 곧다. 100px마다 피해 +6%', en: 'Fast and flat. +6% damage per 100px flown' }, dmg: 150, radius: 36, delay: 650, fx: 'rail', color: '#ff8aa0', speed: 1.5, grav: 0.45, wind: 0.3, b: { railDist: 0.06 } },
      { id: 'smoke', name: { ko: '연막 이동탄', en: 'Smoke Hop' }, desc: { ko: '착탄 지점으로 순간이동, 다음 피격 50% 감소', en: 'Teleport to impact and gain 50% cover' }, dmg: 60, radius: 40, delay: 500, fx: 'smoke', color: '#cfd3ff', b: { smokeTp: true } },
      { id: 'weakshot', name: { ko: '약점 저격탄', en: 'Weakpoint Shot' }, desc: { ko: '직격하면 피해 2.5배', en: 'Direct hits deal 2.5x damage' }, dmg: 250, radius: 40, delay: 850, fx: 'rail', color: '#ff4d6d', speed: 1.6, grav: 0.4, wind: 0.2, b: { weak: 2.5, railDist: 0.05 } },
    ],
    passive: { name: { ko: '저격수의 눈', en: 'Hawk Eye' }, desc: { ko: '치명타 확률 12%, 치명 배율 +0.3', en: '12% crit chance, +0.3 crit multiplier' }, mods: { crit: 0.12, critMul: 0.3 } },
    traits: [
      { id: 'shadow_a', name: { ko: '장거리 조준', en: 'Long Barrel' }, desc: { ko: '500px마다 피해 +10%', en: '+10% damage per 500px distance' }, mods: { distDmg: 0.1 } },
      { id: 'shadow_b', name: { ko: '유령 걸음', en: 'Ghost Step' }, desc: { ko: '이동 연료 +40%, 딜레이 -8%', en: '+40% fuel, -8% delay' }, mods: { fuel: 0.4, delay: 0.08 } },
    ],
    unlock: { kind: 'pass', tier: 22 }, stats: { power: 4, range: 5, control: 4, mobility: 5 },
  },
];

export const TANK_BY_ID: Record<string, TankDef> = Object.fromEntries(TANKS.map((t) => [t.id, t]));
