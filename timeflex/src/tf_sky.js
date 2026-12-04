// ===== tf_sky.js : v1.16 판마다 시간대와 날씨 (그림만, 전투 규칙은 그대로) =====
// 시간대: 판 번호로 정함. 1, 3, 6 낮 / 2 새벽 / 5, 7 노을. 4번 판(밤 규칙)과 안개, 정전 규칙 판은 원래 연출 그대로 둠
// 날씨: 시대 땅(테마)마다 어울리는 것(눈, 모래바람, 비, 안개)을 3번 판은 약하게, 6번 판은 보통, 7번 판(마지막)은 세게(비는 폭풍)
// 1장 1~3판(처음 5분)은 맑은 낮. 배경(RD.bg)은 판을 준비할 때 한 번만 색 보정하고, 날씨 입자와 번개는 적 위, 체력 막대 아래에 그림
var TF_SKY_TOD = { 1: 'day', 2: 'dawn', 3: 'day', 5: 'dusk', 6: 'day', 7: 'dusk' };
var TF_SKY_WX = {   // 테마 → 날씨 종류
  prim_ice: 'snow', wi_ridge: 'snow', nr_village: 'snow', nr_fjord: 'snow', palace: 'snow',
  eg_dune: 'sand', eg_nile: 'sand', du_sand: 'sand', prim_lava: 'ash', prim_canyon: 'sand',
  ju_jungle: 'rain', tk_bamboo: 'rain', bamboo: 'rain', sa_isle: 'rain', st_beach: 'rain', tr_mud: 'rain', cy_city: 'rain', pogu: 'rain', sa_port: 'rain', st_port: 'rain',
  ca_field: 'rain', ca_keep: 'fog', ro_road: 'rain', ro_arena: 'sand', tk_river: 'fog', hanok: 'rain', sansa: 'fog', prim_forest: 'fog', prim_steppe: 'rain'
};
var TF_SKY_LV = { 3: 1, 6: 2, 7: 3 };   // 판 번호 → 날씨 세기
function tfSkyOf(M) {
  if (!M) return null;
  var id = M.rule && M.rule.id, no = M.no || 1;
  if (id === 'night' || id === 'fog' || id === 'blackout' || M.night) return null;
  if (M.ch === 1 && no <= 3) return { tod: 'day', wx: null, lv: 0 };
  var T = THEME[M.theme], dark = false;
  if (T && T.g && T.g[0]) { var c = parseInt(T.g[0].slice(1), 16); dark = (((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255)) / 3 < 50; }
  var wx = TF_SKY_WX[M.theme] || null, lv = TF_SKY_LV[no] || 0;
  if (M.theme === 'sp_moon') wx = null;
  return { tod: dark ? 'day' : (TF_SKY_TOD[no] || 'day'), wx: lv ? wx : null, lv: lv };
}
(function () {
  if (typeof rdPrepare !== 'function' || typeof document === 'undefined') return;
  var SK = { M: null, s: null, p: [], spl: [], bolt: null, boltT: 0, flash: 0, next: 6 };
  // 시간대 색 보정: [곱하기 위 색, 곱하기 아래 색, 빛 색, 빛 세기]
  var GRADE = {
    dawn: ['#c8b0e2', '#ffeede', '#ffb0c8', 0.24],
    dusk: ['#f2a886', '#ffe2c4', '#ff9a50', 0.2],
    cloud: ['#b8c2d2', '#d4dae4', null, 0],
    storm: ['#8c98b0', '#aab4c6', null, 0]
  };
  function grade(cv, s) {
    if (!cv || !s) return;
    var k = s.tod !== 'day' ? s.tod : null, x = cx2(cv), W = cv.width, H = cv.height;
    var wk = s.wx === 'rain' ? (s.lv >= 3 ? 'storm' : s.lv >= 2 ? 'cloud' : null) : s.wx === 'snow' && s.lv >= 2 ? 'cloud' : null;
    [k, wk].forEach(function (key) {
      var G = key && GRADE[key]; if (!G) return;
      x.save(); x.globalCompositeOperation = 'multiply';
      var gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, G[0]); gr.addColorStop(1, G[1]);
      x.fillStyle = gr; x.fillRect(0, 0, W, H);
      if (G[2]) { x.globalCompositeOperation = 'screen'; var rg = x.createRadialGradient(W * (key === 'dawn' ? 0.15 : 0.85), 0, 0, W * (key === 'dawn' ? 0.15 : 0.85), 0, Math.max(W, H) * 0.9); rg.addColorStop(0, G[2]); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = G[3] / 0.18 * 0.55; x.fillStyle = rg; x.fillRect(0, 0, W, H); }
      x.restore();
    });
    if (s.wx === 'sand') { x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = s.lv >= 3 ? '#e8c890' : '#f4e0b8'; x.fillRect(0, 0, W, H); x.restore(); }
  }
  var _prep = rdPrepare;
  rdPrepare = function (g) {
    var bg0 = RD.bg, r = _prep.apply(this, arguments);
    if (g && g.M !== SK.M) { SK.M = g.M; SK.s = tfSkyOf(g.M); SK.p = []; SK.spl = []; SK.bolt = null; SK.flash = 0; SK.next = 5 + Math.random() * 5; }
    if (RD.bg && RD.bg !== bg0 && SK.s) { try { grade(RD.bg, SK.s); } catch (e) { } }
    return r;
  };
  // 노을과 새벽에는 탑 발밑에 따뜻한 불빛
  if (typeof rtGround === 'function') {
    var _rg = rtGround;
    rtGround = function (x, g, S, time) {
      var r = _rg.apply(this, arguments), s = SK.s;
      if (s && s.tod === 'dusk' && g && g.towers) {
        x.save(); x.globalCompositeOperation = 'lighter'; var gl = glowSpr('#ffb060', 48);
        for (var i = 0; i < g.towers.length; i++) { var t = g.towers[i], R = S * 1.1, X = WX(t.x), Y = WY(t.y) + S * 0.15; x.globalAlpha = 0.22 + 0.04 * Math.sin(time * 2.3 + i); x.drawImage(gl, X - R, Y - R * 0.55, R * 2, R * 1.1); }
        x.restore();
      }
      return r;
    };
  }
  // ---------- 날씨 입자 ----------
  function seed(v, n) {
    SK.p = []; for (var i = 0; i < n; i++) SK.p.push({ x: Math.random() * v.W, y: Math.random() * v.H, z: 0.4 + Math.random() * 0.6, ph: Math.random() * 6.28 });
    SK.W = v.W; SK.H = v.H;
  }
  function boltPath(v) {
    var pts = [], X = v.W * (0.15 + Math.random() * 0.7), Y = 0, end = v.H * (0.35 + Math.random() * 0.3);
    while (Y < end) { pts.push([X, Y]); X += (Math.random() - 0.5) * v.W * 0.06; Y += v.H * (0.03 + Math.random() * 0.05); }
    pts.push([X, end]); return pts;
  }
  function drawWx(x, g, S, time, dt) {
    var s = SK.s; if (!s || !s.wx) return;
    var v = RD.view, low = RD.lowFx, k = s.wx, lv = s.lv, d = v.dpr || 1;
    var N = k === 'rain' ? [0, 70, 120, 190][lv] : k === 'snow' ? [0, 50, 90, 150][lv] : k === 'sand' ? [0, 30, 55, 90][lv] : k === 'ash' ? [0, 30, 50, 80][lv] : 0;
    if (low) N = Math.round(N * 0.45);
    if (SK.W !== v.W || SK.H !== v.H || SK.p.length !== N) seed(v, N);
    dt = Math.min(0.05, dt || 0);
    x.save();
    if (k === 'rain') {
      var wind = lv >= 3 ? 0.32 : 0.16, sp = v.H * (lv >= 3 ? 1.9 : 1.5);
      x.lineCap = 'round'; x.strokeStyle = g.M.theme === 'cy_city' ? '#b8d8ff' : '#dfe8f4';
      for (var i = 0; i < SK.p.length; i++) {
        var p = SK.p[i]; p.y += sp * p.z * dt; p.x += sp * p.z * wind * dt;
        if (p.y > v.H) { if (SK.spl.length < 40 && Math.random() < 0.5) SK.spl.push({ x: p.x, y: v.H * (0.15 + Math.random() * 0.85), t: 0 }); p.y = -Math.random() * v.H * 0.2; p.x = Math.random() * v.W * 1.2 - v.W * 0.2; }
        if (p.x > v.W) p.x -= v.W;
        var L = S * (0.32 + 0.3 * p.z) * (lv >= 3 ? 1.3 : 1);
        x.globalAlpha = 0.28 + 0.3 * p.z; x.lineWidth = Math.max(1, d * (0.8 + p.z * 0.7));
        x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - L * wind, p.y - L); x.stroke();
      }
      // 땅에 튀는 물방울 고리
      x.strokeStyle = '#eef4fa'; x.lineWidth = Math.max(1, d * 0.8);
      for (var j = SK.spl.length - 1; j >= 0; j--) {
        var q = SK.spl[j]; q.t += dt * 3.2; if (q.t >= 1) { SK.spl.splice(j, 1); continue; }
        x.globalAlpha = 0.5 * (1 - q.t); x.beginPath(); x.ellipse(q.x, q.y, S * 0.14 * q.t + 1, S * 0.05 * q.t + 0.5, 0, 0, 6.2832); x.stroke();
      }
      // 폭풍: 번개와 번쩍임
      if (lv >= 3) {
        SK.next -= dt;
        if (SK.next <= 0) { SK.bolt = boltPath(v); SK.boltT = 0.28; SK.flash = 0.5; SK.next = 7 + Math.random() * 8; if (typeof sfx === 'function') sfx('boomBig', 0.12); }
        if (SK.flash > 0) { if (typeof fxScreenOk !== 'function' || fxScreenOk()) { x.globalAlpha = SK.flash * 0.5; x.fillStyle = '#eef2ff'; x.fillRect(0, 0, v.W, v.H); } SK.flash = Math.max(0, SK.flash - dt * 2.2); }
        if (SK.bolt && SK.boltT > 0) {
          SK.boltT -= dt; var B = SK.bolt; x.globalAlpha = Math.min(1, SK.boltT / 0.12);
          x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#a8c0ff'; x.lineWidth = Math.max(3, d * 6); x.beginPath(); B.forEach(function (pt, n) { if (n) x.lineTo(pt[0], pt[1]); else x.moveTo(pt[0], pt[1]); }); x.stroke();
          x.globalCompositeOperation = 'source-over'; x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(1, d * 2); x.stroke();
        }
      }
    } else if (k === 'snow') {
      var gl = glowSpr('#ffffff', 16), wn = lv >= 3 ? 0.5 : 0.12;
      for (var a = 0; a < SK.p.length; a++) {
        var f = SK.p[a]; f.y += v.H * 0.12 * (0.5 + f.z) * dt * (lv >= 3 ? 1.6 : 1); f.x += (Math.sin(time * 1.2 + f.ph) * 0.06 + wn * 0.3) * v.W * 0.1 * dt * 3;
        if (f.y > v.H + 10) { f.y = -10; f.x = Math.random() * v.W; } if (f.x > v.W + 10) f.x = -10;
        var r = S * (0.05 + 0.07 * f.z); x.globalAlpha = 0.55 + 0.4 * f.z; x.drawImage(gl, f.x - r * 1.6, f.y - r * 1.6, r * 3.2, r * 3.2);
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(f.x, f.y, r * 0.55, 0, 6.2832); x.fill();
      }
      if (lv >= 3) { x.globalAlpha = 0.12; x.fillStyle = '#eef4ff'; x.fillRect(0, 0, v.W, v.H); }
    } else if (k === 'sand' || k === 'ash') {
      var sand = k === 'sand', col = sand ? '#fff0cc' : '#8a7a70', sp2 = v.W * (lv >= 3 ? 0.5 : 0.28);
      // 옅은 먼지 띠(크게 흐르는 안개)
      var soft = softSpr(sand ? '#f0d8a8' : '#9a8a80', 48);
      for (var b = 0; b < 4; b++) { var bx = ((time * sp2 * 0.25 + b * v.W * 0.45) % (v.W * 1.6)) - v.W * 0.4, by = v.H * (0.15 + b * 0.24) + Math.sin(time * 0.4 + b) * S * 0.4; x.globalAlpha = (sand ? 0.24 : 0.14) * (0.6 + lv * 0.3); x.drawImage(soft, bx, by - S * 1.5, v.W * 0.7, S * 3); }
      if (sand) { x.globalAlpha = 0.05 * lv + 0.03 * Math.sin(time * 0.7); x.fillStyle = '#f0c888'; x.fillRect(0, 0, v.W, v.H); }
      x.lineCap = 'round'; x.strokeStyle = col;
      for (var c = 0; c < SK.p.length; c++) {
        var o = SK.p[c];
        if (sand) { o.x += sp2 * o.z * dt; o.y += Math.sin(time * 2 + o.ph) * S * 0.2 * dt; if (o.x > v.W + 20) { o.x = -20; o.y = Math.random() * v.H; } x.globalAlpha = 0.35 + 0.45 * o.z; x.lineWidth = Math.max(1.5, d * (1.2 + 1.2 * o.z)); x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(o.x - S * (0.4 + 0.6 * o.z), o.y + S * 0.04); x.stroke(); }
        else { o.y += v.H * 0.05 * o.z * dt; o.x += Math.sin(time + o.ph) * S * 0.3 * dt; if (o.y > v.H + 10) { o.y = -10; o.x = Math.random() * v.W; } x.globalAlpha = 0.5 * o.z; x.fillStyle = o.ph > 3 ? '#5a4a44' : '#ffb070'; x.beginPath(); x.arc(o.x, o.y, Math.max(1, S * 0.03 * (0.5 + o.z)), 0, 6.2832); x.fill(); }
      }
    } else if (k === 'fog') {
      var fs = softSpr('#f4f6fa', 64);
      for (var e = 0; e < 3 + lv * 2; e++) {
        var fx = ((time * S * (0.12 + e * 0.03) + e * v.W * 0.37) % (v.W * 1.8)) - v.W * 0.5, fy = v.H * ((e * 0.21 + 0.08) % 1);
        x.globalAlpha = 0.12 + 0.05 * lv; x.drawImage(fs, fx, fy - S * 1.6, v.W * 0.8, S * 3.2);
      }
    }
    x.restore();
  }
  if (typeof ruRuleOver === 'function') {
    var _ro = ruRuleOver;
    ruRuleOver = function (x, g, S, time, dt, rdt) {
      var r = _ro.apply(this, arguments);
      try { drawWx(x, g, S, time, rdt == null ? dt : rdt); } catch (er) { }
      return r;
    };
  }
  // v1.18 갈림길 판: 시작할 때 한 번 안내
  if (typeof startBattle === 'function') {
    var _sb = startBattle;
    startBattle = function (mi, dk, resume) {
      var r = _sb.apply(this, arguments), M = MAPS[mi];
      if (M && M.fork && !resume) setTimeout(function () { if (G && G.M === M && typeof toast === 'function') toast(M.fork === 'FS' ? '지름길: 곧은 길로 온 적이 먼저 닿아요. 갈라지는 곳을 지키세요' : '갈림길: 적이 두 길로 나뉘어 와요. 가운데에서 두 길을 함께 지키세요', 4200); }, 6500);
      return r;
    };
  }
  window.__tfSky = { of: function (mi) { return tfSkyOf(MAPS[mi]); }, cur: function () { return SK.s; } };   // 시험용
})();
