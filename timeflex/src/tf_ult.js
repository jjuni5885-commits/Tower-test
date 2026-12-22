// ===== tf_ult.js : v1.11 시대 필살기 (팀장 12/4 "필살기 이런거", 정리 문서 3단계, 제미나이 제안 '시대를 살린 필살기') =====
// 시간 기술(역행, 가속, 시간 균열) 옆 넷째 단추. 재사용 시간이 아니라 적을 쓰러뜨려 채우는 게이지(일반 1, 우두머리 8, 30이면 가득)
// 판마다 0에서 시작. 가득 차면 단추가 빛나고, 누르거나 R 키로 그 시대 필살기가 화면 전체에 터짐(겨누지 않음)
// 종류: push 밀어내기, burn 불태우기, smite 가장 센 적 6마리 내리치기, rain 하늘에서 쏟아짐, freeze 얼려 멈춤, sand 느리게
// 피해는 최대 체력 비율(우두머리는 1/4). 효과 그림은 tf_punch.js의 TFP 묶음과 이 파일의 UL 목록
var TF_ULT = {
  1: { n: '매머드 떼', k: 'push', c: '#c8884a' },
  2: { n: '태양의 심판', k: 'burn', c: '#ffcf3a' },
  3: { n: '천둥 창', k: 'smite', c: '#9fd8ff' },
  4: { n: '불화살 비', k: 'rain', c: '#ff7a2a', it: 'arrow' },
  5: { n: '겨울 뿔피리', k: 'freeze', c: '#bfe8ff' },
  6: { n: '투석 폭격', k: 'rain', c: '#b8804a', it: 'rock' },
  7: { n: '함포 일제 사격', k: 'rain', c: '#ff7a20', it: 'ball' },
  8: { n: '신기전 일제 발사', k: 'rain', c: '#ff5a3a', it: 'rocket' },
  9: { n: '포병 탄막', k: 'rain', c: '#ff8a3a', it: 'ball' },
  10: { n: '함대 포격', k: 'smite', c: '#ff9a4a', shell: 1 },
  11: { n: '눈사태', k: 'push', c: '#e8f4ff', ice: 1 },
  12: { n: '불길 폭격', k: 'burn', c: '#ff6a2a' },
  13: { n: '모래 폭풍', k: 'sand', c: '#e8c88a' },
  14: { n: 'EMP 폭풍', k: 'freeze', c: '#7ad0ff', emp: 1 },
  15: { n: '궤도 포격', k: 'smite', c: '#c86bff' }
};
var TF_ULT_NEED = 30;
function tfUltOf(g) { return TF_ULT[(g && g.M && g.M.ch) || 1] || TF_ULT[1]; }
function tfUltReady(g) { return !!g && !g.over && (g.ultC || 0) >= TF_ULT_NEED; }

