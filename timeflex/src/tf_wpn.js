// ===== tf_wpn.js : v1.9.9 무기마다 다른 공격 모양 (팀장 12/3 "무기도 서로 비슷한듯 다른듯 ... 표현이 부족해보임") =====
// 제미나이와 정한 공격 표정(2026-12-04): 1장 네 탑부터. 멀리서 봐도 무엇이 쏘는지 알아보게
//  돌팔매: 휙 채는 던지기, 굵은 돌멩이와 흙먼지 꼬리, 맞으면 회색 돌가루 고리 '탁'. 흔들림 없음
//  투창: 가장 긴 탄. 굵은 바람 줄과 잔상 3개, 꿰뚫을 때 일직선 섬광과 금빛 불티, 화면 살짝 흔들림
//  모닥불: 화덕이 들썩이며 부채꼴 불길을 뿜고 불티가 날아감, '화르륵' 소리 (전에는 불길 입자가 화염탑(flame)에만 붙어 모닥불은 거의 안 보였음)
//  토템: 발밑에서 청록, 보라 물결 고리가 천천히 퍼지고 깃털이 날림
// 기존 처리는 그대로 두고 앞에 덧붙임(FX_EV, TF_PJ, TW_OVER를 이어 부름)

(function () {
  var TAU = 6.2832;
  var PJK = 1.5;   // v1.10.3 탄 크기 1.5배(팀장 12/4 "공격하는 모습 자체가 임팩이 없다"). 날아가는 높이(tfPjArc)는 그대로
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function live() { return RD.live !== false; }

  // ---------- 돌팔매 탄: 굵은 돌멩이 + 흙먼지 꼬리 ----------
  TF_PJ.sling = function (x, p, tw, S0) { var S = S0 * PJK;
    if (p.kind !== 'arrow') return false;
    if (p.zs == null) { p.zs = p.h0 || 0.6; p.xs = 0; }
    var q = tfPjArc(p, S0), big = p.big || p.crit, r = S * (big ? 0.11 : 0.085), z = arcAt(p, p.u || 0);
    shadowAt(x, q.X, q.Y, S * 0.09, S * 0.035, 0.32);
    streakAt(x, q.hx, q.hy, q.ang, S * (big ? 0.7 : 0.55), r * 1.5, p.crit ? '#ffe066' : '#d8bf94', 0.7);
    if (live() && !RD.lowFx && Math.random() < 0.45) addP({ k: 'puff', x: p.x, y: p.y, z: z, vz: 0.05, life: 0.32, size: 0.05 + (big ? 0.02 : 0), col: '#d9c7a4', a: 0.5 });
    x.save(); x.translate(q.hx, q.hy); x.rotate((p.t || 0) * 16);
    x.fillStyle = big ? '#7d756a' : '#8e877c'; x.strokeStyle = '#2a1e14'; x.lineWidth = Math.max(1.2, S * 0.022);
    x.beginPath(); x.moveTo(-r, -r * 0.3); x.lineTo(-r * 0.3, -r); x.lineTo(r * 0.8, -r * 0.6); x.lineTo(r, r * 0.4); x.lineTo(0, r); x.lineTo(-r * 0.8, r * 0.6); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = 'rgba(0,0,0,0.22)'; x.beginPath(); x.moveTo(r, r * 0.4); x.lineTo(0, r); x.lineTo(-r * 0.8, r * 0.6); x.lineTo(r * 0.1, r * 0.1); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.arc(-r * 0.3, -r * 0.35, r * 0.3, 0, TAU); x.fill();
    x.restore();
    return true;
  };

  // ---------- 투창 탄: 긴 창 + 바람 줄 + 잔상 ----------
  function spearAt(x, X, Y, ang, len, S, tip, al) {
    x.save(); x.globalAlpha = al; x.translate(X, Y); x.rotate(ang); x.lineCap = 'round';
    x.strokeStyle = '#2a1e14'; x.lineWidth = Math.max(2.5, S * 0.06); x.beginPath(); x.moveTo(-len * 0.5, 0); x.lineTo(len * 0.36, 0); x.stroke();
    x.strokeStyle = '#d2a468'; x.lineWidth = Math.max(1.2, S * 0.034); x.stroke();
    x.strokeStyle = 'rgba(255,240,210,0.7)'; x.lineWidth = Math.max(0.8, S * 0.012); x.beginPath(); x.moveTo(-len * 0.45, -S * 0.008); x.lineTo(len * 0.3, -S * 0.008); x.stroke();
    // 흑요석 창날
    x.fillStyle = tip; x.strokeStyle = '#1a1210'; x.lineWidth = Math.max(1, S * 0.018);
    x.beginPath(); x.moveTo(len * 0.3, -S * 0.07); x.lineTo(len * 0.6, 0); x.lineTo(len * 0.3, S * 0.07); x.lineTo(len * 0.36, 0); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.moveTo(len * 0.36, -S * 0.04); x.lineTo(len * 0.55, -S * 0.005); x.lineTo(len * 0.38, -S * 0.01); x.closePath(); x.fill();
    // 묶은 끈과 깃털
    x.fillStyle = '#c8483a'; x.fillRect(len * 0.24, -S * 0.035, S * 0.05, S * 0.07);
    x.beginPath(); x.moveTo(-len * 0.5, 0); x.lineTo(-len * 0.4, -S * 0.08); x.lineTo(-len * 0.33, 0); x.lineTo(-len * 0.4, S * 0.08); x.closePath(); x.fill();
    x.restore();
  }
  TF_PJ.spear = function (x, p, tw, S0) { var S = S0 * PJK;
    if (p.kind !== 'bolt') return false;
    var X = WX(p.x), Y = WY(p.y), ang = Math.atan2(p.vy || 0, p.vx || 1), heavy = p.lvl >= 4 && p.br === 0, len = S * (heavy ? 1.25 : 0.95);
    var tip = p.st && p.st.shred ? '#5fb8e8' : '#3a3440', c = Math.cos(ang), s = Math.sin(ang);
    shadowAt(x, X, WY(p.y + 0.35), S * 0.16, S * 0.035, 0.28);
    // 굵은 바람 줄 두 가닥
    streakAt(x, X - c * len * 0.3, Y - s * len * 0.3, ang, S * (1.3 + (heavy ? 0.4 : 0)), S * 0.2, '#fff4dc', 0.55);
    streakAt(x, X - c * len * 0.25 - s * S * 0.08, Y - s * len * 0.25 + c * S * 0.08, ang, S * 0.8, S * 0.06, '#ffffff', 0.5);
    // 잔상 3개
    if (!RD.lowFx) for (var i = 3; i >= 1; i--) spearAt(x, X - c * S * 0.26 * i, Y - s * S * 0.26 * i, ang, len, S, tip, 0.34 - i * 0.09);
    spearAt(x, X, Y, ang, len, S, tip, 1);
    if (heavy) { x.globalCompositeOperation = 'lighter'; var hr = S * 0.16; x.drawImage(glowSpr('#fff0c0', 16), X + c * len * 0.55 - hr, Y + s * len * 0.55 - hr, hr * 2, hr * 2); x.globalCompositeOperation = 'source-over'; }
    return true;
  };

  // ---------- 맞을 때: 돌팔매는 돌가루 고리, 투창은 꿰뚫는 섬광 ----------
  var hit0 = FX_EV.hit;
  FX_EV.hit = function (g, e) {
    var tw = e.tw, en = e.en;
    if (tw && en && e.k === 'arrow' && tw.k === 'sling') {
      var hz = fxBodyZ(en);
      fxSRing(en.x, en.y, hz, 0.3 + (tw.lvl || 1) * 0.02, '#e8ddc8', 0.16, 0);
      if (!fxBusy()) fxPuffs(en.x, en.y, hz - 0.05, 2, ['#cfc6b8', '#b8ad9c', '#e6dccb'], 0.9, 0.08, 0.3);
    } else if (tw && en && e.k === 'bolt' && tw.k === 'spear') {
      var bz = fxBodyZ(en), d = tfHitDir(e), a = Math.atan2(d[1], d[0]);
      addP({ k: 'ray', x: en.x, y: en.y, z: bz, ang: a, len: 1.1, w: 0.12, off: -0.25, life: 0.16 });
      addP({ k: 'ray', x: en.x, y: en.y, z: bz, ang: a + Math.PI, len: 0.45, w: 0.08, off: 0.05, life: 0.12 });
      tfSparks(en.x, en.y, bz, 4, d[0], d[1], 3.4, 0.07, ['#ffd23a', '#ffffff', '#ffb347']);
      fxShake(0.022);
    }
    return hit0 ? hit0(g, e) : false;
  };

  // ---------- 쏠 때: 돌팔매 휙 고리, 투창 발밑 흙먼지 ----------
  var shoot0 = FX_EV.shoot;
  FX_EV.shoot = function (g, e) {
    var tw = e.tw;
    if (tw && tw.k === 'sling') {
      var mo = mountOf(tw, RD.view.S);
      fxSRing(e.x + (mo.xs || 0), e.y, (mo.zs || 0.9) + 0.12, 0.24, '#f6e6c4', 0.13, 0);
    } else if (tw && tw.k === 'spear') {
      if (!fxBusy()) fxPuffs(e.x, e.y + 0.25, 0.05, 3, ['#d9c7a4', '#c9b48c'], 1.1, 0.09, 0.35);
    }
    return shoot0 ? shoot0(g, e) : false;
  };

  // 부채꼴 열기: 불길이 닿는 범위를 주황 빛 부채로 (밝게 더하기)
  function fireFan(x, t, X, Y, S) {
    var half = (t.st.cone || 60) * Math.PI / 360, R = (t.st.range || 1.6) * S * 1.05, a = t.aim || 0, cy = Y - S * 0.25, k = Math.min(1, t.fireT / 0.2);
    var gr = x.createRadialGradient(X, cy, S * 0.1, X, cy, R);
    gr.addColorStop(0, 'rgba(255,230,150,0.75)'); gr.addColorStop(0.45, 'rgba(255,150,60,0.45)'); gr.addColorStop(1, 'rgba(255,90,30,0)');
    x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.55 * k * (0.85 + 0.15 * Math.sin(RD.time * 30));
    x.translate(X, cy); x.scale(1, 0.75); x.translate(-X, -cy);
    x.fillStyle = gr; x.beginPath(); x.moveTo(X, cy); x.arc(X, cy, R, a - half, a + half); x.closePath(); x.fill();
    x.restore();
  }

  // ===== v1.10.1 2장 이후 시대 탑 탄 모양 (사탕 화살, 바람개비 공, 별 구슬, 만화 폭탄 대신 시대 무기) =====
  // 나무 화살: 깃 달린 화살대와 쇠촉, 가는 바람 줄
  function arrowAt(x, X, Y, ang, len, S, shaft, tip, fl) {
    x.save(); x.translate(X, Y); x.rotate(ang); x.lineCap = 'round';
    x.strokeStyle = '#2a1e14'; x.lineWidth = Math.max(1.6, S * 0.036); x.beginPath(); x.moveTo(-len * 0.5, 0); x.lineTo(len * 0.4, 0); x.stroke();
    x.strokeStyle = shaft; x.lineWidth = Math.max(0.8, S * 0.018); x.stroke();
    x.fillStyle = tip; x.strokeStyle = '#1a1210'; x.lineWidth = Math.max(0.8, S * 0.012);
    x.beginPath(); x.moveTo(len * 0.36, -S * 0.04); x.lineTo(len * 0.56, 0); x.lineTo(len * 0.36, S * 0.04); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = fl; x.beginPath(); x.moveTo(-len * 0.5, 0); x.lineTo(-len * 0.36, -S * 0.055); x.lineTo(-len * 0.28, 0); x.lineTo(-len * 0.36, S * 0.055); x.closePath(); x.fill();
    x.restore();
  }
  function eraArrow(shaft, tip, fl, L) {
    return function (x, p, tw, S0) { var S = S0 * PJK;
      if (p.kind !== 'arrow') return false;
      if (p.zs == null) { p.zs = p.h0 || 0.8; p.xs = 0; }
      var q = tfPjArc(p, S0), len = S * L * (p.crit ? 1.15 : 1);
      shadowAt(x, q.X, q.Y, S * 0.07, S * 0.025, 0.25);
      streakAt(x, q.hx - Math.cos(q.ang) * len * 0.3, q.hy - Math.sin(q.ang) * len * 0.3, q.ang, S * 0.55, S * 0.06, p.crit ? '#ffe066' : '#fff4dc', 0.5);
      arrowAt(x, q.hx, q.hy, q.ang, len, S, shaft, tip, p.crit ? '#ffd23a' : fl);
      return true;
    };
  }
  TF_PJ.chariot = eraArrow('#c99a5e', '#b0753a', '#e8e0c8', 0.62);   // 청동 촉, 흰 깃
  TF_PJ.repeater = eraArrow('#a8784a', '#8a8a92', '#c8483a', 0.5);   // 짧은 연노 화살, 붉은 깃

  // 쇠뇌 화살: 투창보다 짧고 굵은 쇠 화살, 잔상 하나
  function boltPj(tip, wood, L) {
    return function (x, p, tw, S0) { var S = S0 * PJK;
      if (p.kind !== 'bolt') return false;
      var X = WX(p.x), Y = WY(p.y), ang = Math.atan2(p.vy || 0, p.vx || 1), heavy = p.lvl >= 4 && p.br === 0, len = S * L * (heavy ? 1.25 : 1), c = Math.cos(ang), s = Math.sin(ang);
      shadowAt(x, X, WY(p.y + 0.35), S * 0.12, S * 0.03, 0.25);
      streakAt(x, X - c * len * 0.3, Y - s * len * 0.3, ang, S * 1.0, S * 0.13, '#fff4dc', 0.5);
      if (!RD.lowFx) spearAt(x, X - c * S * 0.25, Y - s * S * 0.25, ang, len, S, tip, 0.22);
      spearAt(x, X, Y, ang, len, S, tip, 1);
      return true;
    };
  }
  // v1.19 자석 레일포: 길게 끌리는 하늘빛 빛줄과 흰 심지 탄. 갈래 A(가우스)는 더 굵고 길게
  TF_PJ.railgun = function (x, p, tw, S0) { var S = S0 * PJK;
    if (p.kind !== 'bolt') return false;
    var X = WX(p.x), Y = WY(p.y), ang = Math.atan2(p.vy || 0, p.vx || 1), A = p.lvl >= 4 && p.br === 0, c = Math.cos(ang), s = Math.sin(ang), L = S * (A ? 2.6 : 1.8), w = S * (A ? 0.2 : 0.13);
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    x.globalAlpha = 0.35; x.strokeStyle = '#2ab8ff'; x.lineWidth = w * 2.2; x.beginPath(); x.moveTo(X - c * L, Y - s * L); x.lineTo(X, Y); x.stroke();
    x.globalAlpha = 0.8; x.strokeStyle = '#7af0ff'; x.lineWidth = w; x.beginPath(); x.moveTo(X - c * L * 0.75, Y - s * L * 0.75); x.lineTo(X, Y); x.stroke();
    x.globalAlpha = 1; x.strokeStyle = '#ffffff'; x.lineWidth = w * 0.4; x.beginPath(); x.moveTo(X - c * L * 0.4, Y - s * L * 0.4); x.lineTo(X + c * S * 0.12, Y + s * S * 0.12); x.stroke();
    var g = S * (A ? 0.5 : 0.36); x.globalAlpha = 0.9; x.drawImage(glowSpr('#5ae8ff', 32), X - g, Y - g, g * 2, g * 2);
    if (!RD.lowFx) for (var i = 1; i <= 3; i++) { var u = ((p.t || 0) * 9 + i * 0.33) % 1, rx = X - c * L * u, ry = Y - s * L * u, rr = w * (1.4 - u); x.globalAlpha = 0.6 * (1 - u); x.strokeStyle = '#bff8ff'; x.lineWidth = Math.max(1, S * 0.025); x.beginPath(); x.ellipse(rx, ry, rr * 0.5, rr * 1.4, ang, 0, Math.PI * 2); x.stroke(); }
    x.restore();
    return true;
  };
  TF_PJ.scorpio = boltPj('#8a6a3a', '#c99a5e', 0.78);
  TF_PJ.crossbow = boltPj('#5a5f6a', '#8a6a4a', 0.7);

  // 돌덩이: 구르는 바위와 흙먼지 꼬리 (투석기, 트레뷰셋). 박격포는 검은 쇠공과 연기
  function rockPj(R0, col, dark, smokeC) {
    return function (x, p, tw, S0) { var S = S0 * PJK;
      if (p.kind !== 'stone') return false;
      var q = tfPjArc(p, S0), big = p.st && p.st.stun, fire = p.st && p.st.zoneDps, r = S * R0 * (big ? 1.3 : 1) * (LV_K[p.lvl || 1] || 1), z = arcAt(p, p.u || 0);
      shadowAt(x, q.X, q.Y, r * 1.1, r * 0.45, 0.3);
      streakAt(x, q.hx, q.hy, q.ang, S * 0.6, r * 1.6, fire ? '#ff9a5a' : smokeC, 0.55);
      if (live() && !RD.lowFx && Math.random() < 0.5) addP({ k: 'puff', x: p.x, y: p.y, z: z, vz: 0.05, life: 0.4, size: r / S * 0.9, col: fire ? '#9a8f86' : smokeC, a: 0.5 });
      if (fire && live() && Math.random() < 0.7) addP({ k: 'flame', x: p.x, y: p.y, z: z, vz: 0.2, life: 0.35, size: r / S * 1.4, col: fxPick(FIRE_C) });
      x.save(); x.translate(q.hx, q.hy); x.rotate((p.t || 0) * 7);
      x.fillStyle = col; x.strokeStyle = '#1e1610'; x.lineWidth = Math.max(1.2, S * 0.022);
      x.beginPath(); for (var i = 0; i < 7; i++) { var a = i / 7 * TAU, rr = r * (0.82 + 0.18 * Math.sin(i * 2.7)); if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); x.stroke();
      x.fillStyle = dark; x.beginPath(); x.arc(r * 0.2, r * 0.25, r * 0.55, 0, Math.PI); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(-r * 0.3, -r * 0.3, r * 0.28, 0, TAU); x.fill();
      if (fire) { x.globalCompositeOperation = 'lighter'; x.drawImage(glowSpr('#ff9a4a', 32), -r * 2, -r * 2, r * 4, r * 4); }
      x.restore();
      return true;
    };
  }
  TF_PJ.onager = rockPj(0.12, '#9a9084', 'rgba(0,0,0,0.25)', '#d9c7a4');
  TF_PJ.trebuchet = rockPj(0.16, '#8c8478', 'rgba(0,0,0,0.28)', '#cfc6b8');
  TF_PJ.mortar = rockPj(0.1, '#3a3a40', 'rgba(0,0,0,0.35)', '#bdb6ae');

  // 오벨리스크: 보라 별 구슬 대신 금빛 태양 원반과 빛살
  TF_PJ.obelisk = function (x, p, tw, S0) { var S = S0 * PJK;
    if (p.kind !== 'orb') return false;
    var X = WX(p.x), Y = WY(p.y), r = S * (0.1 + (p.lvl || 1) * 0.008), a0 = p.lx != null ? Math.atan2(Y - p.ly, X - p.lx) : 0;
    if (p.lx != null) streakAt(x, X, Y, a0, S * 0.7, r * 1.6, '#ffd86a', 0.75);
    p.lx = X; p.ly = Y;
    x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(glowSpr('#ffcf4a', 32), X - r * 2.6, Y - r * 2.6, r * 5.2, r * 5.2); x.restore();
    x.save(); x.translate(X, Y); x.rotate(RD.time * 3);
    x.strokeStyle = 'rgba(255,240,170,0.9)'; x.lineWidth = Math.max(1, S * 0.02);
    for (var i = 0; i < 8; i++) { var a = i / 8 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); x.lineTo(Math.cos(a) * r * 1.7, Math.sin(a) * r * 1.7); x.stroke(); }
    x.fillStyle = '#ffd23a'; x.strokeStyle = '#8a5a10'; x.lineWidth = Math.max(1, S * 0.02); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = '#fff6c8'; x.beginPath(); x.arc(-r * 0.25, -r * 0.25, r * 0.4, 0, TAU); x.fill();
    x.restore();
    if (live() && Math.random() < 0.5) addP({ k: 'spark', x: p.x, y: p.y, z: 0, life: 0.3, size: 0.04, col: fxPick(['#ffe066', '#fff2c0', '#ffb347']), screen: 1 });
    return true;
  };

  // 요새 대포: 만화 폭탄 대신 검은 쇠 포탄과 화약 연기
  TF_PJ.fort = function (x, p, tw, S0) { var S = S0 * PJK;
    if (p.kind !== 'shell') return false;
    var X = WX(p.x), Y = WY(p.y), huge = p.lvl >= 4 && p.br === 0, r = S * (huge ? 0.13 : 0.1), a = p.lx != null ? Math.atan2(Y - p.ly, X - p.lx) : 0;
    if (p.lx != null) streakAt(x, X, Y, a, S * 0.55, r * 1.4, '#e8e2da', 0.6);
    p.lx = X; p.ly = Y;
    if (live() && !RD.lowFx && Math.random() < 0.55) addP({ k: 'puff', x: p.x, y: p.y, z: 0, vz: 0.05, life: 0.45, size: 0.07, col: '#d8d2ca', a: 0.55, screen: 1 });
    x.fillStyle = '#2c2c32'; x.strokeStyle = '#0e0e12'; x.lineWidth = Math.max(1.2, S * 0.022); x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.arc(X - r * 0.35, Y - r * 0.35, r * 0.3, 0, TAU); x.fill();
    return true;
  };

  // ---------- 탑마다 매 그림: 모닥불 불길, 토템 물결 ----------
  var over0 = typeof TW_OVER === 'function' ? TW_OVER : null;
  var FIRE_C = ['#ff8a3a', '#ffb347', '#ffd86a', '#ff6a2a'];
  TW_OVER = function (x, g, t, X, Y, S, time) {
    if (t.k === 'bonfire' || t.k === 'totem' || t.k === 'firecart') {
      var dtv = t.wT == null ? 0 : Math.min(0.1, Math.max(0, time - t.wT)); t.wT = time;
      if (live() && dtv > 0) {
        if (t.k !== 'totem' && t.fireT > 0 && t.st) fireFan(x, t, X, Y, S);
        if (t.k !== 'totem' && t.fireT > 0 && t.st) {
          // 부채꼴 불길: 1초에 약 45조각(시간 누적이라 화면 주사율과 무관)
          var half = (t.st.cone || 60) * Math.PI / 360, rg = t.st.range || 1.6, kk = t.lvl >= 4 ? 1.25 : 1;
          t.wAcc = (t.wAcc || 0) + dtv * (RD.lowFx ? 18 : 45);
          while (t.wAcc >= 1) {
            t.wAcc -= 1;
            var a = t.aim + (Math.random() - 0.5) * half * 1.7, sp = rnd(2.8, 4.4);
            addP({ k: 'flame', x: t.x + Math.cos(a) * 0.2, y: t.y + 0.15 + Math.sin(a) * 0.12, z: 0.3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.75, vz: rnd(0.1, 0.5), life: rg / sp * rnd(0.8, 1.05), size: (0.19 + t.lvl * 0.015) * kk * rnd(0.8, 1.25), col: fxPick(FIRE_C), ph: Math.random() * 6, soft: 1 });
            if (Math.random() < 0.18) addP({ k: 'spark', x: t.x, y: t.y + 0.15, z: 0.35, vx: Math.cos(a) * sp * 1.1, vy: Math.sin(a) * sp * 0.8, vz: rnd(0.6, 1.4), grav: 2, life: rnd(0.4, 0.7), size: 0.045, col: fxPick(['#ffe066', '#ffb347', '#fff2c0']) });
          }
          t.wSnd = (t.wSnd || 0) - dtv;
          if (t.wSnd <= 0) { t.wSnd = 0.9; sfx('flame', 0.13); }
          if (Math.random() < dtv * 3) smoke(t.x + rnd(-0.15, 0.15), t.y + 0.1, 1, '#9a8f86', 0.18, 1.2, 0.7, 0.4);
        } else if (t.k === 'totem') {
          // 물결 고리: 1.6초마다 한 번, 청록과 보라를 번갈아
          t.wAcc = (t.wAcc || rnd(0, 1.6)) - dtv;
          if (t.wAcc <= 0) {
            t.wAcc = 1.6; t.wN = (t.wN || 0) + 1;
            var rr = Math.min(2.4, (t.st && t.st.range) || 1.8), col = t.br === 1 ? (t.wN % 2 ? '#b48cff' : '#7fe0d0') : (t.wN % 2 ? '#5fd6c8' : '#ffd86a');
            ringFx(t.x, t.y + 0.15, rr, col, 1.0, 0.1); ringFx(t.x, t.y + 0.15, rr * 0.7, '#ffffff', 0.8, 0.05, 0.15);
            if (!fxBusy()) for (var f = 0; f < 2; f++) { var fa = Math.random() * TAU; addP({ k: 'debris', x: t.x + Math.cos(fa) * 0.2, y: t.y, z: 0.9, vx: Math.cos(fa) * 0.5, vy: Math.sin(fa) * 0.3, vz: 0.4, grav: 0.6, dr: 1, life: 1.1, size: 0.06, col: fxPick(['#d9463c', '#f3b630', '#ffffff']), rot: Math.random() * 6, vr: rnd(-4, 4), fl: 3, ph: Math.random() * 6 }); }
          }
        }
      }
    }
    if (over0) return over0(x, g, t, X, Y, S, time);
  };
})();
