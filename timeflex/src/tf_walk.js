// ===== tf_walk.js : v1.9 적 걷기, 날갯짓 프레임 (팀장 11/30 "빌런들이 움직이는 방향 걷는모습 등이 너무 유치", "익룡은 날개도 안 움직이고") =====
// 자료: tf_walk_data.js TF_WALK[적키] = { f: 앞쪽 3/4 걷기 띠, b: 뒤쪽 3/4 걷기 띠, s: 옆(날갯짓) 띠 }. 띠는 프레임을 가로로 이어 붙인 webp, 모두 오른쪽을 봄
//   만들기: python3 tools/tf_walk.py (원본 ../art_raw/walk/*.jpg 제미나이 시트, 목록은 art_raw/walk/sheets.json)
// 엔진: tf_v18.js tfBossFrames(한 장 그림 + 다리 휘기)보다 먼저 TF_WALK를 봄. 있으면 진짜 걷기 프레임을 씀
//   - 내려오거나 옆으로 갈 때 앞쪽 3/4 모습, 올라갈 때 뒤쪽 3/4 모습. 둘 다 왼쪽으로 가면 좌우 뒤집음(render.js drawEnemy가 vw.flip을 봄)
//   - 그림 4장(디딤, 지남, 디딤, 지남)을 8프레임으로 늘리며 지날 때 몸이 살짝 뜨고 디딜 때 살짝 눌림. 프레임은 간 거리로 넘어가 발이 미끄러지지 않음
//   - 날갯짓(s 띠 3장: 위, 가운데, 아래)은 위 → 가운데 → 아래 → 가운데로 되풀이(날짐승은 시간으로 넘어감)
var TF_WIMG = {};
function tfWalkImg(k, v) {
  var D = typeof TF_WALK !== 'undefined' && TF_WALK[k] && TF_WALK[k][v]; if (!D) return null;
  var key = k + ':' + v, o = TF_WIMG[key];
  if (!o) {
    o = TF_WIMG[key] = new Image();
    o.onload = function () { o.ok = 1; if (typeof tfSprReady === 'function') tfSprReady(k); };
    o.src = D.src;
  }
  return o.ok ? o : null;
}
function tfWalkReady(k) {
  var W = typeof TF_WALK !== 'undefined' && TF_WALK[k]; if (!W) return false;
  for (var v in W) if (!tfWalkImg(k, v)) return false;
  return true;
}
// 띠 한 개 → 프레임 목록. seq = 쓸 그림 번호 차례, lift[i] = 몸 뜸(높이 비율), sq[i] = 눌림
function tfWalkBake(k, v, H, seq, lift, sq) {
  var D = TF_WALK[k][v], im = tfWalkImg(k, v), sc = H / D.h, w = Math.ceil(D.w * sc), h = Math.ceil(D.h * sc), pad = Math.ceil(H * 0.12), fr = [], wh = [];
  seq.forEach(function (si, i) {
    var cw = w + pad * 2, chh = h + pad * 2, c = mkC(cw, chh), x = cx2(c), ax = pad + D.ax * sc, ay = pad + h;
    x.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
    var s = sq ? sq[i] : 0, L = lift ? lift[i] * H : 0;
    x.translate(ax, ay - L); x.scale(1 + s * 0.6, 1 - s);
    x.drawImage(im, si * D.w, 0, D.w, D.h, -D.ax * sc, -h, w, h);
    var cwh = mkC(cw, chh), xw = cx2(cwh); xw.drawImage(c, 0, 0); xw.globalCompositeOperation = 'source-in'; xw.fillStyle = '#ffffff'; xw.fillRect(0, 0, cw, chh);
    fr.push({ c: c, ax: ax, ay: ay }); wh.push({ c: cwh, ax: ax, ay: ay });
  });
  return { fr: fr, wh: wh, flip: 1 };
}
// ---------- v1.9.2 다리 움직임 (팀장 12/2 "동물들은 여전히 종이인형, 다리가 움직이면서 정면으로 걸어오고 커브 돌고 자연스럽게") ----------
//   제미나이 걸음 그림 4장은 다리 차이가 작아서, 그림을 엉덩이 줄에서 나눠 다리 쪽을 두 조각(두 발: 왼쪽, 오른쪽 / 네발: 뒷다리, 앞다리)으로 잘라
//   엉덩이를 축으로 번갈아 앞뒤로 휘고(기울임) 들어 올림. 엉덩이 위 몸통은 그대로 덮어 그려서 이음매가 안 보임. 한 걸음 주기에 12장
//   kind: [엉덩이 높이(위에서 비율), 휨, 앞뒤 길이 변화, 들어 올림, 두 조각 위상 차(주기 비율)]
var TF_LEGK = { front: [0.62, 0.04, 0.08, 0.17, 0.5], walk: [0.64, 0.3, 0.07, 0.16, 0.5], heavy: [0.64, 0.17, 0.04, 0.1, 0.5], gallop: [0.62, 0.4, 0.05, 0.16, 0.38], crawl: [0.55, 0.16, 0.03, 0.08, 0.5] };
function tfLegBake(k, v, H, mode, N, nf) {
  var D = TF_WALK[k][v], im = tfWalkImg(k, v), P = TF_LEGK[mode] || TF_LEGK.walk, sc = H / D.h, w = Math.ceil(D.w * sc), h = Math.ceil(D.h * sc), pad = Math.ceil(H * 0.2), fr = [], wh = [];
  var hy = D.h * P[0], ax = D.ax, back = v === 'b' || v === 'u' ? -1 : 1, quad = mode !== 'front' && (mode === 'gallop' || mode === 'crawl' || mode === 'heavy' && D.w > D.h * 1.15);
  for (var i = 0; i < N; i++) {
    var th = i / N * Math.PI * 2, si = Math.floor(i / N * nf) % nf, cw = w + pad * 2, chh = h + pad * 2, c = mkC(cw, chh), x = cx2(c), ox = pad + ax * sc, oy = pad + h;
    x.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
    var src = function (cl) { x.save(); x.translate(ox, oy); x.scale(sc, sc); x.translate(-ax, -D.h); cl(); x.restore(); };
    // 네발짐승: 앞다리와 뒷다리 사이 배(가운데 좁은 띠)는 움직이지 않게 먼저 깔아서 다리가 벌어질 때 틈이 안 보이게
    if (quad) src(function () { x.beginPath(); x.rect(ax - D.w * 0.09, hy - D.h * 0.04, D.w * 0.18, D.h * 0.3); x.clip(); x.drawImage(im, si * D.w, 0, D.w, D.h, 0, 0, D.w, D.h); });
    // 다리 두 조각: q 0 = 왼쪽(뒷다리), 1 = 오른쪽(앞다리). 뒤에 있는 조각부터
    [0, 1].forEach(function (q) {
      var a = th + Math.PI / 2 + (q ? 0 : P[4] * Math.PI * 2), sw = Math.sin(a), up = Math.max(0, Math.cos(a));   // sw: 앞(+)뒤(-) 휨, up: 발을 앞으로 옮기는 동안 들림
      var shx = P[1] * sw, syy = 1 + P[2] * sw * (quad ? 0 : back) - P[3] * up;
      src(function () {
        x.translate(0, hy); x.transform(1, 0, shx, syy, 0, 0); x.translate(0, -hy);
        x.beginPath(); if (q) x.rect(ax - 1, hy - D.h * 0.04, D.w + 4 - ax, D.h * 0.6); else x.rect(-4, hy - D.h * 0.04, ax + 1 + 4, D.h * 0.6); x.clip();
        x.drawImage(im, si * D.w, 0, D.w, D.h, 0, 0, D.w, D.h);
      });
    });
    // 몸통(엉덩이 위)
    src(function () { x.beginPath(); x.rect(-4, -4, D.w + 8, hy + 4); x.clip(); x.drawImage(im, si * D.w, 0, D.w, D.h, 0, 0, D.w, D.h); });
    var cwh = mkC(cw, chh), xw = cx2(cwh); xw.drawImage(c, 0, 0); xw.globalCompositeOperation = 'source-in'; xw.fillStyle = '#ffffff'; xw.fillRect(0, 0, cw, chh);
    fr.push({ c: c, ax: ox, ay: oy }); wh.push({ c: cwh, ax: ox, ay: oy });
  }
  return { fr: fr, wh: wh, flip: mode === 'front' ? 0 : 1 };
}
function tfWalkFrames(k, S) {
  if (!tfWalkReady(k)) return null;
  var E = ENEMIES[k], B = TF_BOSS[k] || {}, W = TF_WALK[k], vis = enVis(E), H = vis * S * (B.h || 1) * (B.en ? 1 : 0.88) * (W.hk || 1), V = {}, n;
  if (W.s && !W.f) {   // 날갯짓
    // 날개를 내려칠 때 몸이 떠오름(올린 날개 0 → 내린 날개 끝)
    var m = W.s.n, seq = m >= 4 ? [0, 1, 2, 3, 2, 1] : m >= 3 ? [0, 1, 2, 1] : [0, 1], LF = m >= 4 ? [-0.02, 0, 0.025, 0.04] : [-0.02, 0.01, 0.04];
    n = seq.length; V.s = tfWalkBake(k, 's', H, seq, seq.map(function (q) { return LF[q] || 0; }), null);
    V.f = V.b = V.s;
  } else {
    var mode = (typeof TF_WMK !== 'undefined' && TF_WMK[k]) || 'walk', NL = 12;
    if (mode === 'hop' || mode === 'float') mode = 'walk';
    n = NL;
    V.f = tfLegBake(k, 'f', H, mode, NL, W.f.n);
    V.b = W.b ? tfLegBake(k, 'b', H, mode, NL, W.b.n) : V.f;
    // v1.9.3 정면(내려올 때), 뒷모습(올라갈 때) 걸음 그림이 있으면 그것을 씀(좌우로 뒤집지 않음)
    if (W.d) V.d = tfLegBake(k, 'd', H, 'front', NL, W.d.n);
    if (W.u) V.u = tfLegBake(k, 'u', H, 'front', NL, W.u.n);
    V.s = V.f;
  }
  return { fr: V.s.fr, wh: V.s.wh, n: n, h: vis * S, views: V, img: 1, walk: 1, icon: V.f.fr[0] };
}
// ---------- v1.9.1 걸음 몸짓 (팀장 11/30 "움직임이 느껴지지 않고 방향만 바꿔 미끄러지듯 내려와 종이인형 같음") ----------
//   걸음마다: 디딜 때 쿵 눌리고(가로로 퍼짐) 발을 지날 때 튀어 오르며 늘어남, 걸음 따라 몸이 좌우로 흔들리고 가는 쪽으로 숙임
//   네발짐승과 말 탄 적은 한 번 도약에 앞뒤로 들썩(머리 들고 내림), 큰 적은 느리고 묵직하게, 기는 적은 낮게 꿈틀
//   방향을 바꾸면 몸을 한번 움츠렸다 폄. 걸음 길이(칸)가 짧아 발이 바쁘게 움직임. 프레임은 간 거리로 넘어가 발이 미끄러지지 않음
var TF_WMO = {
  gallop: 'sabertooth,nr_wolf,jo_fox,jo_tiger,ro_horse,tr_horse,tk_cav,ca_rider',
  heavy: 'ca_giant,cy_mech,cy_titan,du_mech,eg_pharaoh,eg_sphinx,jo_bulga,mammoth,mammothKing,nr_giant,nr_troll,rhino,ro_eleph,sp_crusher,sp_walker,tk_general',
  crawl: 'eg_scorp,ju_croc',
  hop: 'sp_hopper',
  float: 'wi_ghost'
};
var TF_WMK = {}; Object.keys(TF_WMO).forEach(function (m) { TF_WMO[m].split(',').forEach(function (k) { TF_WMK[k] = m; }); });
//            걸음 길이(칸), 뜀(키 비율), 좌우 흔들(rad), 숙임, 눌림, 앞뒤 들썩
var TF_WMP = { walk: [0.2, 0.05, 0.04, 0.06, 0.07, 0], gallop: [0.34, 0.1, 0, 0.05, 0.08, 0.11], heavy: [0.27, 0.03, 0.04, 0.03, 0.11, 0], crawl: [0.13, 0.012, 0.025, 0, 0.05, 0.03], hop: [0.32, 0.22, 0.02, 0.06, 0.16, 0.06], float: [0.3, 0.05, 0.05, 0.12, 0.02, 0] };
function tfWalkMo(e, fr, time) {
  var m = TF_WMK[e.k] || 'walk', P = TF_WMP[m], n = fr.n, still = e.stunT > 0 || e.frozen;
  var ph = still ? 0 : ((e.d || 0) / (P[0] * 2 * Math.max(0.75, Math.min(1.5, (e.size || 0.6) / 0.6))) + (e.anim || 0)) % 1;
  if (ph < 0) ph += 1;
  var steps = m === 'gallop' || m === 'hop' ? 1 : 2, sp = (ph * steps) % 1, up = Math.sin(sp * Math.PI), hit = Math.pow(1 - up, 4);
  if (m === 'gallop') up = Math.pow(Math.max(0, Math.sin(sp * Math.PI)), 0.7);   // 도약: 오래 떠 있고 짧게 디딤
  if (m === 'hop') up = sp < 0.75 ? Math.sin(sp / 0.75 * Math.PI) : 0;
  if (m === 'float') { up = 0.5 + 0.5 * Math.sin(time * 3 + (e.anim || 0) * 6); hit = 0; }
  // 길 모퉁이를 둥글게 도는 화면 위치: 실제 자리를 늦게 따라가는 점 + 늦게 따라가는 속도 x 늦음(곧은 길에서는 실제 자리와 같음). 방향과 앞, 뒤 모습도 이 속도로
  var TAU = 0.22, dt = e._wl != null ? time - e._wl : -1; e._wl = time;
  if (dt < 0 || dt > 0.3 || e._sx == null) { e._sx = e.x; e._sy = e.y; e._px = e.x; e._py = e.y; e._vx = (e.dirx || 0) * 0.8; e._vy = (e.diry || 0) * 0.8; }
  else if (dt > 0) {
    var kq = 1 - Math.exp(-dt / TAU), vx = (e.x - e._px) / dt, vy = (e.y - e._py) / dt; e._px = e.x; e._py = e.y;
    if (vx * vx + vy * vy > 36) { vx = e._vx; vy = e._vy; e._sx = e.x - e._vx * TAU; e._sy = e.y - e._vy * TAU; }   // 밀려나거나 순간이동: 따라가는 점도 같이 옮김
    e._sx += (e.x - e._sx) * kq; e._sy += (e.y - e._sy) * kq; e._vx += (vx - e._vx) * kq; e._vy += (vy - e._vy) * kq;
  }
  var vl = Math.hypot(e._vx, e._vy), vdx = vl > 0.05 ? e._vx / vl : (e.dirx || 0), vdy = vl > 0.05 ? e._vy / vl : (e.diry || 0);
  e._vdx = vdx; e._vdy = vdy;
  var gx = e._sx + e._vx * TAU - e.x, gy = e._sy + e._vy * TAU - e.y, gl = Math.hypot(gx, gy); if (gl > 0.35) { gx *= 0.35 / gl; gy *= 0.35 / gl; }
  var fc = Math.abs(vdx) > 0.2 ? (vdx < 0 ? -1 : 1) : (e._wf || (e.face < 0 ? -1 : 1)), mvx = Math.abs(vdx) > 0.35 ? 1 : 0;
  if (e._wf !== fc) { if (e._wf != null) e._wt = time; e._wf = fc; }
  var tk = e._wt != null ? Math.max(0, 1 - (time - e._wt) / 0.16) : 0;   // 돌아설 때 움츠림
  var o = { i: Math.floor(ph * n) % n, dy: still ? 0 : up * P[1], rot: 0, sx: 1, sy: 1, ox: 0, oy: 0 };
  // 줄 서듯 겹치지 않게: 적마다 길 가운데에서 옆으로 조금 비켜 걸음(판정 위치는 그대로)
  var lane = ((e.anim || 0) - 0.5) * 0.4;
  o.ox = gx - vdy * lane; o.oy = gy + vdx * lane; o.fc = fc;
  if (!still) {
    o.rot = Math.sin(ph * Math.PI * 2) * P[2] + (mvx ? P[3] * fc : 0) - (m === 'gallop' || m === 'hop' ? Math.cos(sp * Math.PI * 2) * P[5] * fc : Math.sin(sp * Math.PI * 2) * P[5]);
    o.sy = 1 - hit * P[4] + up * P[4] * 0.45; o.sx = 1 + hit * P[4] * 0.75 - up * P[4] * 0.25;
  }
  if (tk > 0) { var q = Math.sin(tk * Math.PI); o.sy *= 1 - 0.14 * q; o.sx *= 1 - 0.22 * q; o.dy += 0.04 * q; }
  // v1.29 옆모습 ↔ 정면 그림이 바뀔 때(tf_spr.js tfSprView): 0.16초 동안 가로로 접혔다 펴짐(그림은 가장 좁을 때 바뀜). 몸을 돌리는 것처럼
  var vk = e._vsT != null ? (time - e._vsT) / 0.16 : 9;
  if (vk >= 0 && vk < 1) { var q3 = Math.sin(vk * Math.PI); o.sx *= 1 - 0.3 * q3; o.sy *= 1 - 0.04 * q3; o.rot *= 1 - q3; }
  return o;
}
// ---------- v1.29 탈것, 배, 날짐승이 가는 쪽으로 몸을 틂 (팀장 12/12 "빌런들 움직임을 좀 더 자연스럽게 더 다듬어봐 디테일하게") ----------
//   옆모습 한 장 그림(전차, 트럭, 배, 비행기, 새, 옆으로 긴 우두머리)은 세로 길을 내려올 때도 옆모습 그대로라 게처럼 옆으로 미끄러져 보였다.
//   진행 방향을 부드럽게 따라가며(모퉁이에서 천천히 돎) 아래로 갈수록 그림을 가로로 조금 줄이고 앞쪽을 아래로 내려 화면 쪽으로 몸을 튼 것처럼 그림.
//   좌우가 바뀔 때는 카드를 뒤집듯 가로로 접었다 펴며 돌아섬(가장 좁을 때 그림을 뒤집음). 판정 위치와 속도는 그대로(그림만)
//   max: 세로로 갈 때 틀어 보이는 각(rad), k: 앞쪽이 내려가는 비율, tau: 방향 따라가는 늦음(초), flip: 돌아서는 시간(초), dip: 앞쪽이 내려가는 최대 길이(칸)
var TF_YAW = { on: true, max: 0.6, k: 0.5, tau: 0.16, flip: 0.22, dip: 0.34 };
function tfYawOk(k, e, rv, fr) {
  if (!TF_YAW.on || rv.top || !fr.img) return false;
  if (e.fly || rv.sea) return true;
  var B = typeof TF_BOSS !== 'undefined' && TF_BOSS[k]; if (!B) return false;
  if (B.mo === 'drive') return true;
  var im = typeof tfBossImg === 'function' ? tfBossImg(k) : null;
  return !!(im && im.width > im.height * 1.15);   // 옆으로 긴 네발 짐승, 거인 그림(매머드 왕 등). 사람 모양 우두머리는 그대로
}
function tfYawMo(e, time, len) {
  var dt = e._yl != null ? time - e._yl : -1; e._yl = time;
  var dx = e.dirx || 0, dy = e.diry || 0;
  if (dt < 0 || dt > 0.3 || e._yx == null) { e._yx = dx; e._yy = dy; }
  else if (dt > 0) { var q = 1 - Math.exp(-dt / TF_YAW.tau); e._yx += (dx - e._yx) * q; e._yy += (dy - e._yy) * q; }
  var L = Math.hypot(e._yx, e._yy) || 1, hx = e._yx / L, hy = e._yy / L;
  if (e._yf == null) e._yf = Math.abs(hx) > 0.12 ? (hx < 0 ? -1 : 1) : (e.face < 0 ? -1 : 1);
  var want = Math.abs(hx) > 0.12 ? (hx < 0 ? -1 : 1) : e._yf, fl = 0;
  if (want !== e._yf && e._yfT == null) { e._yfT = time; e._yfTo = want; }
  if (e._yfT != null) {
    var u = (time - e._yfT) / TF_YAW.flip;
    if (u >= 0.5 && e._yf !== e._yfTo) e._yf = e._yfTo;
    if (u >= 1) e._yfT = null; else fl = Math.sin(Math.max(0, u) * Math.PI);
  }
  var th = Math.atan2(hy, Math.abs(hx)) / (Math.PI / 2) * TF_YAW.max, b = Math.sin(th) * TF_YAW.k;
  if (len > 0 && Math.abs(b) * len > TF_YAW.dip) b = (b < 0 ? -1 : 1) * TF_YAW.dip / len;   // 긴 우두머리 탈것은 덜 기울임
  return { fc: e._yf, a: Math.cos(th) * (1 - 0.58 * fl), b: b * (1 - fl), fl: fl };
}
(function () {
  if (typeof TF_WALK === 'undefined' || typeof enemyFrames !== 'function') return;
  var f0 = enemyFrames;
  enemyFrames = function (k, S) {
    if (TF_WALK[k]) { var key = k + ':' + Math.round(S); if (EN_SPR[key] && EN_SPR[key].walk) return EN_SPR[key]; var w = tfWalkFrames(k, S); if (w) return (EN_SPR[key] = w); }
    return f0(k, S);
  };
  for (var k in TF_WALK) for (var v in TF_WALK[k]) if (v !== 'hk') tfWalkImg(k, v);
})();
// 시험용: 걷기 프레임(앞, 뒤 모습)을 한 장에. __tfwalk.sheet('caveman,sabertooth', 90) → PNG data URL
window.__tfwalk = { sheet: function (keys, S) {
  var rows = []; keys.split(',').forEach(function (k) { var F = tfWalkFrames(k, S || 90); if (F) ['f', 'b'].forEach(function (v) { rows.push(F.views[v].fr); }); });
  var cw = 0, ch = 0; rows.forEach(function (r) { r.forEach(function (f) { cw = Math.max(cw, f.c.width); ch = Math.max(ch, f.c.height); }); });
  var n = Math.max.apply(null, rows.map(function (r) { return r.length; })), c = mkC(cw * n, ch * rows.length), x = cx2(c); x.fillStyle = '#6a8a50'; x.fillRect(0, 0, c.width, c.height);
  rows.forEach(function (r, j) { r.forEach(function (f, i) { x.drawImage(f.c, i * cw + cw / 2 - f.ax, j * ch + ch - 4 - f.ay + (f.c.height - f.c.height)); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(i * cw, j * ch + ch - 4, cw, 1); }); });
  return c.toDataURL();
} };
