// ===== tf_twread.js : v1.23 탑이 작은 칸에서도 확실히 달라 보이게 (그림 파일 없이 코드만) =====
// 제미나이와 합의한 다섯 가지
// 1) 크기 등급: 가벼운 탑, 보통 탑, 큰 공성 탑을 1.05, 1.15, 1.28배로. info.k를 같이 키워 무기 자리, 탄 나오는 자리도 맞음
// 2) 또렷함: 굽은 그림에 탑마다 한 번 색 보정(강조색 채도 +22%, 대비 +8%)과 가벼운 날 세우기(작게 줄인 그림의 흐림을 걷어 냄)
// 3) 테두리: 시대 탑 실루엣 테두리를 화면에서 1.7px 이상으로(art_tower3.js t3Make)
// 4) 발밑 그림자: 받침 아래 짙은 접지 그림자 한 겹
// 5) 쏠 때 반동: 시대 탑도 무게에 따라 눌렸다 튀고, 큰 탑은 포구에서 번쩍
var TF_TW_TIER = {
  sling: 1.05, totem: 1.05, bonfire: 1.05, brazier: 1.05, hourglass: 1.05, runestone: 1.05, sniper: 1.05,
  spear: 1.15, obelisk: 1.15, repeater: 1.15, winterhorn: 1.15, crossbow: 1.15, jangseung: 1.15, shrine: 1.15, barracks: 1.15,
  gatling: 1.15, flak: 1.15, sam: 1.15, laser: 1.15, tesla: 1.15, plasma: 1.15, rocket: 1.15,
  chariot: 1.28, scorpio: 1.28, onager: 1.28, firecart: 1.28, trebuchet: 1.28, fort: 1.28, galleon: 1.28, singijeon: 1.28, turtle: 1.28,
  warship: 1.28, airbase: 1.28, mortar: 1.28, mlrs: 1.28, railgun: 1.28, orbital: 1.28
};
// 쏠 때 반동 세기(render.js KICK). 빔, 기운을 내는 탑은 잔잔히
var TF_TW_KICK = { sling: 0.6, spear: 0.75, totem: 0.3, bonfire: 0.3, brazier: 0.3, hourglass: 0.25, runestone: 0.3, obelisk: 0.3, winterhorn: 0.45, jangseung: 0.3, shrine: 0.3, laser: 0.25, tesla: 0.3, plasma: 0.5,
  repeater: 0.7, crossbow: 0.8, gatling: 0.45, flak: 0.8, sam: 0.8, rocket: 0.9, sniper: 0.9, barracks: 0.3,
  chariot: 0.8, scorpio: 1.1, onager: 1.25, firecart: 1.0, trebuchet: 1.25, fort: 1.15, galleon: 1.1, singijeon: 1.0, turtle: 1.0, warship: 1.1, airbase: 0.4, mortar: 1.3, mlrs: 1.1, railgun: 1.3, orbital: 0.6 };
