// ===== tf_newtw.js : v1.15 새 탑 능력 (탑 정의는 tf_eras.js, 그림은 tf_art_tower2.js와 tf_v18.js TF_TWX) =====
// 불씨 화로(brazier, 2장): 종탑처럼 주변 탑을 북돋우고, 그 탑들이 때릴 때마다 불씨(맞힌 피해 x ember 만큼 초당 화상)를 붙임.
//   불에 타는 적은 재생(시대 도전 '불사의 저주')이 멈추므로 2장 도전의 짝이 되는 탑
// 모래시계(hourglass, 6장): 서리탑처럼 느리게 하고, rw초마다 범위 안 땅 적을 길 뒤로 rwD칸 되감음(우두머리 30%).
//   한 적은 세 번까지(우두머리 두 번)만 되감겨 끝없이 묶지 않음. 멈춘 모래 갈래는 되감을 때 rwStop초 멈춤
(function () {
  if (typeof refreshStats !== 'function') return;
  // ---------- 불씨: 화로 범위 안 탑에 emberB를 붙임 ----------
  var _rs = refreshStats;
  refreshStats = function (g) {
    var r = _rs.apply(this, arguments);
    var bz = g.towers.filter(function (t) { return t.st && t.st.ember > 0; });
    g.towers.forEach(function (t) {
      if (!t.st) return; t.st.emberB = 0; t.st.emberT = t.st.emberT || 0;
      if (tfBellK(t.k) || t.k === 'mint') return;
      bz.forEach(function (b) {
        var R = b.st.range || 1.6;
        if (d2(b.x, b.y, t.x, t.y) <= R * R + 0.01 && b.st.ember > t.st.emberB) { t.st.emberB = b.st.ember; t.st.emberBT = b.st.emberT || 2; }
      });
    });
    return r;
  };
  var _hurt = hurt;
  hurt = function (g, e, amt, kind, src, quiet, opt) {
    var a = _hurt.apply(this, arguments);
    var tw = src && src.tw, st = tw && tw.st;
    if (a > 0 && st && st.emberB > 0 && !e.dead && kind !== 'true') {
      var was = e.burnT > 0;
      burnE(e, amt * st.emberB * (1 + (g.R.dotMul || 0)), st.emberBT || 2);
      if (!was && e.burnT > 0 && !quiet) emit(g, 'ember', { x: e.x, y: e.y, en: e });
    }
    return a;
  };
  // ---------- 되감기 ----------
  var _step = stepGame;
  stepGame = function (g, dt) {
    var r = _step.apply(this, arguments);
    if (!g || g.over) return r;
    for (var i = 0; i < g.towers.length; i++) {
      var t = g.towers[i], st = t.st; if (!st || !(st.rw > 0)) continue;
      if (t.stunT > 0 || t.hexT > 0 || t.charmT > 0) continue;
      var tdt = g.hasteT > 0 ? dt * (g.hasteMul || 2) : dt;
      t.rwC = (t.rwC || 0) + tdt; if (t.rwC < st.rw) continue;
      var R = st.range || 1.8, hit = [];
      for (var j = 0; j < g.enemies.length; j++) {
        var e = g.enemies[j];
        if (e.dead || e.fly || e.lane || e.untarget || e.kneel || (e.rwN || 0) >= (e.boss ? 2 : 3)) continue;
        if (d2(t.x, t.y, e.x, e.y) > R * R) continue;
        hit.push(e);
      }
      if (!hit.length) { t.rwC = st.rw; continue; }   // 적이 없으면 준비된 채로 기다림
      t.rwC = 0;
      var trails = [];
      hit.forEach(function (e) {
        var x0 = e.x, y0 = e.y, d = st.rwD * (e.boss ? 0.3 : 1);
        e.d = Math.max(0, e.d - d); placeEnemy(e); e.rwN = (e.rwN || 0) + 1;
        if (st.rwStop && !e.boss) stunE(e, st.rwStop);
        trails.push([x0, y0, e.x, e.y]);
      });
      emit(g, 'rewind', { x: t.x, y: t.y, r: R, k: t.k, lvl: t.lvl, n: hit.length, tr: trails, stop: !!st.rwStop });
    }
    return r;
  };
  // ---------- 이미 그 시대를 지난 사람도 새 탑을 받음 ----------
  if (typeof startBattle === 'function' && typeof SAVE !== 'undefined') {
    var _sb = startBattle;
    startBattle = function (mi, dk, resume) {
      try {
        var M = MAPS[mi], C = M && typeof fdChapter === 'function' ? fdChapter(M.ch || 1) : null, era = C ? C.era : 0, got = [];
        [['brazier', 2], ['hourglass', 6], ['railgun', 14]].forEach(function (p) { if (TOWERS[p[0]] && era >= p[1] && !gcOwns(p[0])) { SAVE.towers[p[0]] = { n: 1, star: 0 }; got.push(p[0]); } });
        if (got.length) { saveNow(); setTimeout(function () { var nm = got.map(function (k) { return TOWERS[k].name; }).join(', '); if (typeof toast === 'function') toast(typeof T === 'function' ? T('새 탑: {t}', nm) : '새 탑: ' + nm, 2600); }, 900); }
      } catch (er) { }
      return _sb.apply(this, arguments);
    };
  }
  // ---------- 연출 ----------
  if (typeof FX_EV === 'undefined' || typeof TFP === 'undefined' || !TFP || !TFP.draw) return;
  var TAU = 6.2832;
  // 되감기: 시계 바늘이 거꾸로 돌며 금빛 고리가 안으로 모임
  TFP.draw.rewind = function (x, o, X, Y, S, u) {
    var R = o.s * S, rr = R * (1 - 0.75 * u), ry = 0.5;
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = 0.5 * (1 - u); x.drawImage(glowSpr('#ffd88a', 32), X - rr, Y - rr * ry, rr * 2, rr * 2 * ry);
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 0.95 * (1 - u); x.strokeStyle = '#ffe6a0'; x.lineWidth = Math.max(3, S * 0.11 * (1 - u * 0.5));
    x.beginPath(); x.ellipse(X, Y, rr, rr * ry, 0, 0, TAU); x.stroke();
    x.strokeStyle = '#fff8e0'; x.lineWidth = Math.max(1, S * 0.03);
    x.beginPath(); x.ellipse(X, Y, rr * 0.7, rr * 0.7 * ry, 0, 0, TAU); x.stroke();
    // 거꾸로 도는 시계 바늘 두 개
    x.lineCap = 'round'; x.strokeStyle = '#ffffff';
    var a1 = -Math.PI / 2 - u * TAU * 0.9, a2 = -Math.PI / 2 - u * TAU * 0.25;
    x.lineWidth = Math.max(2, S * 0.05); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a1) * R * 0.55, Y + Math.sin(a1) * R * 0.55 * ry); x.stroke();
    x.lineWidth = Math.max(2, S * 0.07); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a2) * R * 0.35, Y + Math.sin(a2) * R * 0.35 * ry); x.stroke();
    // 고리 위 눈금 12개
    x.fillStyle = '#fff2c0';
    for (var i = 0; i < 12; i++) { var a = i / 12 * TAU - u * 2; x.beginPath(); x.arc(X + Math.cos(a) * rr * 0.86, Y + Math.sin(a) * rr * 0.86 * ry, Math.max(1, S * 0.025), 0, TAU); x.fill(); }
  };
  // 되감긴 적의 잔상 줄: 원래 자리에서 새 자리로 금빛 모래 줄
  TFP.draw.rwTrail = function (x, o, X, Y, S, u) {
    var X1 = WX(o.x1), Y1 = WY(o.y1) - 0.35 * S, X0 = X, Y0 = Y - 0.35 * S;
    x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    x.globalAlpha = 0.8 * (1 - u); x.strokeStyle = '#ffcf70'; x.lineWidth = Math.max(4, S * 0.22 * (1 - u));
    x.beginPath(); x.moveTo(X0, Y0); x.lineTo(X1, Y1); x.stroke();
    x.strokeStyle = '#fff6d8'; x.lineWidth = Math.max(1, S * 0.05 * (1 - u)); x.stroke();
    x.globalAlpha = 0.7 * (1 - u); var g1 = S * 0.45; x.drawImage(glowSpr('#ffd88a', 32), X1 - g1, Y1 - g1, g1 * 2, g1 * 2);
  };
  var rw0 = FX_EV.rewind;
  FX_EV.rewind = function (g, e) {
    if (rw0) rw0(g, e);
    TFP.add({ k: 'rewind', x: e.x, y: e.y, z: 0, s: (e.r || 1.8) * 1.05, life: 0.6 });
    (e.tr || []).slice(0, 12).forEach(function (p) { TFP.add({ k: 'rwTrail', x: p[0], y: p[1], x1: p[2], y1: p[3], life: 0.45 }); });
    if (typeof fxTwinkles === 'function') fxTwinkles(e.x, e.y, 0.6, 6, ['#ffe066', '#fff2c0', '#ffcf70'], 1.6, 0.06, 0.5);
    if (typeof sfx === 'function') { sfx('magicHit', 0.35); if (e.stop) sfx('freeze', 0.3); }
    return true;
  };
  // 불씨가 처음 붙을 때 작은 불티
  var em0 = FX_EV.ember;
  FX_EV.ember = function (g, e) {
    if (em0) em0(g, e);
    if (!TFP.busy(70) && typeof tfSparks === 'function') tfSparks(e.x, e.y, 0.45, 3, 0, -1, 2.2, 0.05, ['#ffb347', '#ff7a20', '#ffe066']);
    return true;
  };
})();
