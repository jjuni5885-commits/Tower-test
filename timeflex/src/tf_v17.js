// ===== tf_v17.js : v1.7 포털 제출판 화면 =====
// 방향 문서 docs/타임플렉스_업데이트_방향.md v1.7. 계산은 tf_skills.js, 여기는 그림, 연출, 안내, 기록
// 1) 시간 기술 그림(단추, 겨누기, 바닥 균열, 가속 덮개)  2) 기술 연출과 화이트 플래시  3) 1~3판 기술 안내
// 4) 우두머리 등장 카드  5) 웹 탭 이탈 음소거  6) 판별 기록과 '기록 복사'  7) PC 키보드 안내와 마우스 겨누기
var TFV = { clock: null, hb: '', tip: null };

// ---------- 1) 기술 단추 그림: 역행(거꾸로 도는 시계), 가속(금빛 시계와 겹화살), 시간 균열(보라 소용돌이와 갈라진 틈) ----------
var TFV_IC = {};
function tfSkIc(name, px) {
  px = px || 64; var key = name + px; if (TFV_IC[key]) return TFV_IC[key];
  var c = mkC(px, px), x = cx2(c), m = px / 2, s = px / 64, L = '#1c1640', p, i, a;
  x.lineCap = 'round'; x.lineJoin = 'round';
  function tri(px0, py0, dx, dy, w, col) { var nx = -dy, ny = dx, q = new Path2D(); q.moveTo(px0 + dx * w * 1.15, py0 + dy * w * 1.15); q.lineTo(px0 + nx * w, py0 + ny * w); q.lineTo(px0 - nx * w, py0 - ny * w); q.closePath(); x.lineWidth = 3 * s; x.strokeStyle = L; x.stroke(q); x.fillStyle = col; x.fill(q); }
  if (name === 'rain') {
    x.save(); x.globalCompositeOperation = 'lighter'; glowAt(x, m, m, 31 * s, '#5fe0ff', 0.5); x.restore();
    // 거꾸로 도는 굵은 화살표(아래가 트인 고리)
    var R = 23 * s, A0 = Math.PI * 0.28, A1 = Math.PI * 0.8;
    x.strokeStyle = L; x.lineWidth = 9 * s; x.beginPath(); x.arc(m, m, R, A0, A1, true); x.stroke();
    var gr = x.createLinearGradient(0, m - R, 0, m + R); gr.addColorStop(0, '#d8fbff'); gr.addColorStop(0.5, '#5fd8ff'); gr.addColorStop(1, '#2a8fd8');
    x.strokeStyle = gr; x.lineWidth = 5.6 * s; x.beginPath(); x.arc(m, m, R, A0, A1, true); x.stroke();
    tri(m + Math.cos(A1) * R, m + Math.sin(A1) * R, Math.sin(A1), -Math.cos(A1), 7.5 * s, '#5fd8ff');
    // 시계
    p = uiCircle(m, m, 15 * s); uiCandy(x, p, m - 15 * s, m + 15 * s, ['#ffffff', '#e6f7ff', '#a8d6f2'], L, 2.2 * s);
    x.fillStyle = L; for (i = 0; i < 12; i++) { a = i / 12 * Math.PI * 2; var tr = i % 3 ? 0.9 : 1.5; x.beginPath(); x.arc(m + Math.cos(a) * 11.2 * s, m + Math.sin(a) * 11.2 * s, tr * s, 0, Math.PI * 2); x.fill(); }
    x.strokeStyle = L; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(m, m); x.lineTo(m - 6.5 * s, m - 4.5 * s); x.moveTo(m, m); x.lineTo(m, m - 10 * s); x.stroke();
    x.fillStyle = '#ff6a8a'; x.beginPath(); x.arc(m, m, 2.4 * s, 0, Math.PI * 2); x.fill();
    uiGloss(x, m - 6 * s, m - 8 * s, 5 * s, 2.4 * s, -0.5, 0.7);
    uiSpark(x, m + 21 * s, m - 19 * s, 4.5 * s, '#ffffff');
  } else if (name === 'wall') {
    x.save(); x.globalCompositeOperation = 'lighter'; glowAt(x, m, m, 31 * s, '#ffc23a', 0.55); x.restore();
    // 달리는 줄
    x.lineWidth = 3.2 * s; [[-9, 16], [0, 20], [9, 14]].forEach(function (q) { x.strokeStyle = L; x.lineWidth = 5.4 * s; x.beginPath(); x.moveTo(m - 29 * s, m + q[0] * s); x.lineTo(m - 29 * s + q[1] * s, m + q[0] * s); x.stroke(); x.strokeStyle = '#ffe680'; x.lineWidth = 2.6 * s; x.stroke(); });
    // 금빛 회중시계
    p = uiRR(m - 1.5 * s, m - 26 * s, 9 * s, 6 * s, 2 * s); uiCandy(x, p, m - 26 * s, m - 20 * s, ['#fff3a0', '#ffc425', '#d98a00'], L, 1.8 * s);
    p = uiCircle(m + 3 * s, m - 2 * s, 19 * s); uiCandy(x, p, m - 21 * s, m + 17 * s, ['#fff6b8', '#ffcf2e', '#e08600'], L, 2.4 * s);
    p = uiCircle(m + 3 * s, m - 2 * s, 13.5 * s); uiCandy(x, p, m - 15 * s, m + 12 * s, ['#ffffff', '#fff6dc', '#f3dca0'], '#b86a00', 1.4 * s);
    x.strokeStyle = L; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(m + 3 * s, m - 2 * s); x.lineTo(m + 3 * s, m - 12 * s); x.moveTo(m + 3 * s, m - 2 * s); x.lineTo(m + 10.5 * s, m + 2.5 * s); x.stroke();
    x.fillStyle = '#e8483a'; x.beginPath(); x.arc(m + 3 * s, m - 2 * s, 2.4 * s, 0, Math.PI * 2); x.fill();
    // 앞으로 겹화살(>>)
    [0, 10].forEach(function (o) { var q = new Path2D(), bx = m + (2 + o) * s, by = m + 20 * s; q.moveTo(bx, by - 9 * s); q.lineTo(bx + 9 * s, by); q.lineTo(bx, by + 9 * s); q.lineTo(bx + 3.5 * s, by); q.closePath(); uiCandy(x, q, by - 9 * s, by + 9 * s, ['#ffb3a0', '#ff6a3a', '#d8401e'], L, 2 * s); });
    uiGloss(x, m - 4 * s, m - 12 * s, 5 * s, 2.4 * s, -0.5, 0.75);
    uiSpark(x, m + 23 * s, m - 21 * s, 4.5 * s, '#ffffff');
  } else {
    x.save(); x.globalCompositeOperation = 'lighter'; glowAt(x, m, m, 31 * s, '#a85cff', 0.6); x.restore();
    // 소용돌이 구멍
    p = uiCircle(m, m, 24 * s); var rg = x.createRadialGradient(m, m, 2 * s, m, m, 24 * s); rg.addColorStop(0, '#120628'); rg.addColorStop(0.55, '#3a1478'); rg.addColorStop(1, '#8a4cf0');
    x.fillStyle = rg; x.fill(p); x.lineWidth = 2.4 * s; x.strokeStyle = L; x.stroke(p);
    for (i = 0; i < 3; i++) { a = i / 3 * Math.PI * 2; x.strokeStyle = i ? '#c9a8ff' : '#efe2ff'; x.lineWidth = 3 * s; x.beginPath(); for (var k = 0; k <= 14; k++) { var u = k / 14, rr = (21 - u * 17) * s, aa = a + u * 2.4; if (!k) x.moveTo(m + Math.cos(aa) * rr, m + Math.sin(aa) * rr); else x.lineTo(m + Math.cos(aa) * rr, m + Math.sin(aa) * rr); } x.stroke(); }
    // 갈라진 틈
    var Z = [[19, -25], [9, -10], [15, -6], [3, 6], [9, 9], [-6, 26]];
    x.strokeStyle = L; x.lineWidth = 7.5 * s; x.beginPath(); Z.forEach(function (q, n) { if (!n) x.moveTo(m + q[0] * s, m + q[1] * s); else x.lineTo(m + q[0] * s, m + q[1] * s); }); x.stroke();
    x.strokeStyle = '#9ff0ff'; x.lineWidth = 4.4 * s; x.stroke(); x.strokeStyle = '#ffffff'; x.lineWidth = 1.8 * s; x.stroke();
    uiSpark(x, m - 18 * s, m - 14 * s, 4.5 * s, '#ffffff'); uiSpark(x, m + 19 * s, m + 14 * s, 3.5 * s, '#e6d4ff');
  }
  return (TFV_IC[key] = c.toDataURL());
}
uiSkillArt = function () {
  ['rain', 'wall', 'last'].forEach(function (k) { var b = document.getElementById('sk_' + k), im = b && b.querySelector('img'); if (!im) return; var src = tfSkIc(k, 64); if (im.getAttribute('src') !== src) im.src = src; });
};
var tfSkIcon0 = icon;
icon = function (name, px) { if (name === 'rain' || name === 'wall' || name === 'last') return tfSkIc(name, px || 64); return tfSkIcon0(name, px); };

