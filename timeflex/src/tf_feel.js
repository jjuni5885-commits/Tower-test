// ===== tf_feel.js : v1.9.6 타격감과 소리 (팀장 12/3 "목표대로 부족한 점 채워": 처음 5분 안에 '잘 만들었네') =====
// 1) 소리: 귀염판에서 물려받은 장난감 '뿅, 퐁' 소리를 시대에 맞는 묵직한 소리로 바꿈. 이름(SFX_DEF 키)은 그대로라 부르는 곳은 안 고침
//    던지기(bow 돌팔매, 활 / thunk 투창, 노포) = 휙 바람 + 손끝 탁, 맞음(hit, pok, hitBig) = 둔탁한 퍽 + 짧은 딱,
//    치명타(crit) = 크게 딱 + 쇠 울림, 처치(kill, dieBig) = 퍽 + 만화식 '윽' 소리, 쓰러져 땅에 닿음(tfFall, tfFallB) = 쿵 + 자갈
//    SFX.init(main.js) 전에 이 파일이 실려 녹음 때 새 정의가 쓰임
// 2) 맞을 때 그림: 분홍 하트, 사탕 별 대신 흰 충격 + 날아온 방향으로 튀는 돌, 나무 파편과 불티, 흙먼지 (시대 재료는 render.js fxEraKit)
//    죽는 동작(맞은 반대쪽으로 날아가 쓰러짐)은 render.js killFx와 drawParts 'poof' ko, 사수 던지는 동작은 tf_art_tower.js tfManParts

// ---------- 소리 재료 ----------
// 거르개를 지나는 소리: 만들고 그 입구(거르개)를 돌려줌
function tfsFilt(c, d, type, f, q) { var b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 1; b.connect(d); return b; }
// 휙: 띠 거르개 잡음이 낮은 데서 높은 데로 지나감
function tfsWhoosh(c, d, t, dur, vol, f0, f1) { nz(c, d, t, dur, vol, 'bandpass', f0, f1, 1.4, dur * 0.35); nz(c, d, t + dur * 0.2, dur * 0.7, vol * 0.4, 'bandpass', f1 * 0.6, f0 * 0.8, 2, dur * 0.2); }
// 퍽: 낮은 몸통 + 중역 '툭' + 짧은 타격 잡음
function tfsThud(c, d, t, f0, dur, vol, crack) {
  tone(c, d, 'sine', f0 * 1.6, f0 * 0.5, t, dur, vol, 0.001, dur * 0.8);
  tone(c, d, 'triangle', f0 * 3.2, f0 * 1.4, t, dur * 0.45, vol * 0.35, 0.001, dur * 0.3);
  nz(c, d, t, dur * 0.7, vol * 0.5, 'lowpass', 900, 250, 0.8, 0.001);
  if (crack) nz(c, d, t, 0.018, vol * crack, 'bandpass', 2400, 1300, 1.2, 0.0008);
}
// 만화식 '윽' (짧은 목소리): 톱니파를 두 모음 띠(여닫이 소리)로 거름. 무섭지 않게 짧고 높게
function tfsGrunt(c, d, t, f0, dur, vol) {
  var a = tfsFilt(c, d, 'bandpass', 720, 4), b = tfsFilt(c, d, 'bandpass', 1150, 5), lo = tfsFilt(c, d, 'lowpass', 1600, 0.7);
  tone(c, a, 'sawtooth', f0, f0 * 0.62, t, dur, vol, 0.012, dur * 0.6);
  tone(c, b, 'sawtooth', f0, f0 * 0.62, t, dur, vol * 0.55, 0.012, dur * 0.6);
  tone(c, lo, 'triangle', f0, f0 * 0.62, t, dur, vol * 0.35, 0.012, dur * 0.6);
}
// 자갈 튐: 아주 짧은 높은 딱딱이 몇 개
function tfsPebbles(c, d, t, n, vol) { for (var i = 0; i < n; i++) { var f = 1800 + Math.random() * 2400; nz(c, d, t + 0.02 + i * (0.035 + Math.random() * 0.04), 0.012, vol * (1 - i * 0.18), 'bandpass', f, f, 3, 0.0008); } }

