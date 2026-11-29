import type { ItemDef } from './types';

// 전략 로드아웃 아이템 10종. 전투 전에 4칸에 장착, 전투마다 1번씩 사용
export const ITEMS: ItemDef[] = [
  { id: 'double', icon: 'double', delay: 250, unlock: 1, cost: 0, name: { ko: '더블샷', en: 'Double Shot' }, desc: { ko: '이번 턴에 같은 조준으로 두 번 쏜다', en: 'Fire twice this turn with the same aim' } },
  { id: 'overcharge', icon: 'bolt', delay: 100, unlock: 1, cost: 0, name: { ko: '오버차지', en: 'Overcharge' }, desc: { ko: '이번 발사 피해 +35%', en: '+35% damage on this shot' } },
  { id: 'repair', icon: 'wrench', delay: 150, unlock: 1, cost: 0, name: { ko: '긴급 수리킷', en: 'Repair Kit' }, desc: { ko: '최대 체력의 30% 회복', en: 'Restore 30% of max HP' } },
  { id: 'barrier', icon: 'shield', delay: 150, unlock: 1, cost: 0, name: { ko: '에너지 배리어', en: 'Energy Barrier' }, desc: { ko: '피해 200을 막는 실드', en: 'Gain a 200-point shield' } },
  { id: 'scope', icon: 'scope', delay: 0, unlock: 2, cost: 300, name: { ko: '스마트 조준경', en: 'Smart Scope' }, desc: { ko: '이번 턴 궤적 앞 55%를 보여 준다', en: 'Shows the first 55% of your trajectory this turn' } },
  { id: 'teleport', icon: 'tele', delay: 200, unlock: 3, cost: 400, name: { ko: '텔레포트탄', en: 'Teleport Shell' }, desc: { ko: '이번 발사가 떨어진 곳으로 이동한다', en: 'Warp to where this shot lands' } },
  { id: 'windbreak', icon: 'wind', delay: 100, unlock: 4, cost: 450, name: { ko: '윈드 브레이커', en: 'Wind Breaker' }, desc: { ko: '바람을 없애거나(한 번 더 누르면) 거꾸로', en: 'Calm the wind (press again to reverse it)' } },
  { id: 'rebuild', icon: 'dirt', delay: 150, unlock: 5, cost: 500, name: { ko: '지형 재건탄', en: 'Dirt Shell' }, desc: { ko: '이번 발사가 흙 둔덕을 만든다(엄폐, 다리)', en: 'This shot builds a dirt mound (cover or bridge)' } },
  { id: 'hack', icon: 'clock', delay: 100, unlock: 6, cost: 600, name: { ko: '딜레이 해킹', en: 'Delay Hack' }, desc: { ko: '모든 적의 다음 차례를 +250 뒤로 민다', en: 'Push every enemy\'s next turn back by 250' } },
  { id: 'magnet', icon: 'magnet', delay: 100, unlock: 7, cost: 650, name: { ko: '자석 유도탄', en: 'Magnet Shell' }, desc: { ko: '이번 발사가 적 근처에서 휜다', en: 'This shot curves toward nearby foes' } },
];
export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const DEFAULT_LOADOUT = ['double', 'overcharge', 'repair', 'barrier'];