(function () {
  if (typeof killEnemy !== 'function' || typeof stepGame !== 'function') return;
  // ---------- 게이지: 쓰러뜨릴 때마다 ----------
  var kill0 = killEnemy;
  killEnemy = function (g, e, src) {
    var r = kill0(g, e, src);
    if (e.dead && !(src && src.sk === 'ult')) g.ultC = Math.min(TF_ULT_NEED, (g.ultC || 0) + (e.boss ? 8 : 1));
    return r;
  };
  // ---------- 쓰기 ----------
  var SRC = { sk: 'ult' };
  function frac(e, f) { return e.mhp * f * (e.boss ? 0.25 : 1); }
  window.tfCastUlt = function (g) {
    if (!tfUltReady(g)) return false;
    var U = tfUltOf(g), L = [], q = g.ultQ || (g.ultQ = []);
    g.ultC = 0;
    g.enemies.forEach(function (e) { if (!e.dead && !e.kneel) L.push(e); });
    var tg = [];
    if (U.k === 'smite') L.sort(function (a, b) { return b.hp - a.hp; }), L = L.slice(0, 6);
    L.forEach(function (e, i) {
      var at = 0.35 + (U.k === 'rain' ? 0.45 + i * 0.05 : U.k === 'smite' ? i * 0.12 : U.k === 'push' ? 0.25 : 0.1);
      tg.push({ x: e.x, y: e.y, id: e.id, at: at, boss: e.boss ? 1 : 0, fly: e.fly ? 1 : 0 });
      q.push({ e: e, at: at });
    });
    g.ultK = U.k;
    emit(g, 'ult', { ch: g.M.ch, k: U.k, tg: tg });
    return true;
  };
  function apply(g, e, k) {
    if (e.dead) return;
    if (k === 'push') { if (e.P) { e.d = Math.max(0, e.d - (e.boss ? 1 : 2.5)); e.blocked = null; placeEnemy(e); e.rwT = 0.6; } hurt(g, e, frac(e, 0.25), 'true', SRC); }
    else if (k === 'burn') { burnE(e, frac(e, 0.45) / 4, 4); hurt(g, e, frac(e, 0.1), 'true', SRC); }
    else if (k === 'smite') hurt(g, e, frac(e, 0.7), 'true', SRC);
    else if (k === 'rain') hurt(g, e, frac(e, 0.42), 'true', SRC);
    else if (k === 'freeze') { stunE(e, e.boss ? 1.5 : 3.5, true); hurt(g, e, frac(e, 0.15), 'true', SRC); }
    else if (k === 'sand') { slowE(e, 0.6, 6); hurt(g, e, frac(e, 0.2), 'true', SRC); }
  }
  var step0 = stepGame;
  stepGame = function (g, dt) {
    if (g.ultQ && g.ultQ.length) {
      var rest = [];
      for (var i = 0; i < g.ultQ.length; i++) { var o = g.ultQ[i]; o.at -= dt; if (o.at <= 0) apply(g, o.e, g.ultK); else rest.push(o); }
      g.ultQ = rest;
    }
    return step0(g, dt);
  };
})();

