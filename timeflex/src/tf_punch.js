// ===== tf_punch.js : v1.10.3 공격 한 방의 크기 (팀장 12/4 "공격하는 효과가 확실히 보이고 무기가 서로 확실히 구분되게, 블룬스는 확 티가 나는데") =====
// 전에는 탄과 맞음 효과가 칸의 1/4 크기에 모두 흰색, 베이지라 판 전체 화면에서는 무엇이 쏘고 맞는지 잘 안 보였음
// 1) 탑마다 고유 색과 고유 맞음 모양(SIG): 돌팔매 '퍽' 만화 충격 별, 투창과 화살 '쫙' 꿰뚫는 섬광, 투석 '쿵' 땅 충격파와 금,
//    대포와 박격포 '콰광' 불덩이와 연기 고리, 오벨리스크 금빛 햇살, 룬돌 파란 번개 충격, 뿔피리 얼음 고리
// 2) 맞은 적은 0.1초 하얗게 번쩍(맞았다는 신호), 탄은 탑 색 빛무리를 둘러 멀리서도 보임, 쏠 때 탑 위에 탑 색 섬광
// 3) 크기는 칸의 0.8~2배. 많이 몰리면(동시 90개) 작은 것부터 건너뜀. 모든 시간은 그림 dt 누적이라 주사율과 무관
var PU = [], TFP = null;   // TFP: 다른 파일(tf_ult.js)이 쓰는 타격 모양 묶음
if (typeof window !== "undefined") window.__pu = function () { return PU; };   // 시험용: 지금 그리는 타격 모양
(function () {
  var TAU = 6.2832;
  // c: 탑 색, h: 맞음 모양, m: 쏠 때 섬광 크기(칸), q: 빠르게 쏘는 탑(작게)
  var SIG = {
    sling: { c: '#ff9a1a', h: 'smack', m: 0.3 },
    spear: { c: '#8fe8ff', h: 'pierce', m: 0.34 },
    totem: { c: '#2ee6c8', h: 'smack', m: 0 },
    chariot: { c: '#7fc8ff', h: 'pierce', m: 0.26, q: 1 },
    obelisk: { c: '#ffd23a', h: 'sun', m: 0.4 },
    scorpio: { c: '#ff8a3a', h: 'pierce', m: 0.36 },
    onager: { c: '#d08a4a', h: 'slam', m: 0 },
    repeater: { c: '#ff4a5a', h: 'pierce', m: 0.22, q: 1 },
    runestone: { c: '#5ad8ff', h: 'zap', m: 0.36 },
    winterhorn: { c: '#bfe8ff', h: 'ice', m: 0 },
    hourglass: { c: '#ffd88a', h: 'ice', m: 0 },
    railgun: { c: '#5ae8ff', h: 'pierce', m: 0.4 },
    brazier: { c: '#ff8a3a', h: 'smack', m: 0 },
    crossbow: { c: '#d0dcff', h: 'pierce', m: 0.34 },
    trebuchet: { c: '#b8804a', h: 'slam', m: 0, big: 1 },
    fort: { c: '#ff7a20', h: 'boom', m: 0.42 },
    galleon: { c: '#ff7a20', h: 'boom', m: 0.42 },
    mortar: { c: '#ff5a20', h: 'boom', m: 0 },
    plasma: { c: '#c86bff', h: 'zap', m: 0.4 },
    tesla: { c: '#7ad0ff', h: 'zap', m: 0.36 },
    gatling: { c: '#ffd84a', h: 'smack', m: 0.2, q: 1 },
    flak: { c: '#ffb84a', h: 'smack', m: 0.24, q: 1 },
    sniper: { c: '#ffffff', h: 'pierce', m: 0.4 },
    jangseung: { c: '#ff6a5a', h: 'smack', m: 0.3 },
    singijeon: { c: '#ff8a3a', h: 'boom', m: 0.3, q: 1 },
    turtle: { c: '#ff7a20', h: 'boom', m: 0.36 },
    warship: { c: '#ff7a20', h: 'boom', m: 0.4 },
    rocket: { c: '#ff6a2a', h: 'boom', m: 0.32 },
    mlrs: { c: '#ff6a2a', h: 'boom', m: 0.32 },
    sam: { c: '#ff8a4a', h: 'boom', m: 0.3 },
    laser: { c: '#ff4a8a', h: 'smack', m: 0.3 }
  };
  function sig(tw) { return (tw && SIG[tw.k]) || null; }
  function busy(n) { return PU.length > (n || 90) || RD.lowFx && PU.length > 40; }
  function add(o) { if (PU.length > 140) PU.shift(); o.t = 0; PU.push(o); return o; }
  function eb(o) { return o === 1 ? 1 : 1 - Math.pow(2, -10 * o); }
  // 탑 이름 → 고유 색 (다른 파일에서도 씀)
  window.tfSigCol = function (k) { return SIG[k] ? SIG[k].c : null; };

  // ---------- 그리기 ----------
  function jag(x, R, r, n, rot) {   // 들쭉날쭉 만화 충격 별
    x.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = rot + i / (n * 2) * TAU, rr = i % 2 ? r * (0.85 + 0.3 * ((i * 7) % 3) / 2) : R * (0.82 + 0.18 * ((i * 5) % 4) / 3); if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    x.closePath();
  }
  var DRAW = {
    // 맞은 적 하얗게 번쩍
    flash: function (x, o, X, Y, S, u) { var r = o.s * S; x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.85 * (1 - u); x.drawImage(glowSpr('#ffffff', 32), X - r, Y - r, r * 2, r * 2); },
    // 퍽(v1.13 다시): 납작한 만화 별 대신 빛 번짐 + 얇은 고리 + 짧은 불티 줄(팀장 12/4 "노란 별이 촌스럽다")
    smack: function (x, o, X, Y, S, u) {
      var R = o.s * S * 0.9, e1 = eb(Math.min(1, u / 0.35));
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = 0.75 * (1 - u) * (1 - u); var g = R * (0.7 + 0.5 * e1); x.drawImage(glowSpr(o.c, 32), X - g, Y - g, g * 2, g * 2);
      x.globalAlpha = 0.9 * (1 - u); var w = R * 0.32 * (1 - u); x.drawImage(glowSpr('#ffffff', 32), X - w, Y - w, w * 2, w * 2);
      x.globalCompositeOperation = 'source-over';
      x.globalAlpha = 0.8 * (1 - u); x.lineWidth = Math.max(1, S * 0.03 * (1 - u)); x.strokeStyle = o.c;
      x.beginPath(); x.arc(X, Y, R * (0.35 + 0.75 * e1), 0, TAU); x.stroke();
      x.globalAlpha = 1 - u; x.lineCap = 'round'; x.strokeStyle = '#fff6e0'; x.lineWidth = Math.max(1, S * 0.025);
      for (var i = 0; i < 5; i++) { var a = o.rot + i * 1.2566, r0 = R * (0.3 + 0.6 * e1), r1 = r0 + R * 0.28 * (1 - u); x.beginPath(); x.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); x.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); x.stroke(); }
    },
    // 쫙: 꿰뚫는 긴 섬광(탑 색 빛 + 흰 심지)
    pierce: function (x, o, X, Y, S, u) {
      var L = o.s * S * (u < 0.18 ? eb(u / 0.18) : 1), W = S * 0.16 * (1 - u * 0.8), c = Math.cos(o.ang), s = Math.sin(o.ang), bx = X - c * L * 0.35, by = Y - s * L * 0.35;
      x.globalAlpha = u > 0.5 ? (1 - u) / 0.5 : 1; x.translate(bx, by); x.rotate(o.ang);
      x.globalCompositeOperation = 'lighter'; x.fillStyle = o.c;
      x.beginPath(); x.moveTo(-L * 0.15, 0); x.lineTo(L * 0.35, -W); x.lineTo(L, 0); x.lineTo(L * 0.35, W); x.closePath(); x.fill();
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#ffffff';
      x.beginPath(); x.moveTo(0, 0); x.lineTo(L * 0.38, -W * 0.38); x.lineTo(L * 0.92, 0); x.lineTo(L * 0.38, W * 0.38); x.closePath(); x.fill();
    },
    // 땅 충격파: 납작한 굵은 고리가 퍼짐
    shock: function (x, o, X, Y, S, u) {
      var R = o.s * S * (0.25 + 0.75 * eb(u)); x.globalAlpha = (1 - u) * (o.a || 1);
      x.lineWidth = Math.max(2, S * (o.w || 0.1) * (1 - u * 0.6)); x.strokeStyle = o.c;
      x.beginPath(); x.ellipse(X, Y, R, R * 0.5, 0, 0, TAU); x.stroke();
      if (o.fill) { x.globalAlpha = 0.35 * (1 - u); x.fillStyle = o.fill; x.fill(); }
    },
    // 땅 갈라짐: 짧은 금 몇 줄 (천천히 사라짐)
    crack: function (x, o, X, Y, S, u) {
      x.globalAlpha = 0.75 * (u > 0.5 ? (1 - u) / 0.5 : 1); x.strokeStyle = 'rgba(40,24,12,0.9)'; x.lineWidth = Math.max(1.5, S * 0.035); x.lineCap = 'round';
      for (var i = 0; i < o.a.length; i++) { var a = o.a[i], L = o.s * S * (0.6 + (i % 3) * 0.2) * Math.min(1, u * 8); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * L * 0.5 + Math.sin(a) * S * 0.05, Y + Math.sin(a) * L * 0.25); x.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L * 0.5); x.stroke(); }
    },
    // 콰광: 불덩이(바깥 주황, 노랑, 흰 심) + 검은 연기 고리
    boom: function (x, o, X, Y, S, u) {
      var R = o.s * S, g1 = u < 0.15 ? eb(u / 0.15) : 1, fade = u < 0.35 ? 1 : Math.max(0, 1 - (u - 0.35) / 0.4);
      if (u > 0.12) { var su = (u - 0.12) / 0.88; x.globalAlpha = 0.5 * (1 - su); x.fillStyle = '#3a3330'; for (var i = 0; i < 7; i++) { var a = o.rot + i / 7 * TAU, d = R * (0.55 + su * 0.75); x.beginPath(); x.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.6 - su * S * 0.25, R * (0.32 + su * 0.15), 0, TAU); x.fill(); } }
      if (fade <= 0) return;
      x.globalAlpha = fade; x.fillStyle = o.c; x.beginPath(); x.arc(X, Y, R * g1, 0, TAU); x.fill();
      x.fillStyle = '#ffc83a'; x.beginPath(); x.arc(X - R * 0.08, Y - R * 0.08, R * g1 * (0.72 - u * 0.4), 0, TAU); x.fill();
      x.fillStyle = '#fff6d0'; x.beginPath(); x.arc(X - R * 0.12, Y - R * 0.12, Math.max(0, R * g1 * (0.45 - u * 0.6)), 0, TAU); x.fill();
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6 * fade; x.drawImage(glowSpr('#ffb050', 32), X - R * 2, Y - R * 2, R * 4, R * 4);
    },
    // 금빛 햇살: 원반 + 돌아가며 뻗는 빛줄기
    sun: function (x, o, X, Y, S, u) {
      var R = o.s * S; x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - u;
      x.drawImage(glowSpr(o.c, 32), X - R * 1.3, Y - R * 1.3, R * 2.6, R * 2.6);
      x.strokeStyle = '#fff2b0'; x.lineCap = 'round'; x.lineWidth = Math.max(2, S * 0.07 * (1 - u));
      for (var i = 0; i < 10; i++) { var a = o.rot + u * 1.2 + i / 10 * TAU, r0 = R * (0.2 + u * 0.5), r1 = R * (0.55 + eb(u) * 0.75) * (i % 2 ? 0.75 : 1); x.beginPath(); x.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); x.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); x.stroke(); }
    },
    // 총알 궤적: 탑 색 굵은 빛줄 (기관총, 저격, 대공)
    line: function (x, o, X, Y, S, u) {
      var X1 = WX(o.x1), Y1 = WY(o.y1) - (o.z1 || 0) * S, t0 = Math.max(0, u * 1.4 - 0.4), t1 = Math.min(1, u * 1.4 + 0.25);
      var ax = X + (X1 - X) * t0, ay = Y + (Y1 - Y) * t0, bx = X + (X1 - X) * t1, by = Y + (Y1 - Y) * t1;
      x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.globalAlpha = 1 - u * 0.6;
      x.strokeStyle = o.c; x.lineWidth = Math.max(2, S * o.w); x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
      x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(1, S * o.w * 0.4); x.stroke();
    },
    // 쏠 때 탑 위 섬광 (4갈래 빛)
    muzzle: function (x, o, X, Y, S, u) {
      var R = o.s * S * (u < 0.3 ? eb(u / 0.3) : 1 - (u - 0.3) * 0.9); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - u;
      x.drawImage(glowSpr(o.c, 32), X - R, Y - R, R * 2, R * 2);
      x.translate(X, Y); x.rotate(o.rot); x.fillStyle = '#ffffff';
      for (var i = 0; i < 4; i++) { x.rotate(TAU / 4); x.beginPath(); x.moveTo(0, -R * 0.12); x.lineTo(R * 0.95, 0); x.lineTo(0, R * 0.12); x.closePath(); x.fill(); }
    }
  };
  function puDraw(x, S, dt) {
    if (!PU.length) return;
    for (var i = 0; i < PU.length; i++) {
      var o = PU[i]; o.t += dt; if (o.t < 0) continue;
      var u = o.t / o.life; if (u >= 1) continue;
      var X = WX(o.x), Y = WY(o.y) - (o.z || 0) * S;
      x.save(); DRAW[o.k](x, o, X, Y, S, u); x.restore();
    }
    var j = 0; for (i = 0; i < PU.length; i++) if (PU[i].t < PU[i].life) PU[j++] = PU[i]; PU.length = j;
  }
  var dp0 = drawParts;
  drawParts = function (x, S, dt, time) { dp0(x, S, dt, time); puDraw(x, S, Math.min(0.1, dt || 0)); };

  // ---------- 모양 묶음 ----------
  function flashEn(en) { if (en && !en.dead && !busy(120)) add({ k: 'flash', x: en.x, y: en.y, z: fxBodyZ(en), s: 0.42 * Math.max(0.8, Math.min(1.6, (en.size || 0.6) / 0.6)), life: 0.11 }); }
  function smack(x, y, z, s, c, dl) { add({ k: 'smack', x: x, y: y, z: z, s: s, c: c, life: 0.2, rot: Math.random() * TAU, t0: -(dl || 0) }).t = -(dl || 0); }
  function pierce(x, y, z, ang, L, c) { add({ k: 'pierce', x: x, y: y, z: z, s: L, c: c, ang: ang, life: 0.2 }); }
  function slam(x, y, r, c, big) {
    add({ k: 'shock', x: x, y: y, z: 0, s: r * 1.25, c: c, life: 0.38, w: 0.12, fill: '#6a4a2a' });
    add({ k: 'shock', x: x, y: y, z: 0, s: r * 0.85, c: '#fff2d8', life: 0.26, w: 0.06 });
    var A = []; for (var i = 0; i < (big ? 7 : 5); i++) A.push(Math.random() * TAU); add({ k: 'crack', x: x, y: y, z: 0, s: r, a: A, life: 1.2 });
    smack(x, y, 0.35, big ? 0.55 : 0.45, c);
    tfChips(x, y, 0.2, big ? 9 : 6, 0, -1, 2.6, 0.07, ['#8a7a66', '#a8987e', '#6e604e'], TAU);
    fxPuffs(x, y, 0.15, big ? 6 : 4, ['#c8b494', '#b8a080', '#d8c8a8'], 1.6, 0.2, 0.5);
    fxShake(big ? 0.07 : 0.045);
  }
  function boom(x, y, r, c, big) {
    add({ k: 'boom', x: x, y: y, z: 0.25, s: Math.max(0.5, r * 0.9) * (big ? 1.25 : 1), c: c, life: 0.55, rot: Math.random() * TAU });
    add({ k: 'shock', x: x, y: y, z: 0, s: r * 1.35 + 0.2, c: '#fff0c0', life: 0.3, w: 0.08 });
    tfSparks(x, y, 0.35, big ? 10 : 7, 0, -1, 3.6, 0.07, ['#ffe066', '#ffb347', '#ffffff', '#ff7a20']);
    tfChips(x, y, 0.3, big ? 6 : 3, 0, -1, 2.4, 0.05, ['#3a3330', '#5a504a', '#2a2420'], TAU);
    fxShake(big ? 0.1 : 0.055);
  }

  TFP = { draw: DRAW, add: add, smack: smack, pierce: pierce, slam: slam, boom: boom, flashEn: flashEn, busy: busy };
  // ---------- 사건 ----------
  var hit0 = FX_EV.hit;
  FX_EV.hit = function (g, e) {
    var r = hit0 ? hit0(g, e) : false, S0 = sig(e.tw), en = e.en;
    if (!S0 || !en) return r;
    flashEn(en);
    var z = fxBodyZ(en), d = tfHitDir(e), a = Math.atan2(d[1] * 0.6, d[0]), q = S0.q && busy(50);
    if (S0.h === 'pierce') { pierce(en.x, en.y, z, a, (S0.q ? 1.1 : 1.6) + (e.tw.lvl >= 4 ? 0.3 : 0), S0.c); if (!q) smack(en.x, en.y, z, S0.q ? 0.2 : 0.26, S0.c); }
    else if (!q) smack(en.x, en.y, z, (S0.q ? 0.26 : 0.4) + (e.tw.lvl || 1) * 0.02, S0.c);
    return r;
  };
  var crit0 = FX_EV.crit;
  FX_EV.crit = function (g, e) {
    var r = crit0 ? crit0(g, e) : false, S0 = sig(e.tw), en = e.en;
    if (en) { flashEn(en); smack(en.x, en.y, fxBodyZ(en) + 0.05, 0.62, S0 ? S0.c : '#ffd23a'); }
    return r;
  };
  // 쏠 때: 탑 위 섬광 (돌팔매, 투창, 쇠뇌, 오벨리스크, 대포 ...)
  function muzzleAt(e, tw) {
    var S0 = sig(tw); if (!S0 || !S0.m || busy(70)) return;
    var mo = mountOf(tw, RD.view.S), aim = tw.aim != null ? tw.aim : -Math.PI / 2, off = S0.h === 'boom' ? 0.35 : 0.15;
    add({ k: 'muzzle', x: tw.x + (mo.xs || 0) + Math.cos(aim) * off, y: tw.y + Math.sin(aim) * off * 0.6, z: (mo.zs || 0.8) + 0.05, s: S0.m, c: S0.c, life: S0.q ? 0.09 : 0.13, rot: aim });
  }
  var shoot0 = FX_EV.shoot;
  FX_EV.shoot = function (g, e) { var r = shoot0 ? shoot0(g, e) : false; if (e.tw) muzzleAt(e, e.tw); return r; };
  var mz0 = FX_EV.muzzle;
  FX_EV.muzzle = function (g, e) { var r = mz0 ? mz0(g, e) : false; if (e.tw) muzzleAt(e, e.tw); return r; };
  // 돌덩이, 포탄 폭발: 사탕 폭죽 대신 땅 충격(돌)과 불덩이(포탄, 불붙은 돌)
  var boom0 = FX_EV.boom;
  FX_EV.boom = function (g, e) {
    var S0 = sig(e.tw), r = e.r || 0.6, bl = e.lvl || 1, big = e.big || bl >= 4;
    var fire = e.fire || e.k === 'shell' || (S0 && S0.h === 'boom');
    if (!fire) { slam(e.x, e.y, r, S0 ? S0.c : '#d08a4a', big); sfx('hitBig', 0.4); sfx('rock', 0.3); }
    else { boom(e.x, e.y, r, S0 ? S0.c : '#ff7a20', big); if (e.fire) burst(e.x, e.y, 4 + bl, '#ff9a5a', 2.2, 0.45, 0.1, { k: 'flame', z: 0.1, vz: 0.8, cols: ['#ff9a5a', '#ffb34a', '#ff6a2a'] }); sfx(e.k === 'shell' ? (big ? 'boomBig' : 'boomS') : 'boomFire', 0.45); }
    for (var q = 0; q < g.enemies.length; q++) { var be = g.enemies[q], bd = r + 0.4; if (!be.dead && Math.abs(be.x - e.x) < bd && Math.abs(be.y - e.y) < bd) { fxJelly(be, be.x - e.x, be.y - e.y, 1); flashEn(be); } }
    if (big) RD.decals.push({ k: 'mark', x: e.x, y: e.y, r: r * 0.62, t: 0, life: 1.6, col: fire ? '#5a4a40' : '#7a6248' });
    return true;
  };
  // 오벨리스크 구슬: 보라 별 폭죽 대신 금빛 햇살
  var orb0 = FX_EV.orbHit;
  FX_EV.orbHit = function (g, e) {
    var S0 = sig(e.tw); if (!S0 && orb0) return orb0(g, e);
    var c = S0 ? S0.c : '#ffd23a', ol = e.lvl || 1;
    add({ k: 'sun', x: e.x, y: e.y + 0.3, z: 0.3, s: 0.55 + ol * 0.05, c: c, life: 0.32, rot: Math.random() * TAU });
    smack(e.x, e.y + 0.3, 0.3, 0.3 + ol * 0.03, c);
    fxTwinkles(e.x, e.y + 0.3, 0.3, 2 + ol, ['#ffe066', '#fff2c0', '#ffb347'], 1.8, 0.06, 0.32);
    sfx('magicHit', 0.25 + ol * 0.03); sfx('pok', 0.16);
    return true;
  };
  // 번개(룬돌, 테슬라, 플라스마): 닿는 곳마다 색 충격 별
  function zapPts(pts, c) { for (var i = 1; i < pts.length && i < 7; i++) smack(pts[i][0], pts[i][1] + 0.3, 0.3, 0.3, c, i * 0.03); }
  var zap0 = FX_EV.zap;
  FX_EV.zap = function (g, e) { var r = zap0 ? zap0(g, e) : false; if (e.pts && !busy(80)) zapPts(e.pts, '#5ad8ff'); return r; };
  var ch0 = FX_EV.chain;
  FX_EV.chain = function (g, e) { var r = ch0 ? ch0(g, e) : false; var S0 = sig(e.tw); if (e.pts && !busy(80)) zapPts(e.pts, S0 ? S0.c : '#7ad0ff'); return r; };
  // 뿔피리 얼음 고리: 크게 퍼지는 흰 파란 충격파
  var pul0 = FX_EV.pulse;
  FX_EV.pulse = function (g, e) {
    var r = pul0 ? pul0(g, e) : false;
    if (!busy(80)) { var hg = e.k === 'hourglass'; add({ k: 'shock', x: e.x, y: e.y, z: 0, s: (e.r || 1.2) * 1.05, c: hg ? '#ffd88a' : '#bfe8ff', life: 0.45, w: 0.14, fill: hg ? '#fff0c8' : '#e8f6ff' }); add({ k: 'shock', x: e.x, y: e.y, z: 0, s: (e.r || 1.2) * 0.7, c: '#ffffff', life: 0.3, w: 0.06 }); }
    return r;
  };
  // 근대 탑 맞음(총알, 미사일): 탑 색 충격과 흰 번쩍
  var imp0 = FX_EV.impact;
  FX_EV.impact = function (g, e) {
    var r = imp0 ? imp0(g, e) : false, S0 = sig(e.tw);
    if (e.en) flashEn(e.en);
    if (S0 && !busy(S0.q ? 50 : 80)) smack(e.x, e.y, (e.z || 0) + (e.en ? fxBodyZ(e.en) : 0.3), S0.q ? 0.24 : 0.36, S0.c);
    return r;
  };
  var tr0 = FX_EV.tracer;
  FX_EV.tracer = function (g, e) {
    var r = tr0 ? tr0(g, e) : false, S0 = sig(e.tw);
    if (S0 && e.x1 != null && !busy(S0.q ? 60 : 90)) add({ k: 'line', x: e.x0, y: e.y0, z: e.z0 || 0.6, x1: e.x1, y1: e.y1, z1: e.z1 || 0.3, c: S0.c, w: e.k === 'sniper' ? 0.09 : 0.05, life: e.k === 'sniper' ? 0.14 : 0.08 });
    return r;
  };
  var bl0 = FX_EV.blast;
  FX_EV.blast = function (g, e) {
    var r = bl0 ? bl0(g, e) : false;
    if (!e.enemy && (e.k === 'he' || e.k === 'frag' || e.k === 'fire' || e.k === 'nuke' || e.k === 'cluster') && e.x != null && !busy(80)) add({ k: 'boom', x: e.x, y: e.y, z: 0.25 + (e.z || 0), s: Math.max(0.38, (e.r || 0.5) * 0.7) * (e.big ? 1.25 : 1), c: (sig(e.tw) || { c: '#ff7a20' }).c, life: 0.5, rot: Math.random() * TAU });
    return r;
  };

  // ---------- 탄 빛무리: 탑 색으로 탄을 둘러 멀리서도 보이게 ----------
  if (typeof TF_PJ !== 'undefined') Object.keys(TF_PJ).forEach(function (k) {
    var f = TF_PJ[k], S0 = SIG[k]; if (!S0 || typeof f !== 'function') return;
    TF_PJ[k] = function (x, p, tw, S) {
      var arc = p.kind === 'arrow' || p.kind === 'stone', X, Y;
      if (arc && p.sx != null) { var q = tfPjArc(p, S); X = q.hx; Y = q.hy; } else { X = WX(p.x); Y = WY(p.y); }
      var R = S * (S0.q ? 0.28 : 0.4);
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.55; x.drawImage(glowSpr(S0.c, 32), X - R, Y - R, R * 2, R * 2); x.restore();
      return f(x, p, tw, S);
    };
  });
})();