// ---------- 새 정의 [길이, 만드는 함수, 크기 보정] ----------
(function () {
  if (typeof SFX_DEF === 'undefined') return;
  var D = {
    // 돌팔매, 활: 줄 튕김 '탁' + 휙
    bow: [0.3, function (c, d) { nz(c, d, 0, 0.01, 0.5, 'highpass', 2600, 2600, 0.8, 0.0006); tone(c, d, 'triangle', 240, 150, 0, 0.06, 0.2, 0.001, 0.04); tfsWhoosh(c, d, 0.01, 0.2, 0.42, 700, 2600); }, 1.2],
    bowS: [0.32, function (c, d) { nz(c, d, 0, 0.01, 0.45, 'highpass', 2600, 2600, 0.8, 0.0006); tfsWhoosh(c, d, 0.0, 0.18, 0.36, 800, 2800); tfsWhoosh(c, d, 0.05, 0.18, 0.3, 700, 2500); }, 1.1],
    // 투창, 노포: 굵은 나무 '턱' + 묵직한 휙
    thunk: [0.42, function (c, d) { tfsThud(c, d, 0, 140, 0.08, 0.45, 0.25); tfsWhoosh(c, d, 0.02, 0.3, 0.5, 350, 1500); }, 1.0],
    // 맞음: 둔탁한 퍽 (돌, 몽둥이)
    hit: [0.2, function (c, d) { tfsThud(c, d, 0, 120, 0.1, 0.7, 0.55); }, 1.5],
    pok: [0.14, function (c, d) { nz(c, d, 0, 0.02, 0.5, 'bandpass', 1900, 1100, 1.1, 0.0008); tone(c, d, 'sine', 260, 120, 0, 0.05, 0.35, 0.001, 0.035); }, 1.7],
    hitBig: [0.42, function (c, d) { tfsThud(c, d, 0, 85, 0.2, 0.85, 0.7); nz(c, d, 0.01, 0.16, 0.22, 'lowpass', 600, 150, 0.7, 0.004); tfsPebbles(c, d, 0.02, 2, 0.12); }, 1.3],
    // 치명타: 크게 딱 + 쇠 울림 + 낮은 쿵
    crit: [0.6, function (c, d) { nz(c, d, 0, 0.022, 0.75, 'bandpass', 3000, 1500, 0.9, 0.0006); tfsThud(c, d, 0, 95, 0.22, 0.8, 0); if (typeof sn2Metal === 'function') sn2Metal(c, d, 0.005, 980, 0.45, 0.16); tone(c, d, 'sine', 1900, 1500, 0, 0.12, 0.08, 0.001, 0.1); }, 1.0],
    // 처치: 퍽 + '윽'
    kill: [0.38, function (c, d) { tfsThud(c, d, 0, 110, 0.12, 0.6, 0.45); tfsGrunt(c, d, 0.015, 230, 0.17, 0.32); }, 1.6],
    dieBig: [0.6, function (c, d) { tfsThud(c, d, 0, 70, 0.26, 0.85, 0.6); tfsGrunt(c, d, 0.02, 140, 0.28, 0.38); nz(c, d, 0.03, 0.3, 0.2, 'lowpass', 500, 120, 0.7, 0.01); }, 1.4],
    // 흙먼지 '푸스스'
    pop: [0.26, function (c, d) { nz(c, d, 0, 0.22, 0.35, 'lowpass', 1400, 300, 0.8, 0.012); }, 2.6],
    // 쓰러져 땅에 닿음
    tfFall: [0.34, function (c, d) { tfsThud(c, d, 0, 75, 0.16, 0.75, 0.2); tfsPebbles(c, d, 0.01, 3, 0.16); }, 1.8],
    tfFallB: [0.6, function (c, d) { tfsThud(c, d, 0, 48, 0.32, 0.9, 0.25); nz(c, d, 0.02, 0.4, 0.3, 'lowpass', 420, 90, 0.7, 0.01); tfsPebbles(c, d, 0.03, 4, 0.18); }, 2.0]
  };
  for (var k in D) SFX_DEF[k] = D[k];
})();

