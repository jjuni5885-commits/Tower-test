// ===== tf_obmark.js : v1.30.1 부술 수 있는 장애물 표시 (그림 파일 없음) =====
// 부술 수 있는 장애물(g.obs)과 못 부수는 바위 칸('#'), 가장자리 장식이 시대마다 같은 소품 그림을 함께 써서
// 화면만 보고는 무엇을 부술 수 있는지 알 수 없던 것.
// - 부술 수 있는 것에만 밑동 오른쪽 앞에 금화 표시(금화가 많이 나올수록 조금 큼), 몇 초마다 한 번 반짝
// - PC: 마우스를 올리면 금빛 테두리, 밝아짐, 금화가 커지며 손가락 커서. 못 부수는 것에는 반응 없음
// - 못 부수는 바위 칸 소품은 채도를 조금 빼고 살짝 어둡게 해 배경 쪽으로 물러나게
// 끄기: __tfObm.set(0), 바위만: __tfObm.rock(0)
var TF_OBM = { on: 1, hov: null };
(function () {
  if (typeof document === 'undefined' || typeof drawObs !== 'function' || typeof coinSpr !== 'function') return;
  var BADGE = {};
  // 금화 표시 그림: 금화 한 닢(금화 튀는 연출과 같은 그림) + 흰 테두리(어두운 땅) + 짙은 테두리(밝은 땅) + 땅 그림자. 기준점은 그림자 가운데
  function badge(r) {
    r = Math.max(3, Math.round(r)); if (BADGE[r]) return BADGE[r];
    var R = r + Math.max(1.2, r * 0.22) + 1, sh = r * 1.1, w = Math.ceil(Math.max(R, sh) * 2 + 4), h = Math.ceil(R * 2 + r * 0.6 + 4), c = mkC(w, h), x = cx2(c), m = w / 2, cy = 2 + R, by = cy + r * 0.55;
    x.fillStyle = 'rgba(40,20,10,0.32)'; x.beginPath(); x.ellipse(m, by, sh, r * 0.4, 0, 0, 6.2832); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.arc(m, cy, R, 0, 6.2832); x.fill();
    x.fillStyle = '#4a2408'; x.beginPath(); x.arc(m, cy, r + 1, 0, 6.2832); x.fill();
    var cs = coinSpr(r * 2); x.drawImage(cs, m - cs.width / 2, cy - cs.width / 2);
    return (BADGE[r] = { c: c, ax: m, ay: by, r: r, cy: cy });
  }
  var STAR = {};
  function star(px) {
    px = Math.max(8, Math.round(px)); if (STAR[px]) return STAR[px];
    var c = mkC(px, px), x = cx2(c), m = px / 2;
    x.fillStyle = '#ffffff'; x.beginPath();
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 - Math.PI / 2, R = i % 2 ? m * 0.2 : m; x.lineTo(m + Math.cos(a) * R, m + Math.sin(a) * R); }
    x.closePath(); x.fill();
    return (STAR[px] = c);
  }
  // 금화가 많이 나오는 것일수록 금화 표시가 조금 큼(여러 닢 무더기는 장애물이 많은 판에서 어지러워 한 닢만)
  function kOf(o) { return o.w > 1 || o.chest ? 1.2 : o.gold >= 60 ? 1.1 : o.gold >= 30 ? 1 : 0.9; }
  // 장애물 그림이 실제로 그려진 자리(tf_polish가 칸 안에서 비껴 세운 만큼 더함)
  function at(o) { return { X: WX(o.x + (o.tfJx || 0)), Y: WY(o.y + (o.tfJy || 0) + (o.w > 1 ? 0.45 : 0.3)) }; }
  function mark(x, g, o, S, time) {
    var p = at(o), bb = o.spr && !o.spr.empty ? fxBodyBox(o.spr) : null, big = o.w > 1, hov = TF_OBM.hov === o;
    var r = Math.max(3.8 * (RD.view.dpr || 1), S * 0.14 * kOf(o)), pl = badge(r);
    var rx = bb ? bb.cx + bb.w / 2 : S * 0.3, lim = S * (big ? 0.85 : 0.4), bx = p.X + Math.min(rx, lim) - pl.r * 0.55, byy = p.Y + Math.min(bb ? bb.cy + bb.h / 2 : 0, S * 0.08) + pl.r * 0.15;
    var ph = (time * 0.32 + o.id * 0.618) % 1, gl = ph < 0.14 ? Math.sin(ph / 0.14 * Math.PI) : 0, k = hov ? 1.22 : 1;
    if (k !== 1) { x.save(); x.translate(bx, byy); x.scale(k, k); x.drawImage(pl.c, -pl.ax, -pl.ay); x.restore(); }
    else x.drawImage(pl.c, bx - pl.ax, byy - pl.ay);
    if (hov) gl = Math.max(gl, 0.55 + 0.25 * Math.sin(time * 6));
    if (gl > 0.02) {
      var tx = bx, ty = byy + (pl.cy - pl.ay) * k, sp = star(pl.r * 3.2), ss = pl.r * (2.2 + gl * 1.4) * k;
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = gl * 0.75; x.drawImage(glowSpr('#ffd84a', 32), tx - ss * 0.8, ty - ss * 0.8, ss * 1.6, ss * 1.6);
      x.globalAlpha = gl; x.translate(tx - pl.r * 0.3, ty - pl.r * 0.35); x.rotate(ph * 2); x.drawImage(sp, -ss / 2, -ss / 2, ss, ss); x.restore();
    }
  }
  // 그림 둘레 테두리(마우스 올림 표시): 그림을 사방으로 조금씩 밀어 찍은 뒤 한 색으로 칠함. 그림마다 한 번만 만듦
  function olSpr(s, wpx) {
    if (s.tfOl && s.tfOl.w === wpx) return s.tfOl;
    var p = Math.ceil(wpx) + 1, c = mkC(s.c.width + p * 2, s.c.height + p * 2), x = cx2(c);
    for (var i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; x.drawImage(s.c, p + Math.cos(a) * wpx, p + Math.sin(a) * wpx); }
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffe066'; x.fillRect(0, 0, c.width, c.height);
    return (s.tfOl = { c: c, ax: s.ax + p, ay: s.ay + p, w: wpx });
  }
  var d0 = drawObs;
  drawObs = function (x, g, o, S, time) {
    var hov = TF_OBM.on && TF_OBM.hov === o, sp = o.spr && !o.spr.empty ? o.spr : null;
    if (hov && sp) { var p = at(o), ol = olSpr(sp, Math.max(2, Math.round(S * 0.06))); x.save(); x.globalAlpha = 0.8 + 0.2 * Math.sin(time * 7); x.drawImage(ol.c, p.X - ol.ax, p.Y - ol.ay); x.restore(); }
    var res = d0.apply(this, arguments);
    if (hov && sp) { var q = at(o); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.16; drawSpr(x, sp, q.X, q.Y); x.restore(); }
    if (TF_OBM.on && o.alive) mark(x, g, o, S, time);
    return res;
  };
  // 못 부수는 바위 칸 소품: 채도를 조금 빼고 살짝 어둡게(배경 쪽으로 물러남). 그림마다 한 번만 만듦
  function dull(s) {
    if (!s || s.empty || !s.c) return s; var dk = TF_OBM.sat + ':' + TF_OBM.dim; if (s.tfDull && s.tfDullK === dk) return s.tfDull;
    var c = mkC(s.c.width, s.c.height), x = cx2(c); x.drawImage(s.c, 0, 0);
    try {
      var im = x.getImageData(0, 0, c.width, c.height), d = im.data, k = TF_OBM.sat, b = TF_OBM.dim;
      for (var i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; var L = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; d[i] = (L + (d[i] - L) * k) * b; d[i + 1] = (L + (d[i + 1] - L) * k) * b; d[i + 2] = (L + (d[i + 2] - L) * k) * b; }
      x.putImageData(im, 0, 0);
    } catch (e) { return s; }
    var o = {}; for (var q in s) if (q !== 'tfOl' && q !== 'tfDull' && q !== 'tfDullK' && q !== 'fbb') o[q] = s[q]; o.c = c; s.tfDull = o; s.tfDullK = dk;
    return o;
  }
  TF_OBM.sat = 0.72; TF_OBM.dim = 0.9; TF_OBM.rock = 1;
  if (typeof rdPrepare === 'function') {
    var prep0 = rdPrepare;
    rdPrepare = function (g) {
      var k0 = RD.bgKey, r = prep0.apply(this, arguments);
      if (TF_OBM.on && TF_OBM.rock && RD.bgKey !== k0 && RD.rocks) RD.rocks.forEach(function (q) { q.spr = dull(q.spr); });
      return r;
    };
  }
  // PC 마우스: 부술 수 있는 장애물 위에서만 밝아지고 손가락 커서
  function obAt(g, wx, wy) {
    if (!g || !g.obs || !g.obsAt) return null;
    var c = Math.floor(wx), r = Math.floor(wy); if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return null;
    var i = g.obsAt[r * g.cols + c], o = i >= 0 ? g.obs[i] : null;
    return o && o.alive ? o : null;
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !RD.cv) return;
    var g = typeof G !== 'undefined' ? G : null, o = null;
    if (TF_OBM.on && g && e.target === RD.cv && !UIS.aim) { var w = evWorld(e); o = obAt(g, w.x, w.y); }
    if (o !== TF_OBM.hov) { TF_OBM.hov = o; RD.cv.style.cursor = o ? 'pointer' : ''; }
  }, true);
  window.__tfObm = { set: function (v) { TF_OBM.on = v ? 1 : 0; TF_OBM.hov = null; RD.bgKey = null; RD.tfPolK = null; }, rock: function (v, sat, dim) { TF_OBM.rock = v ? 1 : 0; if (sat) TF_OBM.sat = sat; if (dim) TF_OBM.dim = dim; RD.bgKey = null; RD.tfPolK = null; }, hov: function (i) { var g = G; TF_OBM.hov = g && g.obs[i] || null; } };
})();
