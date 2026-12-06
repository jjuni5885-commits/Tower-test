// ===== tf_soldier.js : v1.25 병영 병사를 시대에 맞게 (팀장 12/4 "병영병사들도 멋지게 시대에 맞게") =====
// 제미나이 그림 8장(art_raw/soldiers.jpg → tf_ultart_data.js so_*): 로마 군단병, 동아시아 창병, 북방 전사, 기사, 해병, 조선 군졸, 근대 보병, 미래 병사
// 모두 파란 목도리(아군 표시). 장(시대)에 따라 고르고, 코드로 움직임: 걸을 때 통통 튀며 기우뚱, 서 있을 때 숨쉬기, 칠 때 앞으로 내지름 + 칼 궤적이나 총구 불
// 갈래 단계(4~6)는 발밑에 갈래 색 기운. 그림이 없으면 원래 코드 병사
var TF_SO_ERA = function (ch) { return ch <= 3 ? 'rome' : ch === 4 ? 'east' : ch === 5 ? 'norse' : ch === 6 ? 'knight' : ch === 7 ? 'marine' : ch === 8 ? 'joseon' : ch <= 12 ? 'ww' : 'future'; };
var TF_SO_GUN = { marine: 1, ww: 1, future: 1 };
// v1.27 (팀장 12/6 "작지만 싸움액션이 보이게, 죽으면 쓰러지게"): 싸우는 동안 자세 잡고 발 구르기, 치기 전 뒤로 젖혀 힘 모으기, 크게 내지르며 칼 궤적 두 겹과 맞은 자리 불꽃,
// 총 병사는 반동, 총구 불, 예광선, 연기. 맞을 때 하얗게 번쩍이며 움찔. 쓰러지면 뒤로 밀리며 넘어져 흙먼지, 잠시 누워 있다 흐려짐(피 없음)
(function () {
  if (typeof UNIT_DRAW === 'undefined' || !UNIT_DRAW.soldier || typeof TF_ULTART === 'undefined' || !TF_ULTART.so_rome) return;
  var IM = {}, WH = {};
  Object.keys(TF_ULTART).forEach(function (k) { if (k.indexOf('so_') === 0) { var im = new Image(); im.src = TF_ULTART[k]; IM[k.slice(3)] = im; } });
  function white(era) {   // 맞을 때 번쩍이는 하얀 실루엣(한 번 만들어 둠)
    if (WH[era]) return WH[era]; var im = IM[era]; if (!im || !im.width) return null;
    var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; var cx = c.getContext('2d');
    cx.drawImage(im, 0, 0); cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, c.width, c.height); return (WH[era] = c);
  }
  function eraOf(g) { return TF_SO_ERA((g && g.M && g.M.ch) || 3); }
  function ez(t) { return t * t * (3 - 2 * t); }
  var d0 = UNIT_DRAW.soldier;
  UNIT_DRAW.soldier = function (x, g, u, S, time) {
    var era = eraOf(g), im = IM[era], gun = !!TF_SO_GUN[era];
    if (!im || !im.width) return d0.apply(this, arguments);
    var X = WX(u.x), Y = WY(u.y) + S * 0.1, id = u.i || u.id || 0, mv = u.st === 'walk' || (u._px != null && (Math.abs(u.x - u._px) > 0.002 || Math.abs(u.y - u._py) > 0.002)), hit = u.atkT > 0;
    var tg = u.tgt && !u.tgt.dead ? u.tgt : null, fight = !mv && !!tg;
    var face = u.face != null ? u.face : tg ? (tg.x >= u.x ? 1 : -1) : mv && u._px != null ? (u.x >= u._px ? 1 : -1) : u._fc || 1;
    if (tg && !mv) face = tg.x >= u.x ? 1 : -1;
    u._px = u.x; u._py = u.y; u._fc = face;
    // 맞는 중이면 0.5초마다 움찔(하얀 번쩍 0.12초)
    if (u._hp != null && u.hp < u._hp - 0.01 && (u._flT == null || time - u._flT > 0.5 || time < u._flT)) u._flT = time;
    u._hp = u.hp;
    var fl = u._flT != null && time - u._flT >= 0 && time - u._flT < 0.12 ? 1 - (time - u._flT) / 0.12 : 0;
    var h = S * 0.78, w = h * im.width / im.height, ph = time * 9 + id * 1.7, bob = 0, rot = 0, sx = 1, sy = 1, lx = 0, k = 0, p = 0;
    if (mv) { bob = Math.abs(Math.sin(ph)) * S * 0.07; rot = Math.sin(ph) * 0.07; }
    else if (fight) {   // 싸움 자세: 앞으로 숙이고 발을 구름
      var sh = Math.sin(time * 7 + id * 2.1); lx = sh * S * 0.025; bob = Math.abs(Math.cos(time * 7 + id * 2.1)) * S * 0.025; rot = gun ? 0 : 0.07;
      if (!hit && u.cd != null && u.cd < 0.18) { var wu = ez(1 - Math.max(0, u.cd) / 0.18); rot -= (gun ? 0.04 : 0.3) * wu; lx -= S * (gun ? 0.01 : 0.07) * wu; sy = 1 - 0.05 * wu; sx = 1 + 0.03 * wu; }   // 치기 전 뒤로 젖힘
    } else { var br = Math.sin(time * 2.2 + id); sy = 1 + br * 0.018; sx = 1 - br * 0.01; }
    if (hit) {   // p 0 → 1: 친 순간부터. k: 빠르게 내질렀다가 천천히 돌아옴
      p = 1 - Math.min(1, u.atkT / 0.25); k = p < 0.25 ? ez(p / 0.25) : 1 - ez((p - 0.25) / 0.75);
      if (gun) { lx = -k * S * 0.09; rot = -0.12 * k; }
      else { lx = k * S * 0.22; rot = 0.42 * k; sx = 1 + 0.1 * k; sy = 1 - 0.06 * k; }
    }
    if (fl) lx += Math.sin(time * 90) * S * 0.03 * fl;
    if (u.lvl >= 4 && typeof BRC !== 'undefined' && BRC[u.br || 0]) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35 + 0.15 * Math.sin(time * 3 + id); x.drawImage(glowSpr(BRC[u.br || 0].glow, 32), X - S * 0.32, Y - S * 0.12, S * 0.64, S * 0.24); x.restore(); }
    shadowAt(x, X + face * lx * 0.5, Y, S * 0.2 * (1 - bob / S), S * 0.07, 0.32);
    x.save(); x.translate(X + face * lx, Y - bob); if (face < 0) x.scale(-1, 1); x.rotate(rot); x.scale(sx, sy);
    x.drawImage(im, -w * 0.5, -h, w, h);
    var wc = fl ? white(era) : null; if (wc) { x.globalAlpha = 0.75 * fl; x.drawImage(wc, -w * 0.5, -h, w, h); x.globalAlpha = 1; }
    x.restore();
    if (hit) {
      x.save(); x.globalCompositeOperation = 'lighter';
      var ex = tg ? WX(tg.x) : X + face * S * 0.45, ey = tg ? WY(tg.y) - S * 0.3 : Y - h * 0.5;
      if (gun) {
        var mx = X + face * (w * 0.62 + lx), my = Y - h * 0.52;
        if (p < 0.5) { var a = 1 - p / 0.5, r = S * 0.26 * (0.8 + 0.4 * a); x.globalAlpha = a; x.drawImage(glowSpr(era === 'future' ? '#7af0ff' : '#ffd27a', 32), mx - r, my - r, r * 2, r * 2); }
        if (p < 0.3 && tg) {   // 예광선
          var ta = 1 - p / 0.3; x.globalAlpha = ta; x.strokeStyle = era === 'future' ? '#9af6ff' : '#fff0b0'; x.lineCap = 'round'; x.lineWidth = Math.max(1.5, S * 0.035);
          x.beginPath(); x.moveTo(mx, my); x.lineTo(ex, ey); x.stroke();
          var r2 = S * 0.18 * ta; x.drawImage(glowSpr('#ffffff', 32), ex - r2, ey - r2, r2 * 2, r2 * 2);
        }
        x.globalCompositeOperation = 'source-over';   // 총구 연기: 위로 퍼지며 흐려짐
        x.globalAlpha = 0.35 * (1 - p); x.fillStyle = '#d8d2c8'; x.beginPath(); x.arc(mx + face * S * 0.05 * p, my - S * 0.12 * p, S * (0.05 + 0.08 * p), 0, Math.PI * 2); x.fill();
      } else {
        // 칼 궤적 두 겹: 위에서 아래로 쓸어내림
        var sw = Math.min(1, p / 0.3), fade = p < 0.3 ? 1 : 1 - (p - 0.3) / 0.7, a0 = -2.0, a1 = a0 + 2.7 * ez(sw);
        x.translate(X + face * (S * 0.16 + lx), Y - h * 0.48); x.scale(face, 1); x.lineCap = 'round';
        x.globalAlpha = 0.45 * fade; x.strokeStyle = '#9fd8ff'; x.lineWidth = Math.max(4, S * 0.12); x.beginPath(); x.arc(0, 0, S * 0.36, Math.max(a0, a1 - 1.6), a1); x.stroke();
        x.globalAlpha = 0.95 * fade; x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(2, S * 0.05); x.beginPath(); x.arc(0, 0, S * 0.36, Math.max(a0, a1 - 1.1), a1); x.stroke();
        x.setTransform(1, 0, 0, 1, 0, 0);
        if (p > 0.15 && p < 0.6 && tg) {   // 맞은 자리 불꽃: 빛 + 짧은 불티 줄
          var q = (p - 0.15) / 0.45, gr = S * 0.3 * (1 - q * 0.5); x.globalAlpha = 1 - q; x.drawImage(glowSpr('#ffe6a8', 32), ex - gr, ey - gr, gr * 2, gr * 2);
          x.strokeStyle = '#fff4d0'; x.lineWidth = Math.max(1.2, S * 0.025);
          for (var j = 0; j < 5; j++) { var an = (u.hits || 0) * 1.3 + j * 1.256, r0 = S * (0.06 + 0.2 * q), r1 = r0 + S * 0.1 * (1 - q); x.beginPath(); x.moveTo(ex + Math.cos(an) * r0, ey + Math.sin(an) * r0); x.lineTo(ex + Math.cos(an) * r1, ey + Math.sin(an) * r1); x.stroke(); }
        }
      }
      x.restore();
    }
    var mh = u.mhp || u.maxHp || 0; if (mh > 0 && u.hp < mh && u.hp > 0) { var bw = Math.round(S * 0.32), bh = Math.max(3, Math.round(S * 0.055)), bx = Math.round(X - bw / 2), by = Math.round(Y - h - S * 0.1); x.fillStyle = '#3a2248'; x.fillRect(bx - 1, by - 1, bw + 2, bh + 2); x.fillStyle = u.hp / mh > 0.35 ? '#4fe07a' : '#ff6a5a'; x.fillRect(bx, by, Math.round(bw * clamp(u.hp / mh, 0, 1)), bh); }
  };
  // ---- 쓰러짐: unitDown 때 그 자리에 쓰러지는 병사를 남김(g._tfFall). 2.2초 뒤 사라짐 ----
  var FALL = 2.2;
  ruHook('unitDown', function (g, ev) {
    if (ev.k !== 'soldier' || !ev.u) return; var u = ev.u;
    (g._tfFall || (g._tfFall = [])).push({ x: ev.x, y: ev.y, face: u._fc || u.face || 1, era: eraOf(g), t0: RD.time, id: u.i || 0, dust: 0 });
    if (g._tfFall.length > 12) g._tfFall.shift();
  });
  var ru0 = rtUnder;
  rtUnder = function (x, g, S, time, dt) {
    ru0(x, g, S, time, dt);
    var F = g && g._tfFall; if (!F || !F.length) return;
    for (var i = F.length - 1; i >= 0; i--) {
      var f = F[i], t = RD.time - f.t0, im = IM[f.era]; if (t > FALL || t < 0 || !im || !im.width) { F.splice(i, 1); continue; }
      var h = S * 0.78, w = h * im.width / im.height, X = WX(f.x), Y = WY(f.y) + S * 0.1, back = -f.face;
      // 0~0.12 움찔하며 뒤로 밀림, 0.12~0.42 뒤로 넘어감(점점 빨리), 0.42~0.6 땅에 닿아 살짝 튐, 1.5부터 흐려지며 가라앉음
      var slide = Math.min(1, t / 0.3), rot, lift = 0;
      if (t < 0.12) rot = -0.25 * (t / 0.12);
      else if (t < 0.42) { var q = (t - 0.12) / 0.3; rot = -0.25 + (Math.PI / 2 + 0.25) * q * q; }
      else if (t < 0.6) { var q2 = (t - 0.42) / 0.18; rot = Math.PI / 2 - Math.sin(q2 * Math.PI) * 0.16; lift = Math.sin(q2 * Math.PI) * S * 0.04; }
      else rot = Math.PI / 2;
      if (t >= 0.42 && !f.dust) { f.dust = 1; if (typeof fxPuffs === 'function') fxPuffs(f.x + back * 0.35, f.y + 0.08, 0.05, 6, ['#d8c8a8', '#bfae8e', '#efe4cc'], 1.0, 0.13, 0.5); }
      var al = t < 1.5 ? 1 : 1 - (t - 1.5) / (FALL - 1.5), bx = X + back * S * 0.18 * ez(slide);
      var lie = Math.min(1, Math.max(0, (t - 0.12) / 0.3));
      shadowAt(x, bx + back * h * 0.45 * lie, Y, S * (0.2 + 0.25 * lie), S * 0.07, 0.3 * al);
      x.save(); x.globalAlpha = al; x.translate(bx, Y - lift + S * 0.02 * Math.max(0, t - 1.5)); if (f.face < 0) x.scale(-1, 1);
      x.rotate(-rot);   // 발을 축으로 등 쪽(back)으로 넘어가 하늘을 보고 누움. 처음 0.12초는 맞아서 앞으로 움찔
      x.drawImage(im, -w * 0.5, -h, w, h);
      if (t < 0.12) { var wc = white(f.era); if (wc) { x.globalAlpha = al * 0.8 * (1 - t / 0.12); x.drawImage(wc, -w * 0.5, -h, w, h); } }
      x.restore();
    }
  };
  window.__tfSo = { era: TF_SO_ERA, ok: function () { return Object.keys(IM).filter(function (k) { return IM[k].width; }).length; }, fall: function (g) { return (g._tfFall || []).length; } };   // 시험용
})();
