import type { CardDef } from './types';

// 원정(로그라이크) 전술 모듈과 유물 카드. 승리할 때마다 3장 중 1장
const c = (id: string, rarity: CardDef['rarity'], tag: CardDef['tag'], ko: string, en: string, dko: string, den: string, mods: CardDef['mods']): CardDef =>
  ({ id, rarity, tag, name: { ko, en }, desc: { ko: dko, en: den }, mods });

export const CARDS: CardDef[] = [
  // 분열 시너지
  c('split3', 'rare', 'split', '삼분열 탄두', 'Tri-Split Warhead', '60도 이상 고각샷이 정점에서 3발로 분열', 'Shots at 60°+ split into 3 at the apex', { apexSplit: 3 }),
  c('split5', 'legend', 'split', '오분열 탄두', 'Penta-Split Warhead', '고각샷 분열 +5', 'High-angle shots split into 5 more', { apexSplit: 5 }),
  c('splitfire', 'rare', 'fire', '불꽃 파편', 'Burning Shards', '분열탄마다 화염 장판 2턴', 'Each split shell leaves fire for 2 turns', { splitFire: 2 }),
  c('highangle', 'common', 'split', '하늘 포수', 'Sky Gunner', '고각샷 피해 +25%', '+25% high-angle damage', { highAngle: 0.25 }),
  c('highangle2', 'rare', 'split', '구름 저격', 'Cloud Sniper', '고각샷 피해 +45%', '+45% high-angle damage', { highAngle: 0.45 }),
  // 화염
  c('ember', 'common', 'fire', '불씨', 'Embers', '모든 착탄에 화염 1턴', 'Every impact burns for 1 turn', { fireOnHit: 1 }),
  c('inferno', 'rare', 'fire', '지옥불', 'Hellfire', '모든 착탄에 화염 2턴', 'Every impact burns for 2 turns', { fireOnHit: 2 }),
  c('burncrit', 'rare', 'fire', '화상 집중', 'Searing Focus', '화상 적에게 피해 2배', 'Double damage to burning foes', { burnCrit: 1 }),
  c('burncrit2', 'common', 'fire', '그을음', 'Scorch', '화상 적에게 피해 +30%', '+30% damage to burning foes', { burnCrit: 0.3 }),
  // 얼음
  c('frostbite', 'common', 'ice', '서리', 'Frostbite', '명중 시 15% 확률 빙결', '15% chance to freeze on hit', { freezeChance: 0.15 }),
  c('deepfreeze', 'rare', 'ice', '절대영도', 'Absolute Zero', '명중 시 35% 확률 빙결', '35% chance to freeze on hit', { freezeChance: 0.35 }),
  c('shatter', 'rare', 'ice', '산산조각', 'Shatter', '빙결 적에게 피해 +60%', '+60% damage to frozen foes', { frozenDmg: 0.6 }),
  // 지형
  c('excavate', 'common', 'terrain', '굴착기', 'Excavator', '지형 파괴 +40%', '+40% terrain destruction', { terrain: 0.4 }),
  c('cratershield', 'rare', 'terrain', '흙 방패', 'Crater Shield', '파괴한 지형만큼 실드 충전', 'Gain shield from terrain destroyed', { craterShield: 30 }),
  c('bungeeturn', 'legend', 'terrain', '낙하 추격', 'Freefall Hunter', '번지 킬 때 즉시 추가 턴', 'Bungee kills grant an instant extra turn', { bungeeTurn: 1 }),
  c('quake', 'rare', 'terrain', '지진탄', 'Quake Shells', '넉백 +60%, 지형 파괴 +20%', '+60% knockback, +20% terrain destruction', { knock: 0.6, terrain: 0.2 }),
  c('bigboom', 'common', 'terrain', '큰 폭발', 'Big Boom', '폭발 반경 +20%', '+20% blast radius', { radius: 0.2 }),
  c('megaboom', 'legend', 'terrain', '초신성', 'Supernova', '폭발 반경 +45%, 피해 +10%', '+45% blast radius, +10% damage', { radius: 0.45, dmg: 0.1 }),
  // 바람
  c('windrider', 'rare', 'wind', '폭풍 타기', 'Storm Rider', '바람이 셀수록 피해 최대 +60%', 'Up to +60% damage in strong wind', { windDmg: 0.6 }),
  c('breeze', 'common', 'wind', '순풍', 'Tailwind', '바람이 셀수록 피해 최대 +25%', 'Up to +25% damage in strong wind', { windDmg: 0.25 }),
  // 치명
  c('crit1', 'common', 'crit', '정밀 조준', 'Precision', '치명타 확률 +12%', '+12% crit chance', { crit: 0.12 }),
  c('crit2', 'rare', 'crit', '급소 사냥', 'Weakspot Hunter', '치명타 확률 +20%, 배율 +0.5', '+20% crit chance, +0.5 crit multiplier', { crit: 0.2, critMul: 0.5 }),
  c('direct', 'common', 'crit', '직격 장인', 'Bullseye', '직격 피해 +35%', '+35% direct hit damage', { direct: 0.35 }),
  c('longshot', 'rare', 'crit', '원거리 포격', 'Long Range', '500px마다 피해 +15%', '+15% damage per 500px', { distDmg: 0.15 }),
  c('firststrike', 'common', 'crit', '선제 타격', 'First Strike', '전투 첫 발 피해 +80%', '+80% damage on your first shot', { firstStrike: 0.8 }),
  c('berserk', 'rare', 'crit', '궁지의 반격', 'Last Stand', '체력 35% 이하일 때 피해 +50%', '+50% damage when below 35% HP', { lowHpDmg: 0.5 }),
  // 생존
  c('plating', 'common', 'tank', '증가 장갑', 'Extra Plating', '최대 체력 +20%', '+20% max HP', { hp: 0.2 }),
  c('fortress', 'rare', 'tank', '요새화', 'Fortified', '최대 체력 +35%, 받는 피해 -10%', '+35% max HP, -10% damage taken', { hp: 0.35, armor: 0.1 }),
  c('leech', 'rare', 'tank', '흡수 코어', 'Leech Core', '준 피해의 15% 회복', 'Heal 15% of damage dealt', { lifesteal: 0.15 }),
  c('regen', 'common', 'tank', '자가 수리', 'Nanorepair', '내 턴마다 최대 체력 4% 회복', 'Heal 4% max HP each turn', { regen: 0.04 }),
  c('thorns', 'common', 'tank', '가시 장갑', 'Spiked Armor', '받은 피해 30% 반사', 'Reflect 30% of damage taken', { thorns: 0.3 }),
  c('shieldstart', 'common', 'tank', '방어막 발생기', 'Shield Generator', '전투 시작 실드 150', 'Start each battle with a 150 shield', { startShield: 150 }),
  c('vampire', 'legend', 'tank', '처형자', 'Executioner', '처치하면 최대 체력 25% 회복', 'Heal 25% max HP on kill', { killHeal: 0.25 }),
  // 템포
  c('quick', 'common', 'tempo', '빠른 손', 'Quick Hands', '행동 딜레이 -12%', '-12% action delay', { delay: 0.12 }),
  c('overclock', 'rare', 'tempo', '오버클럭', 'Overclock', '행동 딜레이 -22%', '-22% action delay', { delay: 0.22 }),
  c('charge', 'common', 'tempo', '충전기', 'Capacitor', '궁극기 게이지 +30%', '+30% ultimate charge', { gauge: 0.3 }),
  c('ssstart', 'rare', 'tempo', '예열 완료', 'Pre-Charged', '전투 시작 게이지 60', 'Start battles with 60 ultimate charge', { ssStart: 60 }),
  c('fuel', 'common', 'tempo', '보조 연료', 'Spare Fuel', '이동 연료 +50%', '+50% move fuel', { fuel: 0.5 }),
  c('items', 'rare', 'tempo', '탄약 상자', 'Ammo Cache', '아이템 사용 +1회씩', '+1 use of every item', { itemCharge: 1 }),
  // 튕김
  c('rubber', 'common', 'bounce', '고무 탄두', 'Rubber Tips', '튕김 +1', '+1 bounce', { bounceAdd: 1 }),
  c('pinball', 'rare', 'bounce', '핀볼 마스터', 'Pinball Wizard', '튕김 +2, 직격 +15%', '+2 bounces, +15% direct damage', { bounceAdd: 2, direct: 0.15 }),
  c('seeker', 'rare', 'bounce', '추적 장치', 'Seeker Chip', '모든 탄이 적 근처에서 휨', 'All shots curve toward nearby foes', { homing: 0.6 }),
  c('extra', 'legend', 'split', '쌍열 포신', 'Twin Barrel', '일반탄 +1발', '+1 shell on normal shots', { extraShell: 1 }),
  c('toxin', 'common', 'fire', '맹독 탄두', 'Toxin Tips', '명중한 적은 3턴 동안 독(턴마다 40)', 'Poison hit foes (40 per turn for 3 turns)', { poison: 40 }),
  // 골드
  c('greed', 'common', 'gold', '전리품', 'Spoils', '골드 획득 +30%', '+30% gold', { goldGain: 0.3 }),
  c('supply', 'common', 'gold', '보급 장교', 'Quartermaster', '보급 상자 효과 +60%', '+60% supply crate effects', { supplyBonus: 0.6 }),
  c('breaker', 'common', 'crit', '실드 브레이커', 'Shield Breaker', '실드에 주는 피해 +80%', '+80% damage to shields', { shieldBreak: 0.8 }),
  c('glass', 'legend', 'crit', '유리 대포', 'Glass Cannon', '피해 +45%, 최대 체력 -20%', '+45% damage, -20% max HP', { dmg: 0.45, hp: -0.2 }),
];
export const CARD_BY_ID: Record<string, CardDef> = Object.fromEntries(CARDS.map((x) => [x.id, x]));
