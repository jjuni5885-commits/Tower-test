// ===== tf_soldier.js : v1.25 병영 병사를 시대에 맞게 (팀장 12/4 "병영병사들도 멋지게 시대에 맞게") =====
// 제미나이 그림 8장(art_raw/soldiers.jpg → tf_ultart_data.js so_*): 로마 군단병, 동아시아 창병, 북방 전사, 기사, 해병, 조선 군졸, 근대 보병, 미래 병사
// 모두 파란 목도리(아군 표시). 장(시대)에 따라 고르고, 코드로 움직임: 걸을 때 통통 튀며 기우뚱, 서 있을 때 숨쉬기, 칠 때 앞으로 내지름 + 칼 궤적이나 총구 불
// 갈래 단계(4~6)는 발밑에 갈래 색 기운. 그림이 없으면 원래 코드 병사
var TF_SO_ERA = function (ch) { return ch <= 3 ? 'rome' : ch === 4 ? 'east' : ch === 5 ? 'norse' : ch === 6 ? 'knight' : ch === 7 ? 'marine' : ch === 8 ? 'joseon' : ch <= 12 ? 'ww' : 'future'; };
var TF_SO_GUN = { marine: 1, ww: 1, future: 1 };
(function () {
  if (typeof UNIT_DRAW === 'undefined' || !UNIT_DRAW.soldier || typeof TF_ULTART === 'undefined' || !TF_ULTART.so_rome) return;
  var IM = {};
  Object.keys(TF_ULTART).forEach(function (k) { if (k.indexOf('so_') === 0) { var im = new Image(); im.src = TF_ULTART[k]; IM[k.slice(3)] = im; } });
  var d0 = UNIT_DRAW.soldier;
  UNIT_DRAW.soldier = function (x, g, u, S, time) {
    var era = TF_SO_ERA((g && g.M && g.M.ch) || 3), im = IM[era];
    if (!im || !im.width) return d0.apply(this, arguments);
    var X = WX(u.x), Y = WY(u.y) + S * 0.1, id = u.i || u.id || 0, mv = u.st === 'walk' || (u._px != null && (Math.abs(u.x - u._px) > 0.002 || Math.abs(u.y - u._py) > 0.002)), hit = u.atkT > 0;
    var face = u.face != null ? u.face : u.tgt && !u.tgt.dead ? (u.tgt.x >= u.x ? 1 : -1) : mv && u._px != null ? (u.x >= u._px ? 1 : -1) : u._fc || 1;
    if (u.tgt && !u.tgt.dead && !mv) face = u.tgt.x >= u.x ? 1 : -1;
    u._px = u.x; u._py = u.y; u._fc = face;
    var h = S * 0.78, w = h * im.width / im.height, ph = time * 9 + id * 1.7, bob = 0, rot = 0, sx = 1, sy = 1, lx = 0;
    if (mv) { bob = Math.abs(Math.sin(ph)) * S * 0.07; rot = Math.sin(ph) * 0.07; }
    else { var br = Math.sin(time * 2.2 + id); sy = 1 + br * 0.018; sx = 1 - br * 0.01; }
    var ak = hit ? Math.min(1, u.atkT / 0.25) : 0;   // 1 → 0: 친 직후 앞으로 내지른 자세에서 돌아옴
    if (hit) { var p = Math.sin((1 - ak) * Math.PI); lx = p * S * 0.12; rot += (TF_SO_GUN[era] ? -0.05 : 0.16) * p; if (TF_SO_GUN[era]) lx = -p * S * 0.05; }
    if (u.lvl >= 4 && typeof BRC !== 'undefined' && BRC[u.br || 0]) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35 + 0.15 * Math.sin(time * 3 + id); x.drawImage(glowSpr(BRC[u.br || 0].glow, 32), X - S * 0.32, Y - S * 0.12, S * 0.64, S * 0.24); x.restore(); }
    shadowAt(x, X, Y, S * 0.2 * (1 - bob / S), S * 0.07, 0.32);
    x.save(); x.translate(X + face * lx, Y - bob); if (face < 0) x.scale(-1, 1); x.rotate(rot); x.scale(sx, sy);
    x.drawImage(im, -w * 0.5, -h, w, h);
    x.restore();
    // 칼 궤적, 총구 불
    if (hit && ak > 0.35) {
      x.save(); x.globalCompositeOperation = 'lighter'; var a2 = (ak - 0.35) / 0.65;
      if (TF_SO_GUN[era]) { var mx = X + face * w * 0.62, my = Y - h * 0.52, r = S * 0.2 * (0.7 + a2 * 0.5); x.globalAlpha = a2; x.drawImage(glowSpr(era === 'future' ? '#7af0ff' : '#ffd27a', 32), mx - r, my - r, r * 2, r * 2); }
      else { x.globalAlpha = a2 * 0.9; x.strokeStyle = '#ffffff'; x.lineCap = 'round'; x.lineWidth = Math.max(2, S * 0.05); x.translate(X + face * S * 0.18, Y - h * 0.5); x.scale(face, 1); x.beginPath(); x.arc(0, 0, S * 0.32, -1.3, 0.6); x.stroke(); }
      x.restore();
    }
    var mh = u.mhp || u.maxHp || 0; if (mh > 0 && u.hp < mh && u.hp > 0) { var bw = Math.round(S * 0.32), bh = Math.max(3, Math.round(S * 0.055)), bx = Math.round(X - bw / 2), by = Math.round(Y - h - S * 0.1); x.fillStyle = '#3a2248'; x.fillRect(bx - 1, by - 1, bw + 2, bh + 2); x.fillStyle = u.hp / mh > 0.35 ? '#4fe07a' : '#ff6a5a'; x.fillRect(bx, by, Math.round(bw * clamp(u.hp / mh, 0, 1)), bh); }
  };
  window.__tfSo = { era: TF_SO_ERA, ok: function () { return Object.keys(IM).filter(function (k) { return IM[k].width; }).length; } };   // 시험용
})();
