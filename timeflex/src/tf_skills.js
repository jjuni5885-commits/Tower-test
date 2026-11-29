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
