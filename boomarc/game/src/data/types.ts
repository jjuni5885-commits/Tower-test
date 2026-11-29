// 데이터 주도 구조: 탱크, 탄, 아이템, 맵, 카드, 보스, 스테이지는 모두 이 타입을 따른다
export interface T2 { ko: string; en: string }

/** 숫자 보정치 묶음. 패시브, 숙련 특성, 원정 카드, 아이템이 모두 이 칸에 더해진다 */
export interface Mods {
  dmg: number;          // 피해 +비율(0.1 = +10%)
  radius: number;       // 폭발 반경 +비율
  terrain: number;      // 지형 파괴량 +비율
  hp: number;           // 최대 체력 +비율
  armor: number;        // 받는 피해 -비율
  gauge: number;        // 궁극기 게이지 획득 +비율
  delay: number;        // 행동 딜레이 -비율
  fuel: number;         // 이동 연료 +비율
  crit: number;         // 치명타 확률(0~1)
  critMul: number;      // 치명타 배율 +
  highAngle: number;    // 고각샷 추가 피해 +비율
  direct: number;       // 직격 추가 피해 +비율
  windDmg: number;      // 최대 풍속일 때 피해 +비율(풍속에 비례)
  burnCrit: number;     // 화상 적에게 피해 +비율
  frozenDmg: number;    // 빙결 적에게 피해 +비율
  lifesteal: number;    // 준 피해 중 회복 비율
  killHeal: number;     // 처치 때 최대 체력 대비 회복
  craterShield: number; // 파괴한 지형 1000px당 실드
  bungeeTurn: number;   // 1 이상이면 번지 킬 때 즉시 추가 턴
  apexSplit: number;    // 고각(60도 이상) 발사 때 정점에서 추가 분열 수
  splitFire: number;    // 분열탄이 화염 장판을 남김(턴 수)
  fireOnHit: number;    // 모든 착탄에 화염 장판(턴 수)
  freezeChance: number; // 명중 시 빙결 확률
  extraShell: number;   // 일반탄 발사 수 +
  bounceAdd: number;    // 튕김 +
  regen: number;        // 내 턴 시작마다 최대 체력 대비 회복
  startShield: number;  // 전투 시작 실드
  lowHpDmg: number;     // 체력 35% 이하일 때 피해 +비율
  thorns: number;       // 받은 피해 반사 비율
  distDmg: number;      // 500px 거리마다 피해 +비율
  knock: number;        // 넉백 +비율
  firstStrike: number;  // 첫 발 피해 +비율
  goldGain: number;     // 골드 +비율
  itemCharge: number;   // 아이템 사용 횟수 +
  ssStart: number;      // 시작 궁극기 게이지
  homing: number;       // 적 근처 유도 세기
  poison: number;       // 명중 시 독(턴마다 피해)
  shieldBreak: number;  // 실드 피해 +비율
  supplyBonus: number;  // 보급 상자 효과 +비율
}

export type ShotFx = 'shell' | 'missile' | 'fire' | 'laser' | 'drill' | 'ice' | 'bomb' | 'rail' | 'meteor' | 'smoke' | 'dirt' | 'tele';

export interface ShotBehavior {
  splitApex?: { n: number; spread: number; dmg: number; radius: number };
  dive?: boolean;                 // 정점에서 가장 가까운 적 위로 수직 강하
  homing?: number;                // 정점 이후 적에게 휘는 세기
  bounce?: number;                // 터지기 전 튕기는 횟수
  explodeOnBounce?: boolean;      // 튕길 때마다 작은 폭발(핀볼)
  drill?: number;                 // 지형을 뚫고 들어가는 깊이(px)
  beam?: boolean;                 // 중력, 바람 무시 직선 빔
  pierce?: boolean;               // 지형 관통
  napalm?: { turns: number; dps: number; w: number };
  freeze?: number;                // 빙결 턴
  iceWall?: number;               // 얼음 지형 생성 반경
  knock?: number;                 // 넉백 배율
  sticky?: number;                // 흡착 후 몇 초 뒤 폭발
  railDist?: number;              // 날아간 100px마다 피해 +비율
  smokeTp?: boolean;              // 착탄 지점으로 이동 + 은신
  weak?: number;                  // 직격 시 피해 배율
  emp?: boolean;                  // 실드 파괴, 딜레이 +
  meteor?: { n: number; spreadX: number; dmg: number; radius: number };
  orbital?: { w: number };        // 착탄 x에 하늘에서 수직 빔
  cut?: { w: number; depth: number };
  blizzard?: { r: number };
  build?: number;                 // 흙 둔덕 생성 반경
  tp?: boolean;                   // 착탄 지점으로 순간이동
  delayHit?: number;              // 맞은 적 딜레이 +
}

