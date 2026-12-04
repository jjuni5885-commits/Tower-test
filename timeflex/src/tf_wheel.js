// ===== tf_wheel.js : v1.26 탈것 바퀴가 실제로 굴러가게 (팀장 12/4 "바퀴가 굴러가는 것처럼 보이게") =====
// 제미나이 옆모습 그림 한 장(tf_v18.js tfBossFrames → tf_spr.js tfSprBake, 움직임 drive)의 바퀴 자리를 원으로 오려
// 프레임마다 그 자리를 바퀴 가운데를 축으로 돌려 다시 그림. 프레임은 간 거리로 넘어가므로(render.js drawEnemy) 바퀴가 미끄러지지 않고 구름
// TF_WHEELS[적키] = [[가운데 x, 가운데 y(그림 비율), 돌릴 원 반지름(그림 높이 비율)], ...]: 시험 도구로 찾은 바퀴 축(허브) 둘레만 돌림(타이어 고무는 둥글어서 그대로)
// 궤도 전차는 보이는 바퀴만 돌림. 바퀴가 안 보이는 탈것(호버, 배, 마름모 궤도)은 그대로
var TF_WHEELS = {
  ca_ram: [[0.10, 0.86, 0.08], [0.40, 0.89, 0.09]], ca_tower: [[0.12, 0.88, 0.09], [0.50, 0.91, 0.07]],
  du_jeep: [[0.09, 0.83, 0.07], [0.56, 0.85, 0.07], [0.87, 0.80, 0.10]], du_king: [[0.11, 0.87, 0.07], [0.22, 0.87, 0.07], [0.32, 0.88, 0.07], [0.42, 0.88, 0.07], [0.55, 0.87, 0.07]],
  du_tank: [[0.16, 0.86, 0.07], [0.26, 0.87, 0.07], [0.34, 0.88, 0.06], [0.44, 0.88, 0.06]], du_truck: [[0.13, 0.83, 0.06], [0.56, 0.86, 0.06]],
  ju_apc: [[0.14, 0.77, 0.07], [0.35, 0.78, 0.07], [0.59, 0.83, 0.07], [0.78, 0.76, 0.09]], ju_bike: [[0.24, 0.82, 0.09], [0.83, 0.82, 0.14]], ju_truck: [[0.16, 0.80, 0.07], [0.61, 0.85, 0.07]],
  ro_tyrant: [[0.27, 0.81, 0.10]], sa_cart: [[0.08, 0.83, 0.06], [0.42, 0.84, 0.07]], st_ht: [[0.13, 0.79, 0.12], [0.42, 0.85, 0.06], [0.78, 0.82, 0.06]],
  st_jeep: [[0.15, 0.81, 0.07], [0.51, 0.84, 0.07]], st_super: [[0.11, 0.86, 0.07], [0.18, 0.88, 0.07], [0.27, 0.86, 0.06], [0.44, 0.90, 0.06]],
  st_supply: [[0.11, 0.79, 0.06], [0.23, 0.81, 0.06], [0.65, 0.82, 0.06], [0.86, 0.82, 0.09]], st_tank: [[0.44, 0.85, 0.06], [0.57, 0.87, 0.08], [0.71, 0.84, 0.09]],
  tk_tower: [[0.11, 0.83, 0.07], [0.50, 0.83, 0.07], [0.85, 0.90, 0.07]], tr_medic: [[0.16, 0.77, 0.08], [0.69, 0.84, 0.13]],
  tr_tractor: [[0.08, 0.88, 0.07], [0.77, 0.79, 0.17], [0.92, 0.77, 0.07]], wi_apc: [[0.16, 0.78, 0.07], [0.46, 0.78, 0.06]],
  wi_tank: [[0.21, 0.84, 0.06], [0.30, 0.81, 0.07], [0.39, 0.81, 0.06], [0.47, 0.79, 0.06]], wi_truck: [[0.10, 0.76, 0.07], [0.50, 0.89, 0.08], [0.80, 0.87, 0.07]]
};
var TF_WH_ON = true, TF_WHK = null;
(function () {
  if (typeof tfSprBake !== 'function' || typeof tfBossFrames !== 'function') return;
  var bk0 = tfSprBake, bf0 = tfBossFrames;
  tfBossFrames = function (k, S) { var k0 = TF_WHK; TF_WHK = TF_WH_ON && TF_WHEELS[k] ? { k: k, S: S } : null; try { return bf0.apply(this, arguments); } finally { TF_WHK = k0; } };
  tfSprBake = function (im, H, fxr, side, n, mo) {
    var r = bk0.apply(this, arguments), K = TF_WHK;
    if (!K || mo !== 'drive' || !side || !r || !r.fr) return r;
    try {
      var W = TF_WHEELS[K.k], E = ENEMIES[K.k] || {}, sc = H / im.height, w = Math.ceil(im.width * sc), h = Math.ceil(H), ax = fxr * w;
      var c0 = mkC(w, h), x0 = cx2(c0); x0.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in x0) x0.imageSmoothingQuality = 'high'; x0.drawImage(im, 0, 0, w, h);
      var D = 0.42 + (E.size || 0.6) * 0.55, step = Math.PI / 4;
      W.forEach(function (q) {
        var cx = q[0] * w, cy = q[1] * h, rr = q[2] * h, Rt = rr * 1.55 / K.S, tot = Math.max(1, Math.round(D / Math.max(0.05, Rt) / step)) * step;   // 한 걸음 주기에 구르는 각(바퀴 무늬가 8번 겹치는 각의 배수로 맞춤)
        var wc = mkC(Math.ceil(rr * 2 + 2), Math.ceil(rr * 2 + 2)), xw = cx2(wc); xw.beginPath(); xw.arc(rr + 1, rr + 1, rr, 0, Math.PI * 2); xw.clip(); xw.drawImage(c0, cx - rr - 1, cy - rr - 1, rr * 2 + 2, rr * 2 + 2, 0, 0, rr * 2 + 2, rr * 2 + 2);
        q._c = wc; q._cx = cx; q._cy = cy; q._r = rr; q._t = tot;
      });
      r.fr.forEach(function (f, i) {
        var p = i / n, a = p * Math.PI * 2, lift = Math.abs(Math.sin(a * 2)) * H * 0.008, rot = 0.012 * Math.sin(a), sy = 1 - 0.006 * Math.cos(a * 2);
        var x = cx2(f.c); x.save(); x.imageSmoothingEnabled = true; x.translate(f.ax, f.ay - lift); x.rotate(rot); x.scale(1, sy); x.translate(-ax, -h);
        W.forEach(function (q) { x.save(); x.beginPath(); x.arc(q._cx, q._cy, q._r - 0.5, 0, Math.PI * 2); x.clip(); x.translate(q._cx, q._cy); x.rotate(q._t * p); x.drawImage(q._c, -q._r - 1, -q._r - 1); x.restore(); });
        x.restore();
      });
    } catch (e) { }
    return r;
  };
  window.__tfWh = { set: function (v) { TF_WH_ON = !!v; for (var q in EN_SPR) if (TF_WHEELS[q.split(':')[0]]) delete EN_SPR[q]; }, n: function () { return Object.keys(TF_WHEELS).length; } };   // 시험용
})();