// ---------- 그림 ----------
var UL = [];
(function () {
  if (typeof FX_EV === 'undefined') return;
  var TAU = 6.2832, SCR = { k: 'scr' };
  function add(o) { o.t = -(o.dl || 0); UL.push(o); return o; }
  function eb(u) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3); }
  // 하늘에서 떨어지는 것(화살, 돌, 포탄, 로켓): 위에서 내려와 닿으면 터짐
  function fallDraw(x, o, S, u) {
    var X = WX(o.x), Y = WY(o.y), z = (1 - u * u) * 7, hx = X - (1 - u) * S * 1.2, hy = Y - z * S, ang = Math.atan2(Y - hy + S * 0.5, X - hx + 0.01);
    x.globalAlpha = 0.5 * u; shadowAt(x, X, Y, S * 0.2, S * 0.08, 0.35); x.globalAlpha = 1;
    streakAt(x, hx, hy, ang, S * 1.4, S * 0.16, o.c, 0.65);
    x.save(); x.translate(hx, hy); x.rotate(ang);
    if (o.it === 'arrow' || o.it === 'rocket') {
      x.strokeStyle = '#2a1e14'; x.lineWidth = Math.max(2, S * 0.05); x.beginPath(); x.moveTo(-S * 0.4, 0); x.lineTo(S * 0.25, 0); x.stroke();
      x.fillStyle = o.it === 'rocket' ? '#c8483a' : '#6a6a72'; x.beginPath(); x.moveTo(S * 0.38, 0); x.lineTo(S * 0.18, -S * 0.08); x.lineTo(S * 0.18, S * 0.08); x.closePath(); x.fill();
      x.globalCompositeOperation = 'lighter'; x.drawImage(glowSpr('#ff9a3a', 32), -S * 0.6, -S * 0.25, S * 0.5, S * 0.5);
    } else {
      var r = S * (o.it === 'rock' ? 0.2 : 0.15); x.fillStyle = o.it === 'rock' ? '#8c8478' : '#2c2c32'; x.strokeStyle = '#0e0e12'; x.lineWidth = Math.max(1.5, S * 0.03);
      x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(-r * 0.3, -r * 0.3, r * 0.3, 0, TAU); x.fill();
    }
    x.restore();
  }
  var DRAW = {
    // 화면 어둡게 + 시대 색 테두리 빛
    dim: function (x, o, S, u, v) { var a = u < 0.15 ? u / 0.15 : u > 0.6 ? (1 - u) / 0.4 : 1; x.globalAlpha = 0.38 * a; x.fillStyle = '#1a1020'; x.fillRect(0, 0, v.W, v.H); if (typeof fxVig === 'function') { x.globalAlpha = 0.7 * a; x.drawImage(fxVig(o.c), 0, 0, v.W, v.H); } },
    // 이름 띠: 가운데로 휙 들어와 잠깐 머물고 빠짐
    banner: function (x, o, S, u, v) {
      var k = u < 0.18 ? eb(u / 0.18) : u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1, H = Math.min(v.H * 0.12, S * 1.4), cy = v.H * 0.36, sl = (1 - k) * v.W * 0.4;
      x.globalAlpha = Math.max(0, k); x.fillStyle = 'rgba(20,12,24,0.78)'; x.beginPath(); x.moveTo(sl, cy - H * 0.5); x.lineTo(v.W + sl, cy - H * 0.62); x.lineTo(v.W + sl, cy + H * 0.5); x.lineTo(sl, cy + H * 0.62); x.closePath(); x.fill();
      x.fillStyle = o.c; x.fillRect(sl, cy - H * 0.56, v.W, Math.max(2, H * 0.06)); x.fillRect(sl, cy + H * 0.5, v.W, Math.max(2, H * 0.06));
      x.font = Math.round(H * 0.55) + "px 'CUTE','PRT',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = Math.max(3, H * 0.1); x.strokeStyle = '#1a1020'; x.strokeText(o.n, v.W / 2 - sl * 0.3, cy); x.fillStyle = '#ffffff'; x.fillText(o.n, v.W / 2 - sl * 0.3, cy);
    },
    fall: function (x, o, S, u) { fallDraw(x, o, S, u); },
    // 하늘 빛기둥 (태양의 심판, 궤도 포격)
    beam: function (x, o, S, u) {
      var X = WX(o.x), Y = WY(o.y), w = S * (o.w || 0.7) * (u < 0.2 ? eb(u / 0.2) : 1 - (u - 0.2) * 0.9), a = u < 0.1 ? u / 0.1 : 1 - u;
      var gr = x.createLinearGradient(X - w, 0, X + w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, o.c); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.85 * a; x.fillStyle = gr; x.fillRect(X - w, 0, w * 2, Y);
      x.fillStyle = '#ffffff'; x.globalAlpha = 0.7 * a; x.fillRect(X - w * 0.18, 0, w * 0.36, Y);
      x.drawImage(glowSpr(o.c, 32), X - w * 2, Y - w * 1.2, w * 4, w * 2.4);
    },
    // 번개: 하늘에서 내리꽂는 굵은 지그재그
    bolt: function (x, o, S, u) {
      var X = WX(o.x), Y = WY(o.y) - S * 0.4, a = 1 - u; if (!o.pts) { o.pts = []; var n = 7; for (var i = 0; i <= n; i++) o.pts.push([X + (i && i < n ? (Math.random() - 0.5) * S * 0.8 : 0), Y * i / n]); }
      x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round'; x.globalAlpha = a;
      [[o.c, 0.22], ['#ffffff', 0.08]].forEach(function (L) { x.strokeStyle = L[0]; x.lineWidth = Math.max(2, S * L[1]); x.beginPath(); o.pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke(); });
    },
    // 화면을 쓸고 지나가는 띠(매머드 떼 흙먼지, 눈사태): 아래에서 위로
    sweep: function (x, o, S, u, v) {
      var y = v.H * (1.1 - u * 1.3), h = v.H * 0.22;
      var gr = x.createLinearGradient(0, y - h, 0, y + h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, o.c); gr.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = 0.75 * (u < 0.15 ? u / 0.15 : u > 0.85 ? (1 - u) / 0.15 : 1); x.fillStyle = gr; x.fillRect(0, y - h, v.W, h * 2);
      x.globalAlpha *= 0.8; x.fillStyle = o.c2 || '#6a4a2a';
      for (var i = 0; i < 14; i++) { var bx = ((i * 97 + o.seed) % 100) / 100 * v.W, by = y + Math.sin(i * 2.3 + u * 9) * h * 0.4; x.beginPath(); x.ellipse(bx, by, S * 0.45, S * 0.22, 0, 0, TAU); x.fill(); }
    },
    // 화면 전체 색 덮개(얼음, 모래): 천천히 사라짐
    tint: function (x, o, S, u, v) {
      var a = u < 0.08 ? u / 0.08 : 1 - u; x.globalAlpha = (o.a || 0.3) * a; x.fillStyle = o.c; x.fillRect(0, 0, v.W, v.H);
      if (o.grain) { x.globalAlpha = 0.55 * a; x.strokeStyle = o.grain; x.lineWidth = Math.max(1, S * 0.03); for (var i = 0; i < 40; i++) { var px = ((i * 53 + o.t * 900) % 1000) / 1000 * v.W, py = ((i * 137) % 1000) / 1000 * v.H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + S * 0.7, py + S * 0.08); x.stroke(); } }
    }
  };
  function draw(x, S, dt) {
    if (!UL.length) return;
    var v = RD.view;
    for (var i = 0; i < UL.length; i++) {
      var o = UL[i]; o.t += dt; if (o.t < 0) continue;
      var u = o.t / o.life;
      if (u >= 1) { if (o.done) { var d = o.done; o.done = null; d(); } continue; }
      x.save(); DRAW[o.k](x, o, S, u, v); x.restore();
    }
    var j = 0; for (i = 0; i < UL.length; i++) if (UL[i].t < UL[i].life) UL[j++] = UL[i]; UL.length = j;
  }
  var dp1 = drawParts;
  drawParts = function (x, S, dt, time) { dp1(x, S, dt, time); draw(x, S, Math.min(0.1, dt || 0)); };

  FX_EV.ult = function (g, e) {
    var U = TF_ULT[e.ch] || TF_ULT[1], P = TFP;
    add({ k: 'dim', c: U.c, life: 1.6 });
    add({ k: 'banner', n: U.n, c: U.c, life: 1.5 });
    sfx('horn', 0.6); sfx('powerup', 0.5); fxShake(0.08); if (typeof vib === 'function') vib(40);
    e.tg.forEach(function (t, i) {
      var dl = t.at;
      if (e.k === 'rain') add({ k: 'fall', x: t.x, y: t.y, c: U.c, it: U.it, dl: dl - 0.45, life: 0.45, done: function () { if (!P) return; if (U.it === 'rock') P.slam(t.x, t.y, 0.7, U.c, t.boss); else P.boom(t.x, t.y, 0.7, U.c, t.boss); sfx(U.it === 'arrow' ? 'hit' : 'boomS', 0.3); } });
      else if (e.k === 'smite') {
        if (U.shell) add({ k: 'fall', x: t.x, y: t.y, c: U.c, it: 'ball', dl: dl - 0.45, life: 0.45, done: function () { if (P) P.boom(t.x, t.y, 1, U.c, 1); sfx('boomBig', 0.4); } });
        else { add({ k: e.ch === 15 ? 'beam' : 'bolt', x: t.x, y: t.y, c: U.c, w: 0.9, dl: dl, life: e.ch === 15 ? 0.6 : 0.3 }); add({ k: 'dim', c: U.c, life: 0.01, dl: dl, done: function () { if (P) P.boom(t.x, t.y, 0.9, U.c, 1); sfx(e.ch === 15 ? 'boomBig' : 'zap', 0.45); fxShake(0.06); } }); }
      }
      else if (e.k === 'burn') add({ k: 'beam', x: t.x, y: t.y, c: U.c, w: 0.55, dl: dl, life: 0.7, done: function () { burst(t.x, t.y, 6, '#ff9a5a', 1.6, 0.6, 0.1, { k: 'flame', z: 0.1, vz: 1, cols: ['#ff9a5a', '#ffb34a', '#ff6a2a'] }); } });
      else if (e.k === 'freeze' && P) add({ k: 'dim', c: U.c, life: 0.01, dl: dl, done: function () { P.add({ k: 'shock', x: t.x, y: t.y, z: 0, s: 0.8, c: '#ffffff', life: 0.4, w: 0.1, fill: U.c }); P.smack(t.x, t.y, 0.4, 0.45, U.c); } });
      else if (e.k === 'sand' && P) add({ k: 'dim', c: U.c, life: 0.01, dl: dl, done: function () { P.smack(t.x, t.y, 0.4, 0.35, U.c); } });
      else if (e.k === 'push' && P) add({ k: 'dim', c: U.c, life: 0.01, dl: dl, done: function () { P.slam(t.x, t.y, 0.6, U.c, t.boss); } });
    });
    if (e.k === 'push') { add({ k: 'sweep', c: U.ice ? 'rgba(240,248,255,0.95)' : 'rgba(150,110,70,0.9)', c2: U.ice ? '#cfe6f8' : '#5a3a20', seed: Math.floor(Math.random() * 100), dl: 0.2, life: 0.9 }); sfx('tfFallB', 0.6); }
    if (e.k === 'freeze') { add({ k: 'tint', c: U.emp ? '#7ad0ff' : '#dff2ff', a: 0.35, dl: 0.3, life: 3.2 }); sfx(U.emp ? 'blastEmp' : 'freeze', 0.6); }
    if (e.k === 'sand') { add({ k: 'tint', c: '#e8c88a', a: 0.3, grain: '#fff2d0', dl: 0.2, life: 6 }); sfx('rain', 0.4); }
    if (e.k === 'burn') sfx('boomFire', 0.5);
    return true;
  };
})();