// ---------- 화면 톤 정리 (v1.10.4, 팀장 12/4 "깔끔한 그래픽"): 귀염판에서 남은 분홍, 사탕, 하트 효과를 시대 효과(금빛, 흙, 불티)로 ----------
// 기본 탄 꾸밈(SAVE.skin.proj가 'base')일 때만. 하트, 사탕 꾸밈을 고른 사람은 그대로
(function () {
  function base() { return typeof fxSkinP !== 'function' || fxSkinP() === 'base'; }
  var WARM = ['#ffe066', '#fff2c0', '#ffb347', '#ffffff', '#ff9a3a', '#f6e6c4', '#ffd23a'];
  var C0 = FX_CANDY.slice(), R0 = FX_RAIN.slice();
  function tone() { var b = base(); FX_CANDY.length = 0; [].push.apply(FX_CANDY, b ? WARM : C0); FX_RAIN.length = 0; [].push.apply(FX_RAIN, b ? WARM.slice(0, 6) : R0); }
  tone();
  // 꾸밈을 바꾸면 다음 판 시작 때 다시 맞춤
  var prep1 = rdPrepare; rdPrepare = function (g) { tone(); return prep1(g); };
  var cand0 = fxCandies;
  fxCandies = function (x, y, z, n, sp, size, dl) { if (!base()) return cand0(x, y, z, n, sp, size, dl); tfChips(x, y, z, n, 0, -1, sp, size * 0.8, ['#8a7a66', '#a8987e', '#c8b494'], 6.28); };
  var hrt0 = fxHearts;
  fxHearts = function (x, y, z, n, cols, size, life, dl) { if (!base()) return hrt0(x, y, z, n, cols, size, life, dl); fxTwinkles(x, y, z, n, WARM, 1.2, size * 0.8, life, dl); };
  if (typeof FX_DEF !== 'undefined') { FX_DEF.conf = '#ffd23a'; FX_DEF.heart = '#ffd23a'; }
})();
