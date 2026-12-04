// ===== tf_ult2.js : v1.24 필살기를 어마어마하게 (팀장 12/4 "화면색만 살짝 바뀌는 것 말고는 없어서 이게 뭐야", 제미나이와 합의) =====
// 1) 0.3초 멈춤 + 0.7초 컷인: 시대 대표 탑 큰 그림이 사선 띠와 속도선 위로 휙 들어오고 필살기 이름이 박힘(원래 이름 띠는 뺌)
// 2) 시대마다 네 갈래 중 하나로 화면을 채움
//    A 하늘에서 쏟아짐(rain): 표적 말고도 길 위로 수십 발, 떨어지기 전 붉은 경고 원, 그을음 자국
//    B 쓸고 지나감(push): 매머드 떼, 눈사태 바위가 화면을 가로질러 달림, 내내 땅울림
//    C 한 점에 내리꽂음(smite): 표적마다 조준경, 내리친 뒤 표적끼리 번개 사슬, 충격파
//    D 환경(burn, freeze, sand): 하늘의 태양, 길 따라 불길 / 화면 가장자리 얼음 결정과 깨지는 조각 / 화면을 감는 모래 소용돌이
// 3) 큰 피해 숫자: 표적마다 실제 들어간 몫(최대 체력 비율)을 크게 튀어 오르게
// 4) 소리 겹침: 컷인 쉭, 뿔나팔, 충돌마다 큰 소리(음악은 tf_sfx2.js가 잠깐 낮춤)
// 시간 기술(Q, W, E)은 가볍게: 0.1초 멈춤과 짧은 번쩍임만
// 효과 시간은 그림 시간(drawParts dt)을 따라가서 멈춤 동안 같이 멈춤. 컷인만 실제 시간
var TF_ULT_REP = { 1: 'spear', 2: 'obelisk', 3: 'scorpio', 4: 'firecart', 5: 'winterhorn', 6: 'trebuchet', 7: 'galleon', 8: 'singijeon', 9: 'gatling', 10: 'warship', 11: 'mortar', 12: 'sam', 13: 'mlrs', 14: 'railgun', 15: 'orbital' };
var TF_ULT_FR = { push: 0.25, burn: 0.55, smite: 0.7, rain: 0.42, freeze: 0.15, sand: 0.2 };
var UL2 = [], UL2CI = null;
(function () {
  if (typeof FX_EV === 'undefined' || !FX_EV.ult || typeof drawParts !== 'function') return;
  var TAU = 6.2832, PORT = {};
  // 컷인 쉭(올라가는 바람 + 끝에 쾅), 얼음 깨짐(높은 쨍그랑 여러 겹)
  if (typeof SFX_DEF !== 'undefined' && typeof tfsWhoosh === 'function') {
    SFX_DEF.ultCut = [0.95, function (c, d) { tfsWhoosh(c, d, 0, 0.42, 0.85, 260, 3400); tfsWhoosh(c, d, 0.06, 0.4, 0.55, 180, 2200); nz(c, d, 0.3, 0.06, 0.6, 'bandpass', 2600, 900, 1, 0.002); tfsThud(c, d, 0.31, 62, 0.5, 0.95, 0.45); }, 1.0];
    SFX_DEF.ultShatter = [0.8, function (c, d) { nz(c, d, 0, 0.04, 0.8, 'highpass', 3800, 3800, 0.8, 0.0006); for (var i = 0; i < 6; i++) tone(c, d, 'sine', 2100 + i * 640, 1900 + i * 560, i * 0.035, 0.3, 0.09, 0.001, 0.24); nz(c, d, 0.02, 0.35, 0.3, 'highpass', 5200, 3000, 0.7, 0.002); }, 1.0];
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function add(o) { o.t = -(o.dl || 0); UL2.push(o); return o; }
  function eb(u) { u = Math.min(1, Math.max(0, u)); return 1 - Math.pow(1 - u, 3); }
  function ebk(u) { u = Math.min(1, Math.max(0, u)); var c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }
  function portrait(ch) {   // 컷인용 시대 대표 탑(6단계) 큰 그림. 처음 한 번만 만들고 기억
    var k = TF_ULT_REP[ch]; if (!k || !TOWERS[k]) { var L = typeof TF_ERA_TOWERS !== 'undefined' && TF_ERA_TOWERS[ch]; k = L && L[0]; }
    if (!k || !TOWERS[k]) return null;
    if (PORT[ch] !== undefined) return PORT[ch];
    try { PORT[ch] = towerIcon(k, 6, 1, 320); } catch (e) { PORT[ch] = null; }
    return PORT[ch];
  }
  // 게이지가 거의 차면 미리 그려 둠(누르는 순간 끊기지 않게)
  setInterval(function () { try { var g = typeof G !== 'undefined' ? G : null; if (g && g.M && (g.ultC || 0) >= TF_ULT_NEED * 0.7) portrait(g.M.ch || 1); } catch (e) { } }, 700);
  function pathPts(g, n) {   // 길 위 아무 점 n개(타일 좌표)
    var out = [], P = g.paths || []; if (!P.length) return out;
    for (var i = 0; i < n; i++) { var p = P[i % P.length]; if (!p || !p.n) continue; var j = Math.floor(Math.random() * p.n); out.push([p.xs[j] + rnd(-0.6, 0.6), p.ys[j] + rnd(-0.5, 0.5)]); }
    return out;
  }
  function big(n) { return n >= 10000 ? Math.round(n / 1000) + 'K' : String(n); }

  var DRAW = {
    // 경고 원: 떨어질 자리에 붉게 조여드는 고리
    warn: function (x, o, S, u) {
      var X = WX(o.x), Y = WY(o.y), r = S * (o.r || 0.5) * (1.6 - 0.6 * u), a = 0.35 + 0.65 * u;
      x.globalAlpha = a; x.strokeStyle = o.c || '#ff3a2a'; x.lineWidth = Math.max(2, S * 0.07);
      x.beginPath(); x.ellipse(X, Y, r, r * 0.55, 0, 0, TAU); x.stroke();
      x.globalAlpha = a * 0.25; x.fillStyle = o.c || '#ff3a2a'; x.fill();
    },
    // 조준경: 도는 고리와 네 눈금
    reticle: function (x, o, S, u) {
      var X = WX(o.x), Y = WY(o.y) - S * 0.3, r = S * (0.95 - 0.4 * eb(u)), a = Math.min(1, u * 3);
      x.globalAlpha = a; x.strokeStyle = o.c; x.lineWidth = Math.max(2, S * 0.06); x.save(); x.translate(X, Y); x.rotate(u * 3);
      x.beginPath(); x.arc(0, 0, r, 0.2, 1.37); x.stroke(); x.beginPath(); x.arc(0, 0, r, 1.77, 2.94); x.stroke(); x.beginPath(); x.arc(0, 0, r, 3.34, 4.51); x.stroke(); x.beginPath(); x.arc(0, 0, r, 4.91, 6.08); x.stroke();
      x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(1.5, S * 0.035);
      for (var i = 0; i < 4; i++) { var an = i * TAU / 4; x.beginPath(); x.moveTo(Math.cos(an) * r * 0.55, Math.sin(an) * r * 0.55); x.lineTo(Math.cos(an) * r * 1.2, Math.sin(an) * r * 1.2); x.stroke(); }
      x.restore();
    },
    // 하늘에서 떨어지는 것(꾸밈 탄): 긴 꼬리 + 머리
    fall: function (x, o, S, u) {
      var X = WX(o.x), Y = WY(o.y), z = (1 - u * u) * 8, hx = X - (1 - u) * S * 1.6, hy = Y - z * S, ang = Math.atan2(Y - hy + S * 0.5, X - hx + 0.01);
      x.globalCompositeOperation = 'lighter';
      if (typeof streakAt === 'function') streakAt(x, hx, hy, ang, S * 1.8, S * 0.2, o.c, 0.8);
      x.drawImage(glowSpr(o.c, 32), hx - S * 0.35, hy - S * 0.35, S * 0.7, S * 0.7);
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = o.it === 'rock' ? '#8c8478' : o.it === 'arrow' ? '#3a2a1a' : '#26262c'; x.beginPath(); x.arc(hx, hy, S * (o.it === 'rock' ? 0.17 : o.it === 'arrow' ? 0.07 : 0.12), 0, TAU); x.fill();
    },
    // 그을음 자국(바닥)
    scorch: function (x, o, S, u) {
      var X = WX(o.x), Y = WY(o.y), r = S * o.r, a = u < 0.7 ? 1 : (1 - u) / 0.3;
      x.globalAlpha = 0.55 * a; x.drawImage(glowSpr('#1a0c08', 32), X - r, Y - r * 0.55, r * 2, r * 1.1);
      if (u < 0.35) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = (1 - u / 0.35) * 0.8; x.drawImage(glowSpr('#ff6a1a', 32), X - r * 0.7, Y - r * 0.4, r * 1.4, r * 0.8); }
    },
    // 큰 피해 숫자: 튀어 오르며 커졌다 자리 잡음
    num: function (x, o, S, u) {
      var X = WX(o.x), Y = WY(o.y) - S * (1.0 + eb(u) * 0.7), sc = u < 0.15 ? ebk(u / 0.15) : 1, a = u > 0.75 ? (1 - u) / 0.25 : 1, fs = Math.round(S * (o.boss ? 0.95 : 0.7) * sc);
      if (fs < 4) return;
      x.globalAlpha = a; x.font = fs + "px 'CUTE','PRT',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineJoin = 'round'; x.lineWidth = Math.max(3, fs * 0.2); x.strokeStyle = '#1a0c14'; x.strokeText(o.s, X, Y);
      x.fillStyle = o.c; x.fillText(o.s, X, Y);
      x.globalAlpha = a * 0.55; x.fillStyle = '#ffffff'; x.save(); x.beginPath(); x.rect(X - fs * 3, Y - fs, fs * 6, fs * 0.55); x.clip(); x.fillText(o.s, X, Y); x.restore();
    },
    // 번개 사슬: 두 표적 사이
    chain: function (x, o, S, u) {
      var a = 1 - u, X0 = WX(o.x0), Y0 = WY(o.y0) - S * 0.4, X1 = WX(o.x1), Y1 = WY(o.y1) - S * 0.4;
      if (!o.pts || Math.random() < 0.4) { o.pts = []; for (var i = 0; i <= 6; i++) { var f = i / 6; o.pts.push([X0 + (X1 - X0) * f + (i && i < 6 ? rnd(-1, 1) * S * 0.35 : 0), Y0 + (Y1 - Y0) * f + (i && i < 6 ? rnd(-1, 1) * S * 0.35 : 0)]); } }
      x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round'; x.globalAlpha = a;
      [[o.c, 0.16], ['#ffffff', 0.055]].forEach(function (L) { x.strokeStyle = L[0]; x.lineWidth = Math.max(1.5, S * L[1]); x.beginPath(); o.pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke(); });
    },
    // 땅을 울리며 화면을 가로지르는 큰 것(매머드, 바위, 눈덩이)
    runner: function (x, o, S, u, v) {
      var X = (o.dir > 0 ? -0.2 + u * 1.4 : 1.2 - u * 1.4) * v.W, Y = o.yf * v.H, sz = S * o.s, st = u * o.legs;
      x.globalAlpha = 0.45; x.fillStyle = '#1a0c08'; x.beginPath(); x.ellipse(X, Y + sz * 0.05, sz * 0.9, sz * 0.22, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
      x.save(); x.translate(X, Y); if (o.dir < 0) x.scale(-1, 1);
      if (o.kind === 'mammoth') {
        var bob = Math.abs(Math.sin(st * TAU)) * sz * 0.06;
        x.translate(0, -bob);
        x.strokeStyle = '#1a0e08'; x.lineWidth = Math.max(2, sz * 0.05); x.lineJoin = 'round';
        [[-0.45, 0], [-0.2, 0.5], [0.25, 0.25], [0.45, 0.75]].forEach(function (q) { var sw = Math.sin((st + q[1]) * TAU) * 0.18; x.fillStyle = '#4a2c18'; x.save(); x.translate(q[0] * sz, -sz * 0.35); x.rotate(sw); x.beginPath(); x.rect(-sz * 0.09, 0, sz * 0.18, sz * 0.38); x.fill(); x.stroke(); x.restore(); });
        var gr = x.createLinearGradient(0, -sz * 1.1, 0, -sz * 0.2); gr.addColorStop(0, '#9a6a3e'); gr.addColorStop(1, '#5a3618'); x.fillStyle = gr;
        x.beginPath(); x.ellipse(-0.02 * sz, -sz * 0.62, sz * 0.62, sz * 0.42, 0, 0, TAU); x.fill(); x.stroke();
        x.beginPath(); x.ellipse(sz * 0.58, -sz * 0.72, sz * 0.26, sz * 0.28, 0, 0, TAU); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(sz * 0.78, -sz * 0.66); x.quadraticCurveTo(sz * 0.98, -sz * 0.3, sz * 0.86, -sz * 0.12); x.lineWidth = sz * 0.11; x.strokeStyle = '#5a3618'; x.stroke();
        x.lineWidth = sz * 0.07; x.strokeStyle = '#fff4dc'; x.beginPath(); x.moveTo(sz * 0.7, -sz * 0.55); x.quadraticCurveTo(sz * 1.08, -sz * 0.5, sz * 1.02, -sz * 0.86); x.stroke();
        x.fillStyle = '#1a0e08'; x.beginPath(); x.arc(sz * 0.62, -sz * 0.8, sz * 0.035, 0, TAU); x.fill();
      } else {   // 바위, 눈덩이: 구르며 금이 돌아감
        var R = sz * 0.5; x.translate(0, -R); x.rotate(st * TAU * 0.5);
        var g2 = x.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R); g2.addColorStop(0, o.c1); g2.addColorStop(1, o.c2); x.fillStyle = g2;
        x.strokeStyle = '#1a1420'; x.lineWidth = Math.max(2, sz * 0.05); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.stroke();
        x.lineWidth = Math.max(1.5, sz * 0.03); x.beginPath(); x.moveTo(-R * 0.6, -R * 0.1); x.lineTo(-R * 0.1, R * 0.15); x.lineTo(R * 0.2, -R * 0.4); x.moveTo(R * 0.1, R * 0.5); x.lineTo(R * 0.5, R * 0.2); x.stroke();
      }
      x.restore();
      // 뒤로 흙먼지
      if (Math.random() < 0.6) { x.globalAlpha = 0.5; x.fillStyle = o.dust; x.beginPath(); x.arc(X - o.dir * sz * rnd(0.6, 1.2), Y - rnd(0, sz * 0.4), sz * rnd(0.15, 0.32), 0, TAU); x.fill(); }
    },
    // 하늘의 태양(태양의 심판, 불길 폭격): 위에 떠올라 빛살
    sun: function (x, o, S, u, v) {
      var a = u < 0.15 ? u / 0.15 : u > 0.8 ? (1 - u) / 0.2 : 1, X = v.W / 2, Y = v.H * 0.1, R = Math.min(v.W, v.H) * 0.16 * (0.8 + 0.2 * eb(u * 3));
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.75 * a;
      x.drawImage(glowSpr(o.c, 64), X - R * 3, Y - R * 3, R * 6, R * 6);
      x.save(); x.translate(X, Y); x.rotate(u * 0.8);
      for (var i = 0; i < 12; i++) { x.rotate(TAU / 12); x.globalAlpha = 0.28 * a; x.fillStyle = o.c; x.beginPath(); x.moveTo(-R * 0.12, 0); x.lineTo(0, v.H * 1.1); x.lineTo(R * 0.12, 0); x.closePath(); x.fill(); }
      x.restore(); x.globalAlpha = a; x.drawImage(glowSpr('#ffffff', 32), X - R * 0.7, Y - R * 0.7, R * 1.4, R * 1.4);
    },
    // 화면 가장자리 얼음 결정(겨울 뿔피리, EMP는 전기 테두리)
    frost: function (x, o, S, u, v) {
      var a = u < 0.08 ? u / 0.08 : u > 0.75 ? (1 - u) / 0.25 : 1, d = Math.min(v.W, v.H) * 0.16 * eb(u * 4);
      if (!o.sp) { o.sp = []; for (var i = 0; i < 36; i++) o.sp.push([Math.random(), rnd(0.5, 1.2), Math.floor(Math.random() * 4)]); }
      x.globalAlpha = 0.85 * a; x.fillStyle = o.c; x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(1, S * 0.03);
      o.sp.forEach(function (q) {
        var L = d * q[1], side = q[2], p = q[0], bx, by, nx, ny;
        if (side === 0) { bx = p * v.W; by = 0; nx = 0; ny = 1; } else if (side === 1) { bx = p * v.W; by = v.H; nx = 0; ny = -1; } else if (side === 2) { bx = 0; by = p * v.H; nx = 1; ny = 0; } else { bx = v.W; by = p * v.H; nx = -1; ny = 0; }
        var w = L * 0.22; x.beginPath(); x.moveTo(bx - ny * w, by - nx * w); x.lineTo(bx + nx * L, by + ny * L); x.lineTo(bx + ny * w, by + nx * w); x.closePath(); x.fill(); x.stroke();
      });
    },
    // 모래 소용돌이: 화면 가운데를 감는 띠
    vortex: function (x, o, S, u, v) {
      var a = u < 0.1 ? u / 0.1 : u > 0.75 ? (1 - u) / 0.25 : 1, X = v.W / 2, Y = v.H * 0.5;
      x.globalAlpha = 0.28 * a; x.fillStyle = '#c89a58'; x.fillRect(0, 0, v.W, v.H);
      x.globalAlpha = 0.75 * a; x.strokeStyle = o.c; x.lineCap = 'round';
      for (var i = 0; i < 9; i++) { var r = Math.min(v.W, v.H) * (0.12 + i * 0.06), s = u * (7 - i * 0.4) + i; x.lineWidth = Math.max(3, S * (0.42 - i * 0.03)); x.beginPath(); x.ellipse(X, Y, r * 1.3, r, 0, s, s + 1.9); x.stroke(); x.beginPath(); x.ellipse(X, Y, r * 1.3, r, 0, s + 3.1, s + 4.2); x.stroke(); }
      x.strokeStyle = '#fff2d0'; x.lineWidth = Math.max(1, S * 0.04);   // 휘날리는 모래알
      for (var j = 0; j < 70; j++) { var sp = 0.6 + (j % 5) * 0.25, px = ((j * 0.137 + u * sp * 2.5) % 1.2 - 0.1) * v.W, py = ((j * 0.311) % 1) * v.H + Math.sin(u * 9 + j) * S * 0.3; x.globalAlpha = (0.35 + (j % 3) * 0.2) * a; x.beginPath(); x.moveTo(px, py); x.lineTo(px - S * (0.5 + sp * 0.4), py - S * 0.05); x.stroke(); }
    }
  };
  function drawL(x, S, dt) {
    if (!UL2.length) return;
    var v = RD.view, i, o;
    // 바닥 자국 먼저
    for (var pass = 0; pass < 2; pass++) for (i = 0; i < UL2.length; i++) {
      o = UL2[i]; if ((o.k === 'scorch') !== (pass === 0)) continue;
      if (o._f !== RD.time) { o._f = RD.time; o.t += dt; }
      if (o.t < 0) continue;
      var u = o.t / o.life;
      if (u >= 1) { if (o.done) { var d = o.done; o.done = null; try { d(); } catch (e) { } } continue; }
      x.save(); try { DRAW[o.k](x, o, S, u, v); } catch (e) { } x.restore();
    }
    var j = 0; for (i = 0; i < UL2.length; i++) if (UL2[i].t < UL2[i].life) UL2[j++] = UL2[i]; UL2.length = j;
  }
  // 컷인(실제 시간): 어두워짐 → 사선 띠 + 속도선 → 탑 그림 휙 → 이름 쾅 → 빠짐과 번쩍
  function drawCut(x) {
    var C = UL2CI; if (!C) return;
    var v = RD.view, W = v.W, H = v.H, t = (performance.now() - C.t0) / 1000, D = 0.95;
    if (t >= D) { UL2CI = null; return; }
    var inK = eb(t / 0.16), outK = t > D - 0.2 ? eb((t - (D - 0.2)) / 0.2) : 0, cy = H * 0.42, bh = Math.min(H * 0.24, W * 0.42), sk = bh * 0.35;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 0.55 * (1 - outK); x.fillStyle = '#0a0610'; x.fillRect(0, 0, W, H);
    if (typeof fxVig === 'function') { x.globalAlpha = 0.9 * (1 - outK); x.drawImage(fxVig(C.c), 0, 0, W, H); }
    var sx = (1 - inK) * -W * 1.2 + outK * W * 1.3;
    x.globalAlpha = 1; x.save(); x.translate(sx, 0);
    x.beginPath(); x.moveTo(0, cy - bh / 2 + sk); x.lineTo(W, cy - bh / 2 - sk); x.lineTo(W, cy + bh / 2 - sk); x.lineTo(0, cy + bh / 2 + sk); x.closePath();
    var gr = x.createLinearGradient(0, cy - bh, 0, cy + bh); gr.addColorStop(0, '#1a0c18'); gr.addColorStop(0.5, C.c); gr.addColorStop(1, '#1a0c18'); x.fillStyle = gr; x.fill();
    x.save(); x.clip();
    x.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 26; i++) { var ly = cy - bh / 2 - sk + ((i * 0.618) % 1) * (bh + sk * 2), lx = ((i * 0.37 + t * 3.2) % 1.3 - 0.15) * W; x.globalAlpha = 0.25 + (i % 3) * 0.12; x.fillStyle = '#ffffff'; x.fillRect(W - lx, ly, W * (0.12 + (i % 4) * 0.05), Math.max(1, bh * 0.012 * (1 + i % 3))); }
    x.globalCompositeOperation = 'source-over'; x.restore();
    x.fillStyle = '#ffffff'; x.globalAlpha = 0.9;
    x.beginPath(); x.moveTo(0, cy - bh / 2 + sk - 3); x.lineTo(W, cy - bh / 2 - sk - 3); x.lineTo(W, cy - bh / 2 - sk + 2); x.lineTo(0, cy - bh / 2 + sk + 2); x.fill();
    x.beginPath(); x.moveTo(0, cy + bh / 2 + sk - 2); x.lineTo(W, cy + bh / 2 - sk - 2); x.lineTo(W, cy + bh / 2 - sk + 3); x.lineTo(0, cy + bh / 2 + sk + 3); x.fill();
    x.restore();
    // 탑 그림: 띠보다 조금 늦게, 반대쪽에서 들어와 띠 밖으로 튀어나옴
    var pk = eb((t - 0.06) / 0.2), pw = bh * 1.75, px = W * 0.3 + (1 - pk) * W * 0.9 + outK * W * 1.4 - pw / 2 + Math.sin(t * 40) * (t < 0.3 ? bh * 0.01 : 0), py = cy - pw * 0.62;
    if (C.im && pk > 0) { x.globalAlpha = 1; x.save(); x.translate(px + pw / 2, py + pw / 2); var ps = 1 + 0.05 * Math.max(0, 1 - (t - 0.26) / 0.2) * (t > 0.26 ? 1 : 0); x.scale(ps, ps); x.drawImage(C.im, -pw / 2, -pw / 2, pw, pw); x.restore(); }
    // 이름: 크게 쾅
    var nk = t < 0.22 ? 0 : t < 0.34 ? (t - 0.22) / 0.12 : 1, ns = 1 + 0.6 * (1 - ebk(nk)), fs = Math.round(bh * 0.36);
    if (nk > 0) {
      var tx = W * 0.64 + outK * W * 1.3, ty = cy - sk * 0.2;
      x.save(); x.translate(tx, ty); x.scale(ns, ns); x.rotate(-0.06); x.globalAlpha = Math.min(1, nk * 1.4);
      x.font = fs + "px 'CUTE','PRT',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      var tw = x.measureText(C.n).width, mw = W * 0.6; if (tw > mw) { x.scale(mw / tw, mw / tw); }   // 긴 이름(영어)은 띠 안에 맞게 줄임
      x.lineWidth = Math.max(4, fs * 0.24); x.strokeStyle = '#1a0c14'; x.strokeText(C.n, 0, 0);
      x.fillStyle = '#ffffff'; x.fillText(C.n, 0, 0);
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 * (1 - nk * 0.6); x.fillStyle = C.c; x.fillText(C.n, 0, 0);
      x.restore();
    }
    if (outK > 0) { x.globalAlpha = (1 - outK) * 0.7; x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); }
    x.restore();
  }
  var dp = drawParts;
  drawParts = function (x, S, dt, time) { dp(x, S, dt, time); var d = Math.min(0.1, dt || 0); drawL(x, S, d); drawCut(x); };

  var ult0 = FX_EV.ult;
  FX_EV.ult = function (g, e) {
    var r = ult0.apply(this, arguments);
    var U = TF_ULT[e.ch] || TF_ULT[1], P = typeof TFP !== 'undefined' ? TFP : null, fr = TF_ULT_FR[e.k] || 0.3;
    for (var i = UL.length - 1; i >= 0; i--) if (UL[i].k === 'banner') UL.splice(i, 1);   // 원래 이름 띠는 컷인이 대신함
    // 1) 멈춤 + 컷인
    RD.hitStop = Math.max(RD.hitStop || 0, 0.3); RD.hitStopCd = 0.6;
    UL2CI = { t0: performance.now(), c: U.c, n: U.n, im: portrait(e.ch) };
    sfx('ultCut', 0.85); sfx('horn', 0.35); if (typeof vib === 'function') vib(60);
    var low = RD.lowFx, many = !low;
    // 2) 큰 피해 숫자(표적마다 맞는 순간)
    var byId = {}; g.enemies.forEach(function (en) { byId[en.id] = en; });
    var shown = 0, seen = [];
    e.tg.forEach(function (t, i) {   // 겹치지 않게: 가까운 표적은 건너뛰고 최대 10개, 우두머리는 늘
      var en = byId[t.id]; if (!en) return; var n = Math.round(en.mhp * fr * (en.boss ? 0.25 : 1)); if (n < 1) return;
      if (!t.boss && (shown >= 10 || seen.some(function (q) { return Math.abs(q[0] - t.x) < 1.1 && Math.abs(q[1] - t.y) < 0.9; }))) return;
      shown++; seen.push([t.x, t.y]);
      add({ k: 'num', x: t.x, y: t.y, s: big(n), c: t.boss ? '#ffd23a' : '#fff1c8', boss: t.boss, dl: t.at + 0.02, life: 1.1 });
    });
    // 3) 시대 갈래
    var K = e.k;
    if (K === 'rain') {
      e.tg.forEach(function (t) { add({ k: 'warn', x: t.x, y: t.y, r: 0.55, c: '#ff3a2a', dl: t.at - 0.7, life: 0.7 }); add({ k: 'scorch', x: t.x, y: t.y, r: 0.75, dl: t.at, life: 3.5 }); });
      var pts = pathPts(g, many ? 46 : 20);
      pts.forEach(function (p, i) {
        var at = 0.55 + i * (1.6 / pts.length) + rnd(0, 0.15);
        add({ k: 'warn', x: p[0], y: p[1], r: 0.45, c: '#ff5a2a', dl: at - 0.6, life: 0.35 });
        add({ k: 'fall', x: p[0], y: p[1], c: U.c, it: U.it, dl: at - 0.4, life: 0.4, done: function () {
          if (P && (i % 2 === 0 || !many)) { if (U.it === 'rock') P.slam(p[0], p[1], 0.5, U.c, 0); else P.boom(p[0], p[1], 0.5, U.c, 0); }
          else if (typeof burst === 'function') burst(p[0], p[1], 4, U.c, 1.4, 0.4, 0.08);
          if (i % 3 === 0) sfx(U.it === 'arrow' ? 'hitBig' : 'boom', 0.28);
          fxShake(0.05);
        } });
        add({ k: 'scorch', x: p[0], y: p[1], r: 0.55, dl: at, life: 3 });
      });
      add({ k: 'num', x: 0, y: 0, s: '', c: '#fff', life: 0.01, dl: 2.3, done: function () { sfx('boomBig', 0.5); fxShake(0.12); } });
    } else if (K === 'smite') {
      var prev = null;
      e.tg.forEach(function (t) {
        add({ k: 'reticle', x: t.x, y: t.y, c: U.c, dl: Math.max(0, t.at - 0.55), life: 0.55 });
        add({ k: 'scorch', x: t.x, y: t.y, r: 0.9, dl: t.at, life: 3.5 });
        add({ k: 'num', x: 0, y: 0, s: '', c: '#fff', life: 0.01, dl: t.at, done: function () { RD.flash = Math.max(RD.flash || 0, 0.25); RD.flashCol = '#ffffff'; fxShake(0.14); if (P) P.add({ k: 'shock', x: t.x, y: t.y, z: 0, s: 2.2, c: U.c, life: 0.5, w: 0.12 }); } });
        if (prev) add({ k: 'chain', x0: prev.x, y0: prev.y, x1: t.x, y1: t.y, c: U.c, dl: t.at, life: 0.45 });
        prev = t;
      });
    } else if (K === 'push') {
      var ice = !!U.ice, n = many ? 7 : 4;
      for (var q = 0; q < n; q++) add({ k: 'runner', kind: ice ? 'rock' : 'mammoth', dir: q % 2 ? -1 : 1, yf: 0.18 + q * (0.7 / n) + rnd(0, 0.05), s: rnd(1.5, 2.1), legs: rnd(4, 6), c1: ice ? '#ffffff' : '#a08a70', c2: ice ? '#a8c8e8' : '#5a4a3a', dust: ice ? '#eef6ff' : '#8a6a48', dl: 0.15 + q * 0.09, life: 1.25 });
      var tk = 0; add({ k: 'num', x: 0, y: 0, s: '', c: '#fff', life: 0.01, dl: 0.2, done: function () { var id = setInterval(function () { fxShake(0.07); if (++tk > 8) clearInterval(id); }, 120); sfx('stomp', 0.6); sfx('roar', 0.4); } });
    } else if (K === 'burn') {
      add({ k: 'sun', c: U.c, dl: 0.05, life: 2.2 });
      var fp = pathPts(g, many ? 40 : 16);
      fp.forEach(function (p, i) { add({ k: 'scorch', x: p[0], y: p[1], r: 0.6, dl: 0.4 + i * 0.03, life: 3.2, done: null }); add({ k: 'num', x: 0, y: 0, s: '', c: '#fff', life: 0.01, dl: 0.4 + i * 0.03, done: function () { if (typeof burst === 'function') burst(p[0], p[1], many ? 5 : 3, '#ff9a5a', 1.4, 0.8, 0.12, { k: 'flame', z: 0.05, vz: 1.4, cols: ['#ff9a5a', '#ffb34a', '#ff6a2a'] }); } }); });
      add({ k: 'num', x: 0, y: 0, s: '', c: '#fff', life: 0.01, dl: 0.45, done: function () { sfx('blastFire', 0.6); fxShake(0.12); RD.flash = Math.max(RD.flash || 0, 0.3); RD.flashCol = '#fff0c0'; } });
    } else if (K === 'freeze') {
      add({ k: 'frost', c: U.emp ? 'rgba(122,208,255,0.75)' : 'rgba(225,245,255,0.85)', dl: 0.2, life: 3.4 });
      e.tg.forEach(function (t) { add({ k: 'num', x: 0, y: 0, s: '', c: '#fff', life: 0.01, dl: t.at + 0.05, done: function () { if (typeof burst === 'function') burst(t.x, t.y, 6, U.emp ? '#7ad0ff' : '#e8f8ff', 2.2, 0.5, 0.09); } }); });
      add({ k: 'num', x: 0, y: 0, s: '', c: '#fff', life: 0.01, dl: 0.3, done: function () { RD.flash = Math.max(RD.flash || 0, 0.35); RD.flashCol = U.emp ? '#c8f0ff' : '#ffffff'; fxShake(0.1); sfx(U.emp ? 'blastEmp' : 'ultShatter', 0.6); } });
    } else if (K === 'sand') {
      add({ k: 'vortex', c: 'rgba(232,200,138,0.8)', dl: 0.1, life: 4 });
      add({ k: 'num', x: 0, y: 0, s: '', c: '#fff', life: 0.01, dl: 0.2, done: function () { fxShake(0.08); sfx('ultCut', 0.4); } });
    }
    return r;
  };
  // 시간 기술은 가볍게: 짧은 멈춤과 번쩍
  if (FX_EV.sk2) {
    var sk0 = FX_EV.sk2;
    FX_EV.sk2 = function (g, ev) {
      var r = sk0.apply(this, arguments);
      if (ev && ev.k && ev.k !== 'meteorHit' && ev.k !== 'goldrush' && ev.k !== 'eye') { if (!(RD.hitStopCd > 0)) { RD.hitStop = Math.max(RD.hitStop || 0, 0.1); RD.hitStopCd = 0.4; } if (typeof fxScreenOk === 'function' && fxScreenOk()) { RD.flash = Math.max(RD.flash || 0, 0.12); RD.flashCol = '#ffffff'; } }
      return r;
    };
  }
  window.__tfUlt2 = { n: function () { return [UL2.length, !!UL2CI]; }, port: function (ch) { return !!portrait(ch); } };   // 시험용
})();