export interface ShotDef {
  id: string;
  name: T2;
  desc: T2;
  dmg: number;
  radius: number;
  terrain?: number;   // 지형 파괴 배율(기본 1)
  speed?: number;     // 속도 배율
  grav?: number;      // 중력 배율
  wind?: number;      // 바람 영향 배율
  count?: number;     // 한 번에 나가는 수
  spread?: number;    // 부채꼴 각도
  burst?: number;     // 차례로 나가는 수
  delay: number;      // 행동 딜레이 비용
  fx: ShotFx;
  color: string;
  size?: number;      // 포탄 크기
  b?: ShotBehavior;
}

export type TankShape = 'vulcan' | 'swarm' | 'catapult' | 'laser' | 'drill' | 'frost' | 'bounce' | 'sniper' | 'boss';

export interface TraitDef { id: string; name: T2; desc: T2; mods: Partial<Mods> }

export interface TankDef {
  id: string;
  name: T2;
  role: T2;
  blurb: T2;
  shape: TankShape;
  colors: { body: string; body2: string; accent: string; track: string; glow: string };
  hp: number;
  fuel: number;
  angle: [number, number];
  shots: [ShotDef, ShotDef, ShotDef];
  passive: { name: T2; desc: T2; mods: Partial<Mods> };
  traits: [TraitDef, TraitDef];
  unlock: { kind: 'start' } | { kind: 'pass'; tier: number } | { kind: 'gold'; cost: number } | { kind: 'stage'; stage: string };
  stats: { power: number; range: number; control: number; mobility: number }; // 1~5, 격납고 표시용
}

export interface ItemDef {
  id: string;
  name: T2;
  desc: T2;
  icon: string;    // 아이콘 그림 키(폴백 렌더러 모양)
  delay: number;   // 사용 딜레이
  unlock: number;  // 계정 레벨
  cost: number;    // 상점 가격(0 = 기본)
}

export type MapHazard = 'void' | 'lava' | 'water' | 'acid';
export interface MapDef {
  bgCrop?: number;
  texGain?: number;  // 지형 질감 밝기 배수(어두운 질감 맵)   // 배경 그림 위에서부터 쓸 비율(아래가 밋밋한 그림)
  id: string;
  name: T2;
  desc: T2;
  bg: string;              // 원경 그림 파일 키(art/bg_<key>.jpg)
  sky: [string, string, string];
  far: string; mid: string; mid2: string;  // 폴백 산맥 색
  ground: { top: string; top2: string; dirt: string; dirt2: string; deep: string; rock: string; speck: string };
  hazard: MapHazard;
  hazardColor: [string, string];
  gravity: number;
  wind: number;            // 최대 풍속(0~10)
  gen: 'islands' | 'canyon' | 'glacier' | 'city' | 'ruins' | 'swamp' | 'station' | 'citadel';
  gimmick: T2;
  ice?: boolean; emp?: boolean; gust?: boolean; spores?: boolean; updraft?: boolean; turrets?: boolean; bridges?: boolean;
  music: number;           // BGM 조성
}

export interface CardDef {
  id: string;
  rarity: 'common' | 'rare' | 'legend';
  name: T2;
  desc: T2;
  mods: Partial<Mods>;
  tag: 'split' | 'fire' | 'ice' | 'terrain' | 'wind' | 'crit' | 'tank' | 'tempo' | 'gold' | 'bounce';
}

export interface BossDef {
  id: string;
  name: T2;
  title: T2;
  hp: number;
  scale: number;
  colors: TankDef['colors'];
  shots: ShotDef[];
  rage: { name: T2; mods: Partial<Mods>; effect: 'lava' | 'quake' | 'storm' | 'freeze' | 'emp' | 'spawn' };
  look: 'crab' | 'dragon' | 'walrus' | 'tower' | 'beetle' | 'fortress';
}

export type Objective =
  | { type: 'destroy' }
  | { type: 'boss' }
  | { type: 'survive'; turns: number }
  | { type: 'supply'; n: number }
  | { type: 'hill'; turns: number };

export type StarRule =
  | { type: 'win' }
  | { type: 'turns'; n: number }
  | { type: 'hp'; pct: number }
  | { type: 'highAngle' }
  | { type: 'bungee' }
  | { type: 'noItem' }
  | { type: 'direct'; n: number };

export interface EnemySpec { tank?: string; boss?: string; ai: number; hp?: number; turret?: boolean }
export interface StageDef {
  id: string;
  ch: number;
  n: number;
  name: T2;
  map: string;
  seed: number;
  obj: Objective;
  enemies: EnemySpec[];
  allies?: EnemySpec[];
  stars: [StarRule, StarRule, StarRule];
  gold: number;
  xp: number;
  intro: T2;
}

export interface QuestDef { id: string; kind: 'daily' | 'weekly'; name: T2; stat: string; n: number; gold: number; xp: number }
export interface AchievementDef { id: string; name: T2; desc: T2; stat: string; n: number }
export interface PassTier { tier: number; reward: Reward }
export type Reward =
  | { kind: 'gold'; n: number }
  | { kind: 'tank'; id: string }
  | { kind: 'skin'; id: string }
  | { kind: 'trail'; id: string }
  | { kind: 'title'; id: string; name: T2 }
  | { kind: 'item'; id: string };