// ---------- 맞을 때 그림 ----------
// 날아온 방향(탑 → 적)의 단위 벡터
function tfHitDir(e) { var en = e.en, tw = e.tw; if (!en || !tw) return [0, 1]; var dx = en.x - tw.x, dy = en.y - tw.y, L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; }
// 파편: 방향(dx, dy) 쪽 부채꼴로 튀어 땅에 떨어짐
function tfChips(x, y, z, n, dx, dy, sp, size, cols, spread) {
  n = fxN(n); var a0 = Math.atan2(dy, dx);
  for (var i = 0; i < n; i++) { var a = a0 + (Math.random() - 0.5) * (spread || 1.4), v = sp * (0.6 + Math.random() * 0.8); addP({ k: 'debris', x: x, y: y, z: z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: 1.2 + Math.random() * 1.8, grav: 9, dr: 1.4, life: 0.45 + Math.random() * 0.25, size: size * (0.7 + Math.random() * 0.6), col: fxPick(cols), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 20, fl: 10 + Math.random() * 8, ph: Math.random() * 6 }); }
}
function tfSparks(x, y, z, n, dx, dy, sp, size, cols) {
  n = fxN(n); var a0 = Math.atan2(dy, dx);
  for (var i = 0; i < n; i++) { var a = a0 + (Math.random() - 0.5) * 1.8, v = sp * (0.6 + Math.random() * 0.7); addP({ k: 'spark', x: x, y: y, z: z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: (Math.random() - 0.2) * sp * 0.6, dr: 3, life: 0.18 + Math.random() * 0.12, size: size * (0.7 + Math.random() * 0.6), col: fxPick(cols), rot: Math.random(), vr: 0 }); }
}
// 돌팔매(화살 종류)와 투창(노포 종류) 맞음: 분홍 하트, 사탕 별 대신
FX_EV.hit = function (g, e) {
  if (e.k !== 'arrow' && e.k !== 'bolt') return false;
  var en = e.en, hz = en ? fxBodyZ(en) : 0.35, hx = en ? en.x : e.x, hy = en ? en.y : e.y + 0.4, bolt = e.k === 'bolt', lv = e.tw ? e.tw.lvl : 1, dir = tfHitDir(e), busy = fxBusy();
  var FK = fxEraKit(g, en || { k: '' }), big = bolt || lv >= 4;
  if (en && e.tw) fxJelly(en, dir[0], dir[1], bolt ? 1 : 0.75);
  fxPop(hx, hy, hz, (bolt ? 0.36 : 0.25) + lv * 0.02, '#fff6e2', 0.08);
  if (!busy || bolt) fxSRing(hx, hy, hz, bolt ? 0.42 : 0.26 + lv * 0.02, '#ffe2a8', 0.16, 0);
  tfChips(hx, hy, hz, bolt ? 5 : busy ? 1 : 2 + (lv >= 3 ? 1 : 0), dir[0], dir[1], bolt ? 2.6 : 2, 0.045 + lv * 0.005, FK.bits);
  tfSparks(hx, hy, hz, bolt ? 3 : busy ? 0 : 1 + (lv >= 4 ? 1 : 0), dir[0], dir[1], 2.4, 0.06, FK.spark);
  if (!busy) fxPuffs(hx, hy, hz - 0.05, bolt ? 3 : 1, FK.dust, 0.7, 0.07 + (bolt ? 0.03 : 0), 0.32);
  if (bolt) fxShake(0.012);
  sfx('hit', bolt ? 0.34 : 0.24 + lv * 0.01); sfx(big ? 'hitBig' : 'pok', big ? 0.2 : 0.16);
  if (en && en.armor >= 0.4) { sfx('clash', 0.16); tfSparks(hx, hy, hz, 2, -dir[0], -dir[1], 2.2, 0.06, ['#ffffff', '#ffe066']); }
  return true;
};
// 치명타: 무지개 별, 분홍 고리 대신 크게 터지는 흰 충격, 금빛 빛줄기, 파편 다발
FX_EV.crit = function (g, e) {
  var cn = e.en, cz = cn ? fxBodyZ(cn) + 0.05 : 0.4, dir = tfHitDir(e), FK = fxEraKit(g, cn || { k: '' });
  if (cn && e.tw) fxJelly(cn, dir[0], dir[1], 1);
  fxPop(e.x, e.y, cz, 0.62, '#fff4d0', 0.13);
  fxStar1(e.x, e.y, cz, 0.36, '#ffd23a', 0.3);
  if (!fxBusy()) fxRays(e.x, e.y, cz, 5, 0.95);
  fxSRing(e.x, e.y, cz, 0.62, '#ffb347', 0.28, 0);
  tfChips(e.x, e.y, cz, 7, dir[0], dir[1], 3, 0.05, FK.bits, 1.8);
  tfSparks(e.x, e.y, cz, 5, dir[0], dir[1], 3.2, 0.08, ['#ffd23a', '#ffffff', '#ff9a3a']);
  sfx('crit', 0.5); sfx('hitBig', 0.3); fxShake(0.035);
  if (!(RD.hitStopCd > 0)) { RD.hitStop = Math.max(RD.hitStop || 0, 0.05); RD.hitStopCd = 0.4; }
  if (fxScreenOk() && !(RD.fxFlCd > 0)) { RD.flash = Math.max(RD.flash, 0.1); RD.flashCol = '#fff8e8'; RD.fxFlCd = 0.35; }
  var np = cn && NUM_BY[cn.id]; if (np) { np.crit = 1; np.pop = 1.4; np.ct = np.t; np.life = Math.max(np.life, np.t + 1.0); }
  return true;
};
// 돌팔매, 활 쏘기: 분홍 반짝 대신 작은 흙빛 바람 자국
FX_EV.shoot = function (g, e) {
  if (e.k !== 'archer') return false;
  var ast = arrowSt(e.tw), mo = e.tw ? mountOf(e.tw, RD.view.S) : { xs: 0, zs: 0.95 }, lv = e.lvl || 1;
  addP({ k: 'twk', x: e.x + mo.xs, y: e.y, z: mo.zs, size: 0.08 + lv * 0.015, col: '#fff2d0', life: 0.12, rot: 0, vr: 4 });
  if (ast.spr === 'arrowS') { sfx('snipe', 0.38); sfx('bow', 0.25); } else if (e.n > 1) sfx('bowS', 0.3); else sfx('bow', 0.22 + lv * 0.03);
  return true;
};
