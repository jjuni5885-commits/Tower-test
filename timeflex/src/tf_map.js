// ===== tf_map.js : 장 지도를 제미나이 그림으로 (그림 속 구불길 위 정해진 자리에 판 단추) =====
// 자료: tf_map_data.js (TF_MAPBG[장] = {src, w, h, pts?, bon?}, TF_MAPLAY = 기본 단추 자리, 그림 안 0~1 좌표)
// 그림이 없는 장이나 판 수가 7이 아닌 장은 예전 지도(코드 그림)를 그대로 씀
var TF_MAPIMG = {};
function tfMapHas(ch) { return typeof TF_MAPBG !== 'undefined' && !!TF_MAPBG[ch]; }
function tfMapImg(ch) {
  if (!tfMapHas(ch)) return null;
  var m = TF_MAPIMG[ch];
  if (!m) {
    m = TF_MAPIMG[ch] = new Image();
    m.onload = function () { if (UI.scr === 'sMap' && CH.mode === 'map' && CH.ch === ch) { UI.mapDrawn = 0; try { chGoMap(ch); } catch (e) { console.error(e); } } };
    m.src = TF_MAPBG[ch].src;
  }
  return m;
}
function tfMapReady(ch) { var m = tfMapImg(ch); return !!(m && m.complete && m.naturalWidth); }
// 그림을 화면에 꽉 차게(넘치는 쪽은 가운데 기준으로 잘림)
function tfMapFit(ch, W, H) { var s = TF_MAPBG[ch], k = Math.max(W / s.w, H / s.h); return { k: k, ox: (W - s.w * k) / 2, oy: (H - s.h * k) / 2, s: s }; }
function tfMapPt(f, p) { return { x: f.ox + p[0] * f.s.w * f.k, y: f.oy + p[1] * f.s.h * f.k }; }
(function () {
  var L0 = chLayout, M0 = uiChMap, G0 = chGoMap;
  chGoMap = function (ch) { document.body.classList.toggle('tfmap', tfMapHas(ch)); return G0(ch); };
  chLayout = function (ch, W, Hv, top, bot) {
    var L = L0(ch, W, Hv, top, bot);
    if (!tfMapHas(ch) || L.nodes.length !== TF_MAPLAY.nodes.length) return L;
    var s = TF_MAPBG[ch], P = s.pts || TF_MAPLAY.nodes, B = s.bon || TF_MAPLAY.bonus, H = Hv, f = tfMapFit(ch, W, H);
    var y0 = top + 30, y1 = H - bot - 50;   // 위 막대와 아래 단추 줄에 가리지 않게
    L.H = H;
    L.nodes.forEach(function (n, i) { var q = tfMapPt(f, P[i]); n.x = clamp(q.x, 40, W - 40); n.y = clamp(q.y, y0, y1); });
    L.bonus.forEach(function (q) {
      var k = -1; L.nodes.forEach(function (n, i) { if (n.mi === q.after) k = i; });
      var bp = B[String(k)];
      if (bp) { var r = tfMapPt(f, bp); q.x = clamp(r.x, 30, W - 30); q.y = clamp(r.y, y0, y1); }
      else if (k >= 0 && L.nodes[k + 1]) { var a = L.nodes[k], b = L.nodes[k + 1]; q.x = (a.x + b.x) / 2; q.y = (a.y + b.y) / 2 - 36; }
    });
    return L;
  };
  uiChMap = function (c, ch, pts, dpr) {
    if (!tfMapReady(ch)) return M0(c, ch, pts, dpr);   // 그림을 읽는 동안은 예전 지도, 다 읽으면 다시 그림
    var x = c.getContext('2d'), W = c.width, H = c.height, f = tfMapFit(ch, W, H), g;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(TF_MAPIMG[ch], f.ox, f.oy, f.s.w * f.k, f.s.h * f.k);
    // 위아래 막대 밑은 살짝 어둡게(글자와 단추가 잘 보이게)
    g = x.createLinearGradient(0, 0, 0, H * 0.13); g.addColorStop(0, 'rgba(10,8,20,0.42)'); g.addColorStop(1, 'rgba(10,8,20,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H * 0.13);
    g = x.createLinearGradient(0, H, 0, H * 0.84); g.addColorStop(0, 'rgba(10,8,20,0.45)'); g.addColorStop(1, 'rgba(10,8,20,0)'); x.fillStyle = g; x.fillRect(0, H * 0.84, W, H * 0.16);
    // 판 자리 밑 그림자(단추가 땅에 놓인 느낌)
    pts.forEach(function (p) { var px = p[0] * dpr, py = p[1] * dpr + 20 * dpr, rg = x.createRadialGradient(px, py, 0, px, py, 34 * dpr); rg.addColorStop(0, 'rgba(0,0,0,0.32)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(px, py); x.scale(1, 0.42); x.translate(-px, -py); x.fillStyle = rg; x.beginPath(); x.arc(px, py, 34 * dpr, 0, 6.3); x.fill(); x.restore(); });
    return c;
  };
  window.__tfmap = { img: tfMapImg, go: function (c) { UI.mapDrawn = 0; chGoMap(c); } };   // 시험용
  // 첫 화면이 뜬 뒤 천천히 미리 읽어 둠(장 지도를 열 때 바로 보이게)
  if (typeof TF_MAPBG !== 'undefined') setTimeout(function () { var ks = Object.keys(TF_MAPBG); (function step() { var k = ks.shift(); if (!k) return; tfMapImg(+k); setTimeout(step, 250); })(); }, 2500);
})();
