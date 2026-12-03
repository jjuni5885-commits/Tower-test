// ===== tf_skills.js : v1.7 시간 기술 3종 (Q 역행, W 가속, E 시간 균열) =====
// 방향 문서 docs/타임플렉스_업데이트_방향.md v1.7 1번. 화면 없는 계산만(시험 도구 fdload.js도 읽음). 그림, 소리, 단추는 tf_v17.js
// 단추 칸 이름(rain, wall, last), 연구 id, 임무 id, 저장 키는 그대로 두고 내용만 바꾼다(지인 저장이 그대로 맞게)
//   rain 칸 = 역행(방어): 고른 곳 둘레의 적을 길 뒤로 3칸 되감기(우두머리는 절반)
//   wall 칸 = 가속(화력): 6초 동안 모든 탑의 시간이 2배로 흐름(공격 속도 x2)
//   last 칸 = 시간 균열(집중): 6초 동안 균열 안 적이 받는 피해 +30%, 감속 없음. 표식 엔진(markT, markA) 재사용, 끝날 때 쌓인 피해를 큰 숫자로
// 해금: 1장 1판 역행, 2판 가속, 3판 시간 균열 (ui.js skillsFor: c1s01, c1s02를 이기면)
var TF_SK = { rwR: 1.6, rwD: 3, rwBoss: 0.5, haT: 6, haMul: 2, rfR: 1.8, rfT: 6, rfA: 0.3 };
SKILLS.rain = { name: '역행', cd: 24, unlock: 0, desc: '고른 곳의 적을 길 뒤로 3칸 되감는다.' };
SKILLS.wall = { name: '가속', cd: 36, unlock: 1, desc: '6초 동안 모든 탑의 공격 속도가 2배가 된다.' };
SKILLS.last = { name: '시간 균열', cd: 40, unlock: 2, desc: '6초 동안 균열 안의 적이 받는 피해가 30% 늘어난다.' };
// 연구: 같은 id와 효과 칸을 새 기술 뜻으로 읽음 (rainN 되감는 거리, barHp 가속 지속, lastDmg 균열 지속)
RESEARCH.forEach(function (r) {
  if (r.id === 'rain') { r.name = '역행 숙련'; r.desc = '역행 재사용 -20%, 되감는 거리 +30%'; }
  else if (r.id === 'barr') { r.name = '가속 숙련'; r.desc = '가속 지속 시간 +50%'; }
  else if (r.id === 'last') { r.name = '시간 균열 숙련'; r.desc = '시간 균열 재사용 -25%, 지속 시간 +30%'; }
});
// v1.9.7 공방 단계(팀장 12/3 "강화 깊이"): 연구마다 여러 단계. 별 쓸 곳이 약 45개 → 약 400개(1회차 보통 315 + 어려움, 깃발).
// 저장(SAVE.res[id])은 옛 1(배움)을 1단계로 읽고 그 뒤로는 단계 숫자. 탑 피해는 탑 키 대신 공격 종류(kinds)로 묶어 시대 탑에도 붙음
//   max 단계 수, costs 단계별 별, fx 1단계 효과, up 2단계부터 단계마다 더하는 효과, kd 피해, kr 사거리, eff 화면 글(현재 단계 합계)
var TF_RES_KIND = {
  archer: ['arrow', 'sniper', 'gatling', 'barracks'],
  siege: ['bolt', 'stone', 'shell', 'flask', 'salvo', 'navgun', 'broadside', 'hwacha', 'missile', 'flak', 'airbase'],
  arcane: ['cone', 'orb', 'pulse', 'tesla', 'beam2', 'aura', 'totem', 'talisman']
};
var TF_RES_UP = {
  gold1: { max: 5, costs: [2, 3, 4, 6, 8], up: { startGold: 40 } },
  wall: { max: 4, costs: [3, 4, 6, 8], up: { lives: 2 } },
  archer: { max: 8, costs: [3, 4, 5, 6, 8, 10, 12, 14], fx: { kd: 0.12, kr: 0.08 }, up: { kd: 0.05, kr: 0.02 } },
  siege: { max: 8, costs: [3, 4, 5, 6, 8, 10, 12, 14], fx: { kd: 0.12 }, up: { kd: 0.05 } },
  arcane: { max: 8, costs: [3, 4, 5, 6, 8, 10, 12, 14], fx: { kd: 0.12 }, up: { kd: 0.05 } },
  winter: { max: 3, costs: [3, 4, 6], up: { slowAdd: 0.03, slowDur: 0.15 } },
  alch: { max: 3, costs: [3, 4, 6], up: { dotMul: 0.15 } },
  trade: { max: 2, costs: [2, 4], up: { refund: 0.05 } },
  horn: { max: 3, costs: [2, 3, 5], up: { earlyMul: 0.25 } },
  loot: { max: 4, costs: [3, 4, 6, 8], up: { obsGold: 0.2, killGold: 0.04 } },
  rain: { max: 4, costs: [3, 5, 7, 9], up: { rainCd: -0.08, rainN: 0.15 } },
  barr: { max: 4, costs: [3, 5, 7, 9], up: { barHp: 0.25 } },
  last: { max: 4, costs: [4, 5, 7, 9], up: { lastCd: -0.08, lastDmg: 0.15 } },
  eng: { max: 3, costs: [5, 8, 12], up: { costMul: -0.04 } }
};
// 화면 글: [한국어 틀, 값...] (값은 % 등 화면 숫자). ui.js openResearch가 T(틀, 값...)로 씀
var TF_RES_EFF = {
  gold1: function (f) { return ['시작 금화 +{0}', f.startGold]; }, gold2: function (f) { return ['시작 금화 +{0}', f.startGold]; },
  wall: function (f) { return ['생명 +{0}', f.lives]; },
  archer: function (f) { return ['돌팔매, 활, 총 피해 +{0}%, 사거리 +{1}%', Math.round(f.kd * 100), Math.round(f.kr * 100)]; },
  siege: function (f) { return ['투창, 투석, 대포 피해 +{0}%', Math.round(f.kd * 100)]; },
  arcane: function (f) { return ['불, 신비, 번개 탑 피해 +{0}%', Math.round(f.kd * 100)]; },
  winter: function (f) { return ['둔화 +{0}%p, 지속 시간 +{1}%', Math.round(f.slowAdd * 100), Math.round(f.slowDur * 100)]; },
  alch: function (f) { return ['화상, 독 피해 +{0}%', Math.round(f.dotMul * 100)]; },
  trade: function (f) { return ['판매할 때 돌려받는 금화 {0}%', Math.round(70 + f.refund * 100)]; },
  horn: function (f) { return ['웨이브를 일찍 부를 때 받는 금화 +{0}%', Math.round(f.earlyMul * 100)]; },
  loot: function (f) { return ['장애물 금화 +{0}%, 처치 금화 +{1}%', Math.round(f.obsGold * 100), Math.round(f.killGold * 100)]; },
  rain: function (f) { return ['역행 재사용 -{0}%, 되감는 거리 +{1}%', Math.round(-f.rainCd * 100), Math.round(f.rainN * 100)]; },
  barr: function (f) { return ['가속 지속 시간 +{0}%', Math.round(f.barHp * 100)]; },
  last: function (f) { return ['시간 균열 재사용 -{0}%, 지속 시간 +{1}%', Math.round(-f.lastCd * 100), Math.round(f.lastDmg * 100)]; },
  eng: function (f) { return ['건설, 강화 비용 -{0}%', Math.round(-f.costMul * 100)]; }
};
RESEARCH.forEach(function (r) {
  var u = TF_RES_UP[r.id]; if (!u) return;
  r.max = u.max; r.costs = u.costs; r.up = u.up; r.cost = u.costs[0];
  if (u.fx) r.fx = u.fx;
  if (TF_RES_KIND[r.id]) r.kinds = TF_RES_KIND[r.id];
  if (r.id === 'archer') r.name = '사수 훈련';
  else if (r.id === 'arcane') r.name = '불과 신비';
});
function tfRewindDist(g) { return TF_SK.rwD * (1 + (g.R.rainN || 0)); }
function tfHasteDur(g) { return TF_SK.haT * (1 + (g.R.barHp || 0)); }
function tfRiftDur(g) { return TF_SK.rfT * (1 + (g.R.lastDmg || 0)); }