// ---------- 단추와 R 키 ----------
(function () {
  if (typeof document === 'undefined') return;
  var css = document.createElement('style');
  css.textContent = '#sk_ult{--rc:#ffcf3a;--rd:#c8901a}#sk_ult .face{background:radial-gradient(circle at 50% 35%,#fff8e0 0%,#ffe9a8 60%,#f4c860 100%)}#sk_ult canvas{position:absolute;left:50%;top:50%;width:68%;height:68%;transform:translate(-50%,-50%)}' +
    '#sk_ult.ready .face{animation:tfUltP .9s ease-in-out infinite}@keyframes tfUltP{0%,100%{box-shadow:0 4px 0 var(--rd),0 0 0 2px #fff,0 0 0 4px var(--rc)}50%{box-shadow:0 4px 0 var(--rd),0 0 0 3px #fff,0 0 14px 7px var(--rc)}}' +
    '#sk_ult .cd{background:rgba(30,20,40,.55)}#sk_ult b{font-size:15px;top:16px}' +
    // 단추가 한 줄에 안 들어가면 두 단계로 줄임(넷째 단추 때문에 시작 단추가 밀리지 않게)
    'body.skT1 #bottom .skills{gap:4px}body.skT1 #bottom .sk{width:44px;height:44px}body.skT1 #bottom .sk img{width:29px;height:29px}body.skT1 #bottom .sk b{top:9px;font-size:17px}body.skT1 #bottom .sk em{font-size:10px}body.skT1 #sk_ult b{font-size:13px;top:12px}' +
    'body.skT2 #bottom .skills{gap:3px;padding-left:0}body.skT2 #bottom .sk{width:38px;height:38px}body.skT2 #bottom .sk img{width:25px;height:25px}body.skT2 #bottom .sk b{top:6px;font-size:15px}body.skT2 #bottom .sk em{display:none}' +
    'body.ultUp #bottom #sk_ult{position:absolute;right:calc(10px + var(--sar,0px));bottom:calc(100% + 10px);width:54px;height:54px;margin:0;z-index:2}body.ultUp #sk_ult em{bottom:-14px}';
  document.head.appendChild(css);
  function icon(c) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 76; var x = cv.getContext('2d'), R = 34, r = 15;
    x.translate(38, 38); x.beginPath(); for (var i = 0; i < 16; i++) { var a = i / 16 * 6.2832 - 1.5708, rr = i % 2 ? r : R * (i % 4 ? 0.8 : 1); if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath();
    x.fillStyle = c; x.fill(); x.lineWidth = 4; x.strokeStyle = '#3a2410'; x.stroke(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(0, 0, 9, 0, 6.2832); x.fill();
    return cv;
  }
  var btn = null, lastCh = 0, lastK = '';
  function ensure() {
    if (btn && document.body.contains(btn)) return btn;
    var ref = document.getElementById('sk_last'); if (!ref) return null;
    btn = document.createElement('button'); btn.className = 'sk'; btn.id = 'sk_ult';
    btn.innerHTML = '<span class="face"><i class="cd"></i><b></b></span><em>필살기</em><u class="kk">R</u>';
    ref.parentNode.appendChild(btn);
    btn.addEventListener('click', function (ev) { ev.stopPropagation(); fire(); });
    lastCh = 0; return btn;
  }
  var fitW = -1;
  function fit() {
    var bt = $('bottom'); if (!bt) return; var nv = 0; [].forEach.call(bt.querySelectorAll('.sk'), function (e) { if (e.offsetWidth) nv++; });
    // v1.31: 단계를 웨이브 단추의 글자 길이가 아니라 단추에 남는 폭으로 정한다. 전에는 '다음 웨이브 +30'처럼 글자가 길어질 때마다 단계가 바뀌어 웨이브마다 기술 단추 크기와 필살기 자리가 바뀌었다
    // 순서: 그대로 → 작게(skT1) → 필살기를 막대 위로(ultUp) → 위로 + 작게 → 위로 + 가장 작게(skT2). 남는 폭에 글자를 맞추는 일은 tfWaveLbl(tf_v131.js)
    var cl = document.body.classList, nx = $('bWave'), cmp = cl.contains('uibC');
    var w = bt.clientWidth + ':' + nv + ':' + (cmp ? 'c' : 't'); if (w === fitW) return;
    var was = (cl.contains('skT1') ? 1 : 0) + (cl.contains('skT2') ? 2 : 0) + (cl.contains('ultUp') ? 4 : 0), need = cmp ? 118 : 132;
    cl.remove('skT1', 'skT2', 'ultUp');
    function ok() { var R = bt.getBoundingClientRect(), S = btn.getBoundingClientRect(); return S.right <= R.right + 0.5 && (!nx || !nx.offsetWidth || nx.getBoundingClientRect().width >= need - 0.5); }
    if (!ok()) { cl.add('skT1'); if (!ok()) { cl.remove('skT1'); cl.add('ultUp'); if (!ok()) { cl.add('skT1'); if (!ok()) { cl.remove('skT1'); cl.add('skT2'); } } } }
    fitW = w;
    var now = (cl.contains('skT1') ? 1 : 0) + (cl.contains('skT2') ? 2 : 0) + (cl.contains('ultUp') ? 4 : 0);
    try { if (now !== was && typeof updateWaveBtn === 'function') updateWaveBtn(true); else if (typeof tfWaveLbl === 'function') tfWaveLbl(); } catch (e) { }   // 폭이 바뀌었으면 적 그림 수와 글자를 새 폭에 맞춤
  }
  window.addEventListener('resize', function () { fitW = -1; });
  function fire() {
    var g = typeof G !== 'undefined' ? G : null; if (!g || UI.scr !== 'battle' || UI.paused || UI.modalOpen) return;
    if (tfUltReady(g)) { tfCastUlt(g); } else if (btn) { btn.classList.remove('nope'); void btn.offsetWidth; btn.classList.add('nope'); if (typeof sfx === 'function') sfx('ui', 0.2); }
  }
  setInterval(function () {
    var g = typeof G !== 'undefined' ? G : null; if (!g || typeof UI === 'undefined' || UI.scr !== 'battle') return;
    var b = ensure(); if (!b) return;
    var U = tfUltOf(g), ch = (g.M && g.M.ch) || 1;
    if (ch !== lastCh) { lastCh = ch; var f = b.querySelector('.face'), old = f.querySelector('canvas'); if (old) old.remove(); f.insertBefore(icon(U.c), f.firstChild); b.style.setProperty('--rc', U.c); }
    var c = Math.min(TF_ULT_NEED, g.ultC || 0), k = c + ':' + ch;
    fit();
    if (k !== lastK) { lastK = k; b.querySelector('.cd').style.height = ((1 - c / TF_ULT_NEED) * 100) + '%'; b.querySelector('b').textContent = c >= TF_ULT_NEED ? '' : Math.floor(c / TF_ULT_NEED * 100) + '%'; b.classList.toggle('ready', c >= TF_ULT_NEED); }
  }, 150);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if ((e.key || '').toLowerCase() === 'r' && typeof UI !== 'undefined' && UI.scr === 'battle') { e.preventDefault(); fire(); }
  });
})();