var TF_TW_FLASH = { scorpio: 1, onager: 1, trebuchet: 1, fort: 1, galleon: 1, turtle: 1, warship: 1, mortar: 1, mlrs: 1, railgun: 1, flak: 1, rocket: 1, sniper: 1, firecart: 1, singijeon: 1, sam: 1 };
var TF_TW_FLC = { railgun: '#7af0ff', sam: '#ffe9b0', rocket: '#ffd08a' };
var TF_TWR = { on: true, n: 0, ms: 0 };
// 굽은 그림 한 장에 한 번: 채도, 대비, 날 세우기. 반투명(그림자, 빛)은 건드리지 않음
function tfTwGrade(c, sharp) {
  if (!c || c._tg || !c.width || !c.height) return; c._tg = 1;
  var t0 = performance.now();
  try {
    var x = cx2(c), w = c.width, h = c.height, im = x.getImageData(0, 0, w, h), d = im.data, n = w * h, o = new Uint8ClampedArray(d), SAT = 1.22, CON = 1.08;
    for (var i = 0; i < n; i++) {
      var p = i * 4; if (d[p + 3] < 200) continue;
      var r = d[p], g = d[p + 1], b = d[p + 2];
      if (sharp) {   // 위아래 좌우 넷과 비교해 날 세우기(가장자리 픽셀은 그대로)
        var px = i % w, py = (i / w) | 0;
        if (px > 0 && py > 0 && px < w - 1 && py < h - 1) {
          var pl = p - 4, pr = p + 4, pu = p - w * 4, pd = p + w * 4;
          if (o[pl + 3] > 200 && o[pr + 3] > 200 && o[pu + 3] > 200 && o[pd + 3] > 200) {
            r += sharp * (4 * o[p] - o[pl] - o[pr] - o[pu] - o[pd]) / 4;
            g += sharp * (4 * o[p + 1] - o[pl + 1] - o[pr + 1] - o[pu + 1] - o[pd + 1]) / 4;
            b += sharp * (4 * o[p + 2] - o[pl + 2] - o[pr + 2] - o[pu + 2] - o[pd + 2]) / 4;
          }
        }
      }
      var L = 0.299 * r + 0.587 * g + 0.114 * b, mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx - mn;
      // 강조색(채도 있는 색)은 더 살리고, 무채색(흰 받침, 회색 돌)은 거의 그대로
      var k = 1 + (SAT - 1) * Math.min(1, s / 60);
      r = L + (r - L) * k; g = L + (g - L) * k; b = L + (b - L) * k;
      d[p] = (r - 128) * CON + 128; d[p + 1] = (g - 128) * CON + 128; d[p + 2] = (b - 128) * CON + 128;
    }
    x.putImageData(im, 0, 0);
  } catch (e) { }
  TF_TWR.n++; TF_TWR.ms += performance.now() - t0;
}
// 발밑 짙은 접지 그림자: 뒤 그림 맨 아래 깔기(받침이 바닥에 붙어 보이게)
function tfTwContact(s, rx) {
  if (!s || s.empty || !s.c || s.c._ct) return; s.c._ct = 1;
  try {
    var c = mkC(s.c.width, s.c.height), x = cx2(c);
    x.save(); x.translate(s.ax, s.ay + rx * 0.02); x.scale(1, 0.36);
    var g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(28,12,40,0.55)'); g.addColorStop(0.55, 'rgba(28,12,40,0.32)'); g.addColorStop(1, 'rgba(28,12,40,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
    x.drawImage(s.c, 0, 0);
    var y = cx2(s.c); y.clearRect(0, 0, s.c.width, s.c.height); y.drawImage(c, 0, 0);
  } catch (e) { }
}
(function () {
  if (typeof towerSpr !== 'function') return;
  var _ts = towerSpr, MEM = {}, depth = 0, noTier = 0;
  for (var k in TF_TW_KICK) if (typeof KICK !== 'undefined' && KICK[k] == null) KICK[k] = TF_TW_KICK[k];
  towerSpr = function (type, L, B, S) {
    var tr = TF_TWR.on && !noTier && !depth ? TF_TW_TIER[type] || 1 : 1;
    if (tr === 1 && (!TF_TWR.on || depth)) return _ts.apply(this, arguments);
    depth++;
    try {
      var S2 = S * tr, info = _ts(type, L, B, S2);
      if (!info || !info.back) return info;
      if (!info._tg) {   // 원래 그림에 한 번만 보정
        info._tg = 1; var sh = S2 < 70 ? 0.55 : 0.35;
        if (TW_EXT[type]) tfTwContact(info.back, S2 * (info.k || 1) * 0.46);
        tfTwGrade(info.back.c, sh); tfTwGrade(info.front && info.front.c, sh);
        if (info.p) for (var q in info.p) { var pp = info.p[q]; if (pp && pp.c) tfTwGrade(pp.c, sh); }
      }
      if (tr === 1) return info;
      var key = type + L + ':' + B + ':' + Math.round(S2) + ':' + tr, m = MEM[key];
      if (m && m.src === info) return m.v;
      var v = {}; for (var f in info) v[f] = info[f]; v.k = (info.k || 1) * tr;
      if (typeof info.muzzle === 'function') v.muzzle = function () { return info.muzzle.apply(info, arguments); };
      MEM[key] = { src: info, v: v };
      return v;
    } finally { depth--; }
  };
  if (typeof towerIcon === 'function') { var _ti = towerIcon; towerIcon = function () { noTier++; try { return _ti.apply(this, arguments); } finally { noTier--; } }; }
  if (typeof twSkinReset === 'function') { var _sr = twSkinReset; twSkinReset = function () { MEM = {}; return _sr.apply(this, arguments); }; }
  // 큰 탑 포구 번쩍임: 쏘는 순간 0.12초 동안 포구 자리에 밝은 빛
  if (typeof rtTowerBody === 'function') {
    var _rb = rtTowerBody;
    rtTowerBody = function (x, g, t, S, time, rq) {
      var r = _rb.apply(this, arguments);
      try {
        if (TF_TW_FLASH[t.k] && t.f0 && t.fireT > 0) {
          var fu = 1 - t.fireT / t.f0;
          if (fu < 0.35) {
            var info = towerSpr(t.k, t.lvl, t.br, S), kk = info.k || 1, Sp = S * kk, m = (info.mounts && info.mounts[0]) || [0, -0.8], X = WX(t.x), Y = WY(t.y + 0.3);
            var mx = X + m[0] * Sp, my = Y + m[1] * Sp, a = 1 - fu / 0.35, R = Sp * (0.5 + 0.35 * (1 - a));
            x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * 0.9;
            x.drawImage(glowSpr(TF_TW_FLC[t.k] || '#ffe2a0', 64), mx - R, my - R, R * 2, R * 2);
            x.globalAlpha = a; x.drawImage(glowSpr('#ffffff', 32), mx - R * 0.3, my - R * 0.3, R * 0.6, R * 0.6); x.restore();
          }
        }
      } catch (e) { }
      return r;
    };
  }
  window.__twol = function (min, k, tint) { TF_TWOL.min = min; TF_TWOL.k = k; TF_TWOL.tint = tint || 0; MEM = {}; if (typeof twSkinReset === 'function') twSkinReset(); };   // 시험용(테두리 비교)
  window.__tfTwr = { st: function () { return { on: TF_TWR.on, n: TF_TWR.n, ms: +TF_TWR.ms.toFixed(1) }; }, set: function (v) { TF_TWR.on = !!v; MEM = {}; if (typeof twSkinReset === 'function') twSkinReset(); } };   // 시험용(전후 비교)
})();
