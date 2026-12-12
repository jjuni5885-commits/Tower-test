// ===== tf_polish.js : v1.28 점검 손질 (그림 파일 없음) =====
// 1) 장애물 소품: 칸마다 같은 크기로 한가운데에 줄지어 서서 판이 모눈종이처럼 보이던 것
//    - 칸 안에서 조금씩 비껴 서고 크기를 달리함(판 id와 칸으로 정해져 같은 판은 늘 같음)
//    - 같은 소품이 왼쪽, 위 이웃과 이어지지 않게 그 테마의 소품 셋(a, b, c) 안에서 섞음
//    - 바위 칸(못 짓는 칸 '#')은 2x2로 모인 곳을 큰 덩어리 하나로 그리고, 나머지도 비껴 세움
//    - 장애물과 바위가 모인 곳 밑 땅을 옅게 물들여(접지 그늘) 한 덩어리 지형으로 읽히게
// 2) 웨이브 단추의 재생 표시: 흰 동그라미 위에 흰 세모라 안 보이던 것을 붉은 세모로
var TF_POL = { on: 1, n: 0, rocks: 0 };
(function () {
  if (typeof document === 'undefined' || typeof rdPrepare !== 'function') return;
  function hz(s, a, b) { var n = (s ^ Math.imul(a + 101, 73856093) ^ Math.imul(b + 307, 19349663)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
  var SC = [0.86, 0.94, 1.02, 1.1];   // 소품 크기 단계(굽는 그림 수를 줄이려고 네 단계만)
  function kindOf(T, th, o) {
    var k = o.ch === 'a' ? T.a : o.ch === 'b' ? T.b : o.ch === 'c' ? T.c : (o.ch === 'e' || o.ch === 'g' || o.ch === 'h') ? T.b : T.c;
    if (th === 'meadow' && o.ch === 'a' && (o.c + o.r) % 3 === 0) k = 'stump';
    return k;
  }
  function vary(g) {
    var M = g.M, th = M.theme, T = THEME[th], v = RD.view, S = v.S, seed = hashStr(M.id || '') | 0;
    if (!T) return;
    var pool = []; [T.a, T.b, T.c].forEach(function (k) { if (k && PROPS[k] && pool.indexOf(k) < 0) pool.push(k); });
    var at = {};
    g.obs.forEach(function (o) {
      if (o.ch === 'C' || o.chest || o.tower || o.w > 1) return;
      var k = kindOf(T, th, o), L = at[(o.c - 1) + ',' + o.r], U = at[o.c + ',' + (o.r - 1)], r1 = hz(seed, o.c, o.r), r2 = hz(seed + 17, o.c, o.r), r3 = hz(seed + 41, o.c, o.r);
      // 왼쪽이나 위와 같은 소품이면 셋 중 다른 것으로(소품이 하나뿐인 테마는 그대로)
      if (pool.length > 1 && (k === L || k === U || r1 < 0.3)) { var c = pool.filter(function (q) { return q !== L && q !== U; }); if (!c.length) c = pool.filter(function (q) { return q !== k; }); if (c.length) k = c[Math.floor(r2 * c.length) % c.length]; }
      at[o.c + ',' + o.r] = k;
      var sc = SC[Math.floor(r3 * SC.length) % SC.length];
      o.spr = propSpr(k, th, S * sc, (o.c * 7 + o.r * 3) % 6);
      o.tfJx = (r2 - 0.5) * 0.2; o.tfJy = (r1 - 0.5) * 0.12;
      TF_POL.n++;
    });
    // 바위 칸: 2x2 덩어리는 크게 하나로
    if (RD.rocks && RD.rocks.length) {
      var R = {}, out = [], used = {};
      RD.rocks.forEach(function (q) { R[Math.floor(q.x) + ',' + Math.floor(q.y - 0.8)] = q; });
      var rk = th === 'snow' ? 'rock' : th === 'canyon' ? 'sandrock' : th === 'dark' ? 'spike' : th === 'volcano' ? 'basalt' : 'bigrock', rs = th === 'canyon' ? 1.0 : 0.6;
      for (var r = 0; r < g.rows; r++) for (var c = 0; c < g.cols; c++) {
        var id = c + ',' + r; if (!R[id] || used[id]) continue;
        var ids = [id, (c + 1) + ',' + r, c + ',' + (r + 1), (c + 1) + ',' + (r + 1)];
        if (ids.every(function (q) { return R[q] && !used[q]; }) && hz(seed + 5, c, r) < 0.85) {
          ids.forEach(function (q) { used[q] = 1; });
          out.push({ x: c + 1 + (hz(seed + 9, c, r) - 0.5) * 0.16, y: r + 1.55, spr: propSpr(rk, th, S * rs * 1.45, (c * 3 + r * 5) % 6) });
          TF_POL.rocks++;
        }
      }
      for (r = 0; r < g.rows; r++) for (c = 0; c < g.cols; c++) {
        id = c + ',' + r; var q0 = R[id]; if (!q0 || used[id]) continue;
        var a1 = hz(seed + 13, c, r), a2 = hz(seed + 29, c, r), s2 = SC[Math.floor(a1 * SC.length) % SC.length];
        out.push({ x: c + 0.5 + (a2 - 0.5) * 0.22, y: r + 0.8 + (a1 - 0.5) * 0.1, spr: s2 === 1.02 ? q0.spr : propSpr(rk, th, S * rs * s2, (c * 3 + r * 5) % 6) });
      }
      RD.rocks = out;
    }
    shade(g, T, v);
  }
  // 장애물, 바위 무리 밑 땅 물들이기: 칸마다 부드러운 둥근 그늘을 겹쳐 무리 전체가 하나로 이어짐
  function shade(g, T, v) {
    var bg = RD.bg; if (!bg || !bg.getContext) return;
    var x = cx2(bg), S = v.S, col = hx(T.shade || '#3a3048'), cells = [];
    g.obs.forEach(function (o) { if (!o.chest && !o.tower && o.ch !== 'C') cells.push([o.x, o.y + 0.08, 0.78]); });
    for (var r = 0; r < g.rows; r++) for (var c = 0; c < g.cols; c++) if (g.kind[r * g.cols + c] === 'rock') cells.push([c + 0.5, r + 0.6, 0.85]);
    if (!cells.length) return;
    var sp = mkC(64, 64), sx = cx2(sp), gr = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.30)'); gr.addColorStop(0.55, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.16)'); gr.addColorStop(1, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0)');
    sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
    x.save(); x.globalCompositeOperation = 'multiply';
    cells.forEach(function (q) { var R = q[2] * S, X = v.ox + q[0] * S, Y = v.oy + q[1] * S; x.drawImage(sp, X - R, Y - R * 0.8, R * 2, R * 1.6); });
    x.restore();
  }
  function hx(s) { s = String(s || '#3a3048').replace('#', ''); if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]; var n = parseInt(s, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  var prep0 = rdPrepare;
  rdPrepare = function (g) {
    var r = prep0.apply(this, arguments);
    if (TF_POL.on && g && g.M && RD.bgKey && RD.tfPolK !== RD.bgKey) { RD.tfPolK = RD.bgKey; try { vary(g); } catch (e) { window.__tfPolE = String(e); } }
    return r;
  };
  var dObs0 = drawObs;
  drawObs = function (x, g, o, S, time) {
    if (!o.tfJx && !o.tfJy) return dObs0.apply(this, arguments);
    var ox = o.x, oy = o.y; o.x += o.tfJx; o.y += o.tfJy;
    try { return dObs0.apply(this, arguments); } finally { o.x = ox; o.y = oy; }
  };
  // 재생 표시(웨이브 단추 동그라미 안): 붉은 세모, 짙은 테두리
  if (typeof icon === 'function') {
    var ic0 = icon, PLAY = {};
    icon = function (name, px) {
      if (name !== 'play') return ic0.apply(this, arguments);
      px = px || 64; if (PLAY[px]) return PLAY[px];
      var c = mkC(px, px), x = cx2(c), m = px / 2, s = px / 64, tp = new Path2D();
      tp.moveTo(m - 10 * s, m - 16 * s); tp.lineTo(m + 17 * s, m); tp.lineTo(m - 10 * s, m + 16 * s); tp.closePath();
      x.lineJoin = 'round'; x.lineCap = 'round';
      x.save(); x.translate(0, 2.5 * s); x.lineWidth = 9 * s; x.strokeStyle = x.fillStyle = 'rgba(120,20,10,0.35)'; x.stroke(tp); x.fill(tp); x.restore();
      x.lineWidth = 9 * s; x.strokeStyle = '#a8281a'; x.stroke(tp);
      var gr = x.createLinearGradient(0, m - 16 * s, 0, m + 16 * s); gr.addColorStop(0, '#ff7a52'); gr.addColorStop(1, '#d8361f');
      x.lineWidth = 4 * s; x.strokeStyle = gr; x.fillStyle = gr; x.stroke(tp); x.fill(tp);
      x.globalAlpha = 0.55; x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(m - 4 * s, m - 7 * s, 4 * s, 2.2 * s, -0.5, 0, 6.2832); x.fill();
      return (PLAY[px] = c.toDataURL());
    };
  }
  window.__tfPol = { st: function () { return { on: TF_POL.on, n: TF_POL.n, rocks: TF_POL.rocks, err: window.__tfPolE || '' }; }, set: function (v) { TF_POL.on = v ? 1 : 0; RD.bgKey = null; RD.tfPolK = null; } };
})();