// ---------- 2) 연출 ----------
function tfFlash(a, col) { if (fxScreenOk()) { RD.flash = Math.max(RD.flash || 0, a); RD.flashCol = col || '#ffffff'; } }
ruHook('rewind', function (g, ev) {
  ringFx(ev.x, ev.y, ev.r, '#5fd8ff', 0.6, 0.08); ringFx(ev.x, ev.y, ev.r * 0.6, '#ffffff', 0.45, 0.05, 0.08);
  fxSRing(ev.x, ev.y, 0.05, ev.r * 1.1, '#5fd8ff', 0.7, 1);
  (ev.hit || []).forEach(function (h, j) {
    for (var i = 0; i < 6; i++) { var u = i / 5; addP({ k: 'twk', x: h.x0 + (h.x1 - h.x0) * u, y: h.y0 + (h.y1 - h.y0) * u, z: 0.45, vz: 0.2, life: 0.45 + u * 0.35, dl: u * 0.14, size: 0.05 + 0.04 * u, col: i % 2 ? '#d8fbff' : '#5fd8ff', rot: 0, vr: 3 }); }
    if (j < 14) { fxPop(h.x1, h.y1, 0.45, 0.5, '#d8fbff', 0.16, 0.14); ringFx(h.x1, h.y1, 0.55, '#5fd8ff', 0.4, 0.05, 0.14); }
  });
  TFV.clock = { x: ev.x, y: ev.y, r: ev.r, t: 0, T: 1.0 };
  tfFlash(0.24, '#eafcff'); fxShake(0.05); sfx('blink', 0.7); sfx('magic', 0.4); vib(30);
  return true;
});
ruHook('haste', function (g, ev) {
  g.towers.forEach(function (t, i) { if (i > 24) return; ringFx(t.x, t.y + 0.25, 0.7, '#ffcf2e', 0.5, 0.06, i * 0.015); fxStars(t.x, t.y, 0.8, 2, ['#ffe680', '#ffffff'], 1.6, 0.08, 0.5, i * 0.015); });
  banner('가속', '6초 동안 모든 탑이 2배 빠르게', 1200);
  tfFlash(0.2, '#fff6d6'); sfx('powerup', 0.6); sfx('tick', 0.5); vib(30);
  return true;
});
ruHook('rift', function (g, ev) {
  ringFx(ev.x, ev.y, ev.r, '#a85cff', 0.6, 0.09); fxSRing(ev.x, ev.y, 0.05, ev.r * 1.15, '#c9a8ff', 0.6, 1);
  fxTwinkles(ev.x, ev.y, 0.3, 8, ['#c9a8ff', '#9ff0ff', '#ffffff'], 2.4, 0.08, 0.6);
  tfFlash(0.16, '#f0e6ff'); fxShake(0.06); sfx('summon', 0.55); sfx('glass', 0.3); vib(30);
  return true;
});
ruHook('riftEnd', function (g, ev) {
  fxSRing(ev.x, ev.y, 0.1, ev.r * 1.4, '#a85cff', 0.8, 1); ringFx(ev.x, ev.y, ev.r * 1.2, '#ffffff', 0.5, 0.08);
  fxStarRing(ev.x, ev.y, 0.4, fxN(12), 2.2, 0.13, ['#c9a8ff', '#9ff0ff', '#ffffff']);
  for (var i = 0; i < fxN(10); i++) { var a = i / 10 * Math.PI * 2; addP({ k: 'twk', x: ev.x + Math.cos(a) * ev.r * 0.4, y: ev.y + Math.sin(a) * ev.r * 0.3, z: 0.3, vz: 1.4, life: 0.8, size: 0.09, col: i % 2 ? '#c9a8ff' : '#ffffff', rot: 0, vr: 4 }); }
  if (ev.sum > 0 && fxWordsOn()) { FX_NSTK++; addP({ k: 'stk', img: fxSticker(Number(ev.sum).toLocaleString('en-US'), Math.round(RD.view.S * 0.9), 'lav', RD.view.S * 5), x: clamp(ev.x, 1.5, RD.cols - 1.5), y: ev.y, z: 0.9, rot: -0.05, life: 1.7, rise: 0.7, big: 1 }); }
  tfFlash(0.4, '#ffffff'); fxShake(0.14); RD.hitStop = Math.max(RD.hitStop || 0, 0.06); sfx('boomBig', 0.45); sfx('glass', 0.45); vib([40, 30, 60]);
  return true;
});
// 우두머리 등장: 화이트 플래시
ruHook('boss', function () { tfFlash(0.45, '#ffffff'); });