// Q 역행: 원 안의 적(하늘, 바다, 숨은 적 포함)을 길 뒤로. 되감긴 적은 잠깐 푸른 잔상(e.rwT)
castRain = function (g, x, y) {
  var s = g.sk.rain; if (s.cd > 0 || !g.unlockedSkills.rain) return false;
  s.cd = skillCd(g, 'rain');
  var D = tfRewindDist(g), R = TF_SK.rwR, hit = [];
  for (var i = 0; i < g.enemies.length; i++) {
    var e = g.enemies[i]; if (e.dead || e.kneel || !e.P) continue;
    var rr = R + (e.size || 0.5) * 0.2; if (d2(e.x, e.y, x, y) > rr * rr) continue;
    var back = e.boss ? D * TF_SK.rwBoss : D, x0 = e.x, y0 = e.y;
    e.d = Math.max(0, e.d - back); e.blocked = null; placeEnemy(e); e.rwT = 0.7;
    hit.push({ x0: x0, y0: y0, x1: e.x, y1: e.y, boss: e.boss ? 1 : 0 });
  }
  emit(g, 'rewind', { x: x, y: y, r: R, hit: hit });
  return true;
};
// W 가속: 겨누지 않고 바로. stepGame이 g.hasteT 동안 탑에 dt x g.hasteMul을 넘김
castWall = function (g) {
  var s = g.sk.wall; if (s.cd > 0 || !g.unlockedSkills.wall) return false;
  s.cd = skillCd(g, 'wall');
  g.hasteT = tfHasteDur(g); g.hasteMax = g.hasteT; g.hasteMul = TF_SK.haMul;
  emit(g, 'haste', { T: g.hasteT });
  return true;
};
// E 시간 균열: 바닥에 균열 구역(zone kind 'rift'). 옛 마지막 장면(무릎 꿇은 바르칸)이 있으면 옛 최후의 화살 그대로
var tfCastLast0 = castLast;
castLast = function (g, x, y) {
  if (g.finale === 1) return tfCastLast0(g, x, y);
  var s = g.sk.last; if (s.cd > 0 || !g.unlockedSkills.last) return false;
  s.cd = skillCd(g, 'last');
  var T = tfRiftDur(g);
  g.zones.push({ kind: 'rift', x: x, y: y, r: TF_SK.rfR, t: T, T: T, sum: 0, n: 0 });
  emit(g, 'rift', { x: x, y: y, r: TF_SK.rfR, T: T });
  return true;
};
// 균열 한 걸음(updateZones가 부름): 안에 든 적에게 표식 +30%를 짧게 계속 걸고, 맞은 피해를 z.sum에 모음(hurt가 e.riftZ로 더함)
function tfRiftTick(g, z, dt) {
  var rr = z.r * z.r;
  for (var i = 0; i < g.enemies.length; i++) {
    var e = g.enemies[i]; if (e.dead) continue;
    var dx = e.x - z.x, dy = e.y - z.y, inside = dx * dx + dy * dy <= rr + (e.size || 0.5) * 0.3;
    if (inside) { e.markT = Math.max(e.markT || 0, 0.2); e.markA = Math.max(e.markA || 0, TF_SK.rfA); if (e.riftZ !== z) { e.riftZ = z; z.n++; } }
    else if (e.riftZ === z) e.riftZ = null;
  }
}
function tfRiftEnd(g, z) {
  for (var i = 0; i < g.enemies.length; i++) if (g.enemies[i].riftZ === z) g.enemies[i].riftZ = null;
  emit(g, 'riftEnd', { x: z.x, y: z.y, r: z.r, sum: Math.round(z.sum), n: z.n });
}
