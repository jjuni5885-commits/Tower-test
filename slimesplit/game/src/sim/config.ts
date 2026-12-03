// 규칙 수치. 시뮬 봇 결과로 조정한다(docs/BALANCE.md)
export const RULES = {
  w: 8,
  h: 6,
  actionsPerTurn: 2,
  maxSize: 4,
  maxUnits: 12,
  moveSmall: 2, // 크기 1~2
  moveBig: 1,   // 크기 3~4
  slamDist: 2,  // 크기 3~4가 때리면 조각이 날아가는 칸
  maxTurns: 30,
  runRegen: 2,   // 섬을 깬 뒤 회복하는 질량
  runMaxMass: 12,// 런 중 아군 질량 상한
  edge: 'splat' as 'crush' | 'splat',     // 조각이 벽·판 밖에 부딪힐 때
  unitHit: 'chain' as 'crush' | 'chain',  // 조각이 상대 코어에 부딪힐 때
  // 'telegraph': 적이 다가와 다음 턴 때릴 칸을 예고(Into the Breach식)
  // 'live': 적이 다가와 바로 때림. 화면은 '지금 턴을 끝내면 적이 할 일'을 미리보기로 보여 줌
  enemyMode: 'live' as 'telegraph' | 'live',
};