// 바닥의 시간 균열(render.js 장판 차례에서 부름)
function tfRiftDraw(x, g, z, S, time) {
  var X = WX(z.x), Y = WY(z.y), R = z.r * S, za = Math.max(0, Math.min(1, z.t / 0.4, (z.T - z.t) / 0.25 + 0.15)), i;
  if (!z.crk) {   // 갈라진 틈: 들쭉날쭉한 줄기 하나와 잔가지 둘(구역 반지름 기준 좌표)
    var ang = Math.PI / 2 + (Math.random() - 0.5) * 0.9, ca = Math.cos(ang), sa = Math.sin(ang), n = 9, main = [], br = [];
    for (i = 0; i <= n; i++) { var u = i / n - 0.5, w = (i === 0 || i === n) ? 0 : (Math.random() - 0.5) * 0.36; main.push([ca * u * 1.5 - sa * w, (sa * u * 1.5 + ca * w) * 0.7]); }
    [3, 6].forEach(function (j, q) { var p0 = main[j], d = q ? 1 : -1, L = 0.32 + Math.random() * 0.12; br.push([p0, [p0[0] + (-sa * d * 0.6 + ca * 0.3) * L, p0[1] + (ca * d * 0.6 + sa * 0.3) * L * 0.7], [p0[0] + (-sa * d + ca * 0.2) * L * 1.6, p0[1] + (ca * d + sa * 0.2) * L * 1.6 * 0.7]]); });
    z.crk = [main].concat(br);
  }
  x.save();
  var rg = x.createRadialGradient(X, Y, R * 0.05, X, Y, R); rg.addColorStop(0, 'rgba(26,8,60,' + 0.5 * za + ')'); rg.addColorStop(0.7, 'rgba(90,40,180,' + 0.22 * za + ')'); rg.addColorStop(1, 'rgba(168,92,255,0)');
  x.fillStyle = rg; x.beginPath(); x.ellipse(X, Y, R, R * 0.7, 0, 0, Math.PI * 2); x.fill();
  x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.3 * za; x.drawImage(glowSpr('#a85cff', 64), X - R, Y - R * 0.75, R * 2, R * 1.5); x.globalCompositeOperation = 'source-over';
  // 도는 소용돌이 팔
  x.lineCap = 'round';
  for (i = 0; i < 3; i++) { var a0 = time * 1.8 + i * 2.094; x.globalAlpha = 0.65 * za; x.strokeStyle = i ? '#c9a8ff' : '#efe2ff'; x.lineWidth = Math.max(1.5, S * 0.05); x.beginPath(); x.ellipse(X, Y, R * 0.62, R * 0.62 * 0.7, 0, a0, a0 + 1.3); x.stroke(); }
  // 갈라진 틈(깜빡임)
  x.lineJoin = 'miter'; x.miterLimit = 3;
  var fl = 0.8 + 0.2 * Math.sin(time * 17);
  z.crk.forEach(function (line, li) {
    x.beginPath(); line.forEach(function (q, n) { var px = X + q[0] * R * 0.62, py = Y + q[1] * R * 0.62; if (!n) x.moveTo(px, py); else x.lineTo(px, py); });
    var k = li ? 0.55 : 1;
    x.globalAlpha = za; x.strokeStyle = '#0c0420'; x.lineWidth = Math.max(2.5, S * 0.16 * k); x.stroke();
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = za * fl * 0.8; x.strokeStyle = '#7a3cff'; x.lineWidth = Math.max(2, S * 0.12 * k); x.stroke();
    x.globalAlpha = za * fl; x.strokeStyle = '#9ff0ff'; x.lineWidth = Math.max(1.5, S * 0.06 * k); x.stroke(); x.globalCompositeOperation = 'source-over';
    x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(1, S * 0.022 * k); x.stroke();
  });
  x.lineJoin = 'round';
  // 테두리와 남은 시간
  x.globalAlpha = 0.85 * za; x.setLineDash([S * 0.16, S * 0.1]); x.lineDashOffset = -time * S * 0.6; x.strokeStyle = '#c9a8ff'; x.lineWidth = Math.max(1.5, S * 0.04); x.beginPath(); x.ellipse(X, Y, R, R * 0.7, 0, 0, Math.PI * 2); x.stroke();
  x.setLineDash([]); x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(2, S * 0.06); x.beginPath(); x.ellipse(X, Y, R * 1.04, R * 0.73, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, z.t / z.T)); x.stroke();
  x.restore();
  if (!RD.lowFx && Math.random() < 0.3) addP({ k: 'twk', x: z.x + (Math.random() - 0.5) * z.r * 1.5, y: z.y + (Math.random() - 0.5) * z.r, z: 0.05, vz: 0.7, life: 0.7, size: 0.05, col: fxPick(['#c9a8ff', '#9ff0ff', '#ffffff']), rot: 0, vr: 2 });
}
// 겨누기 원, 가속 덮개, 역행 시계: 화면 효과 바로 앞(drawAimOverlay 차례)에 그림
var tfAim0 = drawAimOverlay;
drawAimOverlay = function (x, g, S, time) {
  tfHasteOver(x, g, S, time); tfClockOver(x, S, time);
  var k = UIS.aim;
  if (k !== 'rain' && !(k === 'last' && g.finale !== 1)) return tfAim0(x, g, S, time);
  var X = WX(UIS.aimX), Y = WY(UIS.aimY), rw = k === 'rain', R = (rw ? TF_SK.rwR : TF_SK.rfR) * S, C = rw ? [95, 216, 255] : [168, 92, 255], i;
  if (!isFinite(X) || !isFinite(Y)) return;
  x.save();
  // 원 안에 든 적 표시
  g.enemies.forEach(function (e) { if (e.dead) return; var rr = (rw ? TF_SK.rwR : TF_SK.rfR) + (e.size || 0.5) * 0.2; if (d2(e.x, e.y, UIS.aimX, UIS.aimY) > rr * rr) return; x.strokeStyle = 'rgba(' + C + ',0.95)'; x.lineWidth = Math.max(1.5, S * 0.035); x.beginPath(); x.ellipse(WX(e.x), WY(e.y), S * 0.3, S * 0.18, 0, 0, Math.PI * 2); x.stroke(); });
  x.fillStyle = 'rgba(' + C + ',0.15)'; x.beginPath(); x.arc(X, Y, R, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = Math.max(1.5, S * 0.03); x.setLineDash([S * 0.12, S * 0.09]); x.lineDashOffset = (rw ? 1 : -1) * time * S * 0.5; x.stroke(); x.setLineDash([]);
  x.strokeStyle = 'rgba(' + C + ',0.95)'; x.lineWidth = Math.max(2, S * 0.07); x.lineCap = 'round';
  for (i = 0; i < 3; i++) {
    var a0 = (rw ? -time * 2.2 : time * 1.6) + i * 2.094, a1 = a0 + (rw ? -1.1 : 1.1), r1 = R * 0.72;
    x.beginPath(); x.arc(X, Y, r1, a0, a1, rw); x.stroke();
    if (rw) { var hx = X + Math.cos(a1) * r1, hy = Y + Math.sin(a1) * r1, dx = Math.sin(a1), dy = -Math.cos(a1), w = S * 0.13; x.fillStyle = 'rgba(' + C + ',0.95)'; x.beginPath(); x.moveTo(hx + dx * w * 1.2, hy + dy * w * 1.2); x.lineTo(hx - dy * w, hy + dx * w); x.lineTo(hx + dy * w, hy - dx * w); x.closePath(); x.fill(); }
  }
  x.restore();
};
function tfHasteOver(x, g, S, time) {
  var on = g.hasteT > 0, b = document.getElementById('sk_wall');
  if (b && TFV.hb !== (on ? '1' : '')) { TFV.hb = on ? '1' : ''; b.classList.toggle('tfAct', on); }
  if (!on) return;
  var f = Math.min(1, g.hasteT / 0.4, (g.hasteMax - g.hasteT) / 0.2 + 0.2);
  x.save(); x.lineCap = 'round';
  for (var i = 0; i < g.towers.length; i++) {
    var t = g.towers[i], X = WX(t.x), Y = WY(t.y + 0.36), a0 = time * 6 + i;
    x.globalAlpha = 0.75 * f; x.strokeStyle = '#ffcf2e'; x.lineWidth = Math.max(1.5, S * 0.05);
    x.beginPath(); x.ellipse(X, Y, S * 0.44, S * 0.2, 0, a0, a0 + 1.6); x.stroke(); x.beginPath(); x.ellipse(X, Y, S * 0.44, S * 0.2, 0, a0 + 3.14, a0 + 4.74); x.stroke();
    if (!RD.lowFx && Math.random() < 0.06) addP({ k: 'twk', x: t.x + (Math.random() - 0.5) * 0.6, y: t.y + 0.2, z: 0.3, vz: 1.2, life: 0.6, size: 0.05, col: fxPick(['#ffe680', '#ffffff', '#ffcf2e']), rot: 0, vr: 3 });
  }
  x.restore();
  x.globalAlpha = (0.2 + 0.06 * Math.sin(time * 8)) * f; x.drawImage(fxVig('#ffcf2e'), 0, 0, RD.view.W, RD.view.H); x.globalAlpha = 1;
}
function tfClockOver(x, S, time) {
  var c = TFV.clock; if (!c) return;
  c.t += 1 / 60; if (c.t >= c.T) { TFV.clock = null; return; }
  var u = c.t / c.T, X = WX(c.x), Y = WY(c.y), R = c.r * S * (0.9 + 0.15 * u);
  x.save(); x.globalAlpha = 0.55 * (1 - u); x.strokeStyle = '#d8fbff'; x.lineWidth = Math.max(2, S * 0.06);
  x.beginPath(); x.arc(X, Y, R, 0, Math.PI * 2); x.stroke();
  for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(X + Math.cos(a) * R * 0.86, Y + Math.sin(a) * R * 0.86); x.lineTo(X + Math.cos(a) * R * 0.97, Y + Math.sin(a) * R * 0.97); x.stroke(); }
  var h = -Math.PI / 2 - u * Math.PI * 4; x.lineWidth = Math.max(2, S * 0.08); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(h) * R * 0.75, Y + Math.sin(h) * R * 0.75); x.stroke();
  x.restore();
}

