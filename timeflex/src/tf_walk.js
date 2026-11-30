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
function tfWalkFrames(k, S) {
  if (!tfWalkReady(k)) return null;
  var E = ENEMIES[k], B = TF_BOSS[k] || {}, W = TF_WALK[k], vis = enVis(E), H = vis * S * (B.h || 1) * (B.en ? 1 : 0.88) * (W.hk || 1), V = {}, n;
  if (W.s && !W.f) {   // 날갯짓
    // 날개를 내려칠 때 몸이 떠오름(올린 날개 0 → 내린 날개 끝)
    var m = W.s.n, seq = m >= 4 ? [0, 1, 2, 3, 2, 1] : m >= 3 ? [0, 1, 2, 1] : [0, 1], LF = m >= 4 ? [-0.02, 0, 0.025, 0.04] : [-0.02, 0.01, 0.04];
    n = seq.length; V.s = tfWalkBake(k, 's', H, seq, seq.map(function (q) { return LF[q] || 0; }), null);
    V.f = V.b = V.s;
  } else {
    var nf = W.f.n, seq2 = [], lift = [], sq = [], heavy = B.mo === 'heavy';
    for (var i = 0; i < nf * 2; i++) { var p = i / (nf * 2), st = 0.5 - 0.5 * Math.cos(p * Math.PI * 4); seq2.push(Math.floor(i / 2)); lift.push(0); sq.push(0); }   // v1.9.1 뜀, 눌림, 기울임은 tfWalkMo가 그릴 때 걸음마다
    n = seq2.length;
    V.f = tfWalkBake(k, 'f', H, seq2, lift, sq);
    V.b = W.b ? tfWalkBake(k, 'b', H, seq2, lift, sq) : V.f;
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
var TF_WMP = { walk: [0.2, 0.075, 0.075, 0.09, 0.09, 0], gallop: [0.34, 0.1, 0, 0.05, 0.08, 0.11], heavy: [0.27, 0.03, 0.04, 0.03, 0.11, 0], crawl: [0.13, 0.012, 0.025, 0, 0.05, 0.03], hop: [0.32, 0.22, 0.02, 0.06, 0.16, 0.06], float: [0.3, 0.05, 0.05, 0.12, 0.02, 0] };
function tfWalkMo(e, fr, time) {
  var m = TF_WMK[e.k] || 'walk', P = TF_WMP[m], n = fr.n, still = e.stunT > 0 || e.frozen;
  var ph = still ? 0 : ((e.d || 0) / (P[0] * 2 * Math.max(0.75, Math.min(1.5, (e.size || 0.6) / 0.6))) + (e.anim || 0)) % 1;
  if (ph < 0) ph += 1;
  var steps = m === 'gallop' || m === 'hop' ? 1 : 2, sp = (ph * steps) % 1, up = Math.sin(sp * Math.PI), hit = Math.pow(1 - up, 4);
  if (m === 'gallop') up = Math.pow(Math.max(0, Math.sin(sp * Math.PI)), 0.7);   // 도약: 오래 떠 있고 짧게 디딤
  if (m === 'hop') up = sp < 0.75 ? Math.sin(sp / 0.75 * Math.PI) : 0;
  if (m === 'float') { up = 0.5 + 0.5 * Math.sin(time * 3 + (e.anim || 0) * 6); hit = 0; }
  var fc = e.face < 0 ? -1 : 1, mvx = Math.abs(e.dirx || 0) > 0.35 ? 1 : 0;
  if (e._wf !== fc) { if (e._wf != null) e._wt = time; e._wf = fc; }
  var tk = e._wt != null ? Math.max(0, 1 - (time - e._wt) / 0.16) : 0;   // 돌아설 때 움츠림
  var o = { i: Math.floor(ph * n) % n, dy: still ? 0 : up * P[1], rot: 0, sx: 1, sy: 1, ox: 0, oy: 0 };
  // 줄 서듯 겹치지 않게: 적마다 길 가운데에서 옆으로 조금 비켜 걸음(모퉁이에서는 부드럽게 옮겨 감, 판정 위치는 그대로)
  var lane = ((e.anim || 0) - 0.5) * 0.36, tx = -(e.diry || 0) * lane, ty = (e.dirx || 0) * lane, dt = e._wl != null ? Math.min(0.1, Math.max(0, time - e._wl)) : 1;
  e._wl = time; if (e._ox == null || dt >= 1) { e._ox = tx; e._oy = ty; } else { var kk = Math.min(1, dt * 5); e._ox += (tx - e._ox) * kk; e._oy += (ty - e._oy) * kk; }
  o.ox = e._ox; o.oy = e._oy;
  if (!still) {
    o.rot = Math.sin(ph * Math.PI * 2) * P[2] + (mvx ? P[3] * fc : 0) - (m === 'gallop' || m === 'hop' ? Math.cos(sp * Math.PI * 2) * P[5] * fc : Math.sin(sp * Math.PI * 2) * P[5]);
    o.sy = 1 - hit * P[4] + up * P[4] * 0.45; o.sx = 1 + hit * P[4] * 0.75 - up * P[4] * 0.25;
  }
  if (tk > 0) { var q = Math.sin(tk * Math.PI); o.sy *= 1 - 0.14 * q; o.sx *= 1 - 0.22 * q; o.dy += 0.04 * q; }
  return o;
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