// ---------- 3) 1~3판 기술 안내: 처음 쓰는 기술마다 한 번(쓰면 끝). 첫 판 길잡이가 도는 동안에는 쉼 ----------
var TFV_TIPS = {
  rain: '새 시간 기술 역행: 적이 몰린 곳에 쓰면 적이 길 뒤로 3칸 되감깁니다',
  wall: '새 시간 기술 가속: 누르면 6초 동안 모든 탑이 2배 빠르게 쏩니다',
  last: '새 시간 기술 시간 균열: 그 안의 적은 6초 동안 피해를 30% 더 받습니다'
};
function tfTipNext(g) {
  if (!g || g.D.arena || UI.tutStep) return null;
  var ks = ['rain', 'wall', 'last']; for (var i = 0; i < ks.length; i++) { var k = ks[i]; if (g.unlockedSkills[k] && !(SAVE.tut && SAVE.tut['sk_' + k])) return k; }
  return null;
}
function tfTipShow(k) {
  TFV.tip = k ? { k: k, t: 0 } : null;
  ['rain', 'wall', 'last'].forEach(function (q) { var b = document.getElementById('sk_' + q); if (b) b.classList.toggle('tfNew', q === k); });
  var el = $('tut'); if (!el) return;
  if (k) { el.textContent = TFV_TIPS[k]; el.classList.remove('hide'); } else if (!UI.tutStep) el.classList.add('hide');
}
function tfTipDone(k) { if (!SAVE.tut) SAVE.tut = {}; if (SAVE.tut['sk_' + k]) return; SAVE.tut['sk_' + k] = 1; saveNow(); if (TFV.tip && TFV.tip.k === k) tfTipShow(null); }
var tfTutTick0 = tutTick;
tutTick = function (g, dt) {
  tfTutTick0(g, dt);
  if (UI.tutStep) return;
  if (!TFV.tip) { if (!TFV.tipWait) return; TFV.tipWait -= dt; if (TFV.tipWait > 0) return; TFV.tipWait = 0; var k = tfTipNext(g); if (k) tfTipShow(k); return; }
  TFV.tip.t += dt; if (TFV.tip.t > 16) { tfTipShow(null); }
};
// 첫 판 길잡이 5번째(역행)를 거치면 역행 안내는 끝난 것으로
var tfTutGo0 = tutGo;
tutGo = function (n) { tfTutGo0(n); if (n === 6) tfTipDone('rain'); };

// ---------- 4) 우두머리 등장 카드: 처음 만나는 우두머리를 '새로운 적' 카드로(크게, 붉은 띠, 흔들리며 등장) ----------
var tfEnemyCard0 = enemyCard;
enemyCard = function (k) {
  tfEnemyCard0(k);
  var E = ENEMIES[k]; if (!E || !E.boss) return;
  var c = $('modal') && $('modal').querySelector('.ecard'); if (!c) return;
  c.classList.add('tfBoss'); var tg = c.querySelector('.etag'); if (tg) tg.textContent = '우두머리 등장';
  if ($('bOk')) $('bOk').textContent = '맞서기';
  sfx('roar', 0.5); sfx('horn', 0.4); vib([60, 40, 90]);
};

// ---------- 5) 웹 탭 이탈 음소거(앱 전용 __appPause와 같은 일을 웹에서도). 일시 정지 창은 main.js가 엶 ----------
document.addEventListener('visibilitychange', function () {
  try {
    if (document.hidden) { if (MUSIC.audio) MUSIC.audio.pause(); if (AC && AC.state === 'running') AC.suspend(); }
    else if (typeof window.__appResume === 'function') window.__appResume();
  } catch (e) { }
});

// ---------- 6) 판별 기록과 '기록 복사' (저장 키 timeflex.v1 그대로, 칸 plog, phist만 더함) ----------
// plog[판 id] = { n 시도, w 승, l 패, r 마지막 [결과, 난이도, 남은 생명, 최대 생명, 걸린 초, 웨이브, 총 웨이브], b 가장 빠른 승리 초 }
// phist = 최근 판 50개 [판 id, 난이도, 'W'|'L', 남은 생명, 걸린 초, 웨이브, 총 웨이브, 날짜 MMDD]
function tfPlog() { if (!SAVE.plog || typeof SAVE.plog !== 'object') SAVE.plog = {}; return SAVE.plog; }
function tfPhist() { if (!Array.isArray(SAVE.phist)) SAVE.phist = []; return SAVE.phist; }
function tfPrec(id) { var L = tfPlog(); return L[id] || (L[id] = { n: 0, w: 0, l: 0 }); }
// 처음 온 사람이 지도를 거치지 않고 1-1로 바로 가면(portal.js) 장에 들어갈 때 받는 시대 탑(tfGrantEra)을 못 받아 건설 창이 비었음(v1.5~v1.6). 전투 전에 조용히 채움
function tfEnsureEra(mi) {
  var M = MAPS[mi]; if (!M || typeof TF_ERA_TOWERS === 'undefined') return;
  var ch = M.ch || 1, C = fdChapter(ch), list = (C && TF_ERA_TOWERS[C.era]) || [], got = 0;
  list.forEach(function (k) { if (TOWERS[k] && !gcOwns(k) && (TF_START.indexOf(k) >= 0 || ch > 1)) { SAVE.towers[k] = { n: 1, star: 0 }; got = 1; } });
  if (got) saveNow();
}
var tfStartBattle0 = startBattle;
startBattle = function (mi, dk, resume) {
  var M = MAPS[mi];
  try { tfEnsureEra(mi); } catch (e) { }
  if (!resume && M && DIFFS[dk] && !DIFFS[dk].arena) { tfPrec(M.id).n++; saveNow(); }
  tfTipShow(null); TFV.tipWait = 1.6;   // 판 이름 띠가 지나간 뒤 기술 안내
  return tfStartBattle0.apply(this, arguments);
};
function tfLogEnd(g) {
  if (!g || !g.M || !g.D || g.D.arena || !g.over || g.tfLog === g.over) return;
  var r = tfPrec(g.M.id), win = g.over === 1, sec = Math.round(g.t), h = tfPhist(), d = new Date();
  if (g.tfLog === -1 && win) { r.l = Math.max(0, r.l - 1); if (h.length && h[0][0] === g.M.id && h[0][2] === 'L') h.shift(); }   // 이어하기로 이김: 패를 승으로
  if (win) { r.w++; if (!r.b || sec < r.b) r.b = sec; } else r.l++;
  r.r = [win ? 'W' : 'L', g.dk, g.lives, g.maxLives, sec, g.wave, g.N];
  h.unshift([g.M.id, g.dk, win ? 'W' : 'L', g.lives, sec, g.wave, g.N, ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2)]);
  if (h.length > 50) h.length = 50;
  g.tfLog = g.over; saveNow();
}
var tfShowResult0 = showResult;
showResult = function (g) { try { tfLogEnd(g); } catch (e) { } return tfShowResult0.apply(this, arguments); };
function tfLogText() {
  var en = typeof I18N !== 'undefined' && I18N.lang !== 'ko';
  var tr = function (s) { try { var v = en && window.__i18n ? window.__i18n.tr(s) : null; return v == null ? s : v; } catch (e) { return s; } };
  var mmss = function (s) { s = Math.max(0, s | 0); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  var dn = function (dk) { return DIFFS[dk] ? tr(DIFFS[dk].name) : dk; };
  var L = tfPlog(), d = new Date(), out = [];
  out.push((en ? 'TIMEFLEX stats ' : '타임플렉스 기록 ') + VERSION + ' (' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + ')');
  var mid = {}; MAPS.forEach(function (M, i) { mid[M.id] = i; });
  MAPS.forEach(function (M, i) {
    var r = L[M.id]; if (!r || !r.n) return;
    var nm = (M.ch || 1) + '-' + (M.no != null ? M.no : i + 1), q = r.r, last = '';
    if (q) last = q[0] === 'W' ? (en ? 'won ' : '승 ') + dn(q[1]) + (en ? ', lives ' : ', 생명 ') + q[2] + '/' + q[3] + ', ' + mmss(q[4])
      : (en ? 'lost ' : '패 ') + dn(q[1]) + (en ? ', wave ' : ', 웨이브 ') + q[5] + '/' + q[6] + ', ' + mmss(q[4]);
    out.push(nm + ' ' + tr(M.name) + (en ? ': tries ' : ': 시도 ') + r.n + (en ? ', W ' : ', 승 ') + r.w + (en ? ' L ' : ' 패 ') + r.l + (r.b ? (en ? ', best ' : ', 최고 ') + mmss(r.b) : '') + (last ? (en ? ' / last ' : ' / 최근 ') + last : ''));
  });
  var h = tfPhist();
  if (h.length) {
    out.push(en ? '--- recent (newest first)' : '--- 최근 판(새 것부터)');
    h.slice(0, 20).forEach(function (q) { var i = mid[q[0]], M = MAPS[i]; if (!M) return; out.push(q[7].slice(0, 2) + '/' + q[7].slice(2) + ' ' + (M.ch || 1) + '-' + (M.no != null ? M.no : i + 1) + ' ' + dn(q[1]) + ' ' + (q[2] === 'W' ? (en ? 'W lives ' : '승 생명 ') + q[3] : (en ? 'L wave ' : '패 웨이브 ') + q[5] + '/' + q[6]) + ' ' + mmss(q[4])); });
  }
  if (out.length < 2) out.push(en ? '(no stages played yet)' : '(아직 기록이 없습니다)');
  return out.join('\n');
}
function tfCopyText(txt, done) {
  function old() { var ok = false, ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(ta); try { ta.select(); ta.setSelectionRange(0, txt.length); ok = document.execCommand('copy'); } catch (e) { } document.body.removeChild(ta); done(ok); }
  try { if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) { navigator.clipboard.writeText(txt).then(function () { done(true); }, old); return; } } catch (e) { }
  old();
}
function tfLogShow(fromPause) {
  var txt = tfLogText();
  openModal('<div class="pt">기록</div><p class="snote">아래 글을 길게 눌러 모두 고르고 복사하세요.</p><textarea class="tfLogTa" readonly translate="no">' + esc(txt) + '</textarea><button class="xbtn" id="tfLogBack">돌아가기</button>', 'settings');
  var ta = document.querySelector('.tfLogTa'); if (ta) { try { ta.focus(); ta.select(); } catch (e) { } }
  $('tfLogBack').onclick = function () { openSettings(fromPause); };
}
var tfOpenSettings0 = openSettings;
openSettings = function (fromPause) {
  tfOpenSettings0(fromPause);
  var rs = $('sReset'); if (!rs || $('tfLog')) return;
  var b = document.createElement('button'); b.className = 'btn'; b.id = 'tfLog'; b.textContent = '기록 복사';
  rs.parentNode.insertBefore(b, rs);
  b.onclick = function () { sfx('click', 0.4); tfCopyText(tfLogText(), function (ok) { if (ok) toast('기록을 복사했습니다. 메시지 창에 붙여 넣어 보내 주세요', 2600); else tfLogShow(fromPause); }); };
};

// ---------- 7) PC: 키보드 안내(일시 정지 창), 마우스를 따라오는 겨누기 원 ----------
var tfOpenPause0 = openPause;
openPause = function () {
  tfOpenPause0.apply(this, arguments);
  var pb = $('modal') && $('modal').querySelector('.pbtns'); if (!pb || $('tfKeys')) return;
  var p = document.createElement('p'); p.id = 'tfKeys'; p.className = 'tfKeys'; p.textContent = '키보드: Space 다음 웨이브, P 일시 정지, 1 2 3 속도, Q W E 시간 기술, R 필살기';
  pb.parentNode.insertBefore(p, pb.nextSibling);
};
document.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && G && RD.cv && e.target === RD.cv) aimAt(e); }, true);
// 기술을 쓰면 그 기술 안내는 끝
(function () {
  var prev = typeof uiEvent === 'function' ? uiEvent : null;
  if (!prev) return;
  uiEvent = function (g, e) { var r = prev.apply(this, arguments); try { var t = e && e.t; if (t === 'rewind') tfTipDone('rain'); else if (t === 'haste') tfTipDone('wall'); else if (t === 'rift') tfTipDone('last'); } catch (er) { } return r; };
})();
