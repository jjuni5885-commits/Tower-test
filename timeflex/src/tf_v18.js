// ===== tf_v18.js : v1.8 그래픽(제미나이 그림) 바닥 질감, PC 양옆 배경 =====
// 그림 자료: tf_art18_data.js의 TF_ART(tools/tf_art.py가 ../art_raw에서 만듦). 그림이 없거나 덜 풀렸으면 예전 코드 그림 그대로
// 바닥: 세 배경 함수(art_map.js, art_map2.js, art_map3.js)가 땅 바탕을 칠한 바로 뒤 tfGroundTex를 부름 → 그 위에 길, 물, 소품이 올라감
var TF_IMG = {};
function tfImg(k) {
  if (typeof TF_ART === 'undefined' || !TF_ART[k]) return null;
  var o = TF_IMG[k];
  if (!o) { o = TF_IMG[k] = new Image(); o.onload = function () { o.ok = 1; }; o.src = TF_ART[k]; }
  return o.ok ? o : null;
}
// 테마 → [질감, 진하기]. 진하기 1이면 그림 그대로, 낮을수록 아래 테마 색이 비침
var TF_GT = {
  prim_steppe: ['meadow', 0.92], prim_canyon: ['canyon', 0.92], prim_forest: ['forest', 0.9], prim_ice: ['snow', 0.9], prim_lava: ['ash', 0.92],
  eg_dune: ['sand', 0.92], eg_nile: ['nile', 0.88],
  ro_road: ['farm', 0.85], ro_arena: ['sand', 0.88],
  tk_bamboo: ['bamboo', 0.9], tk_river: ['yard', 0.85],
  nr_fjord: ['meadow', 0.72], nr_village: ['meadow', 0.8],
  ca_keep: ['farm', 0.88], ca_field: ['farm', 0.9],
  sa_port: ['beach', 0.88], sa_isle: ['beach', 0.9],
  hanok: ['yard', 0.85], palace: ['yard', 0.8], sansa: ['forest', 0.8], pogu: ['yard', 0.85], bamboo: ['bamboo', 0.88],
  tr_mud: ['mud', 0.92], st_beach: ['beach', 0.9], st_port: ['dock', 0.85],
  wi_ridge: ['snow', 0.9], ju_jungle: ['jungle', 0.92], du_sand: ['hardpan', 0.92], cy_city: ['concrete', 0.9], sp_moon: ['moon', 0.92]
};
var TF_GT_CELLS = 3.4;   // 질감 한 장이 덮는 칸 수
function tfGroundTex(x, g, view) {
  var gt = TF_GT[g && g.M && g.M.theme]; if (!gt) return;
  var im = tfImg('tex_' + gt[0]); if (!im) return;
  var S = view.S, k = S * TF_GT_CELLS / im.width, p = x.createPattern(im, 'repeat'); if (!p) return;
  var ox = view.ox % (S * TF_GT_CELLS), oy = view.oy % (S * TF_GT_CELLS);
  if (p.setTransform && typeof DOMMatrix !== 'undefined') p.setTransform(new DOMMatrix([k, 0, 0, k, ox, oy]));
  x.save(); x.globalAlpha = gt[1]; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.fillStyle = p; x.fillRect(0, 0, view.W, view.H); x.restore();
  return true;
}
// 그림이 늦게 풀리면 다음 배경 굽기에 들어가게 미리 부름
function tfArtPreload() { for (var th in TF_GT) tfImg('tex_' + TF_GT[th][0]); }
tfArtPreload();

// ---------- PC 양옆 배경: 가로 화면 기둥(body.pcol) 뒤에 장마다 제미나이 풍경 ----------
var TF_SIDE = { cur: null };
function tfSideArt(ch) {
  var b = document.body; if (!b) return;
  var k = typeof TF_ART !== 'undefined' && TF_ART['side_' + ch] ? 'side_' + ch : (TF_ART && TF_ART.side_0 ? 'side_0' : null);
  if (TF_SIDE.cur === k) return; TF_SIDE.cur = k;
  if (!k) { b.style.backgroundImage = ''; return; }
  // 가운데(기둥 쪽)는 어둡게, 바깥은 그림이 살아 보이게
  b.style.backgroundImage = 'radial-gradient(ellipse 60% 95% at 50% 50%, rgba(8,8,20,0.78) 0%, rgba(8,8,20,0.5) 45%, rgba(8,8,20,0.12) 100%), url(' + TF_ART[k] + ')';
  b.style.backgroundSize = 'cover, cover'; b.style.backgroundPosition = 'center, center'; b.style.backgroundRepeat = 'no-repeat';
}
if (typeof chSetTheme === 'function') {
  var tfChSet0 = chSetTheme;
  chSetTheme = function (ch) { tfChSet0(ch); try { tfSideArt(ch || 0); } catch (e) { } };
}
tfSideArt(0);

// ---------- 지을 수 있는 칸 표시: 칸 전체 네모 대신 둥근 받침과 모서리 표시(질감 위에서 모눈종이처럼 보이지 않게) ----------
ruBuildHint = function (x, g, S) {   // v1.9.4 칸만 고른 때는 옅게(판 전체가 모눈종이처럼 보이지 않게), 세울 탑을 고른 때만 또렷하게
  var sel = UIS.sel, type = UIS.preview && UIS.preview.type, want = type ? fdSite(type) : sel && sel.kind === 'cell' ? fdCellSite(g, sel.c, sel.r) : null;
  var strong = !!type, pu = 0.5 + 0.5 * Math.sin(RD.time * 3), r, c, st, a = strong ? S * 0.14 : S * 0.09, w = S * 0.78, lw = Math.max(1.5, S * 0.045), rr = S * 0.16;
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  for (r = 0; r < g.rows; r++) for (c = 0; c < g.cols; c++) {
    st = fdCellSite(g, c, r); if (!st) continue;
    var on = !want || st === want, wat = st === 'water', X = WX(c) + S * 0.11, Y = WY(r) + S * 0.11;
    if (!on) continue;
    // 은은한 받침(가운데가 밝은 둥근 네모)
    x.fillStyle = wat ? 'rgba(190,245,255,' + (strong ? 0.16 + 0.08 * pu : 0.1).toFixed(3) + ')' : 'rgba(255,246,200,' + (strong ? 0.14 + 0.08 * pu : 0.08).toFixed(3) + ')';
    x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, w, rr); else x.rect(X, Y, w, w); x.fill();
    // 모서리 표시 4개(그림자 한 겹 + 흰 선)
    for (var s = strong ? 0 : 1; s < 2; s++) {   // 고른 것 없을 때(전투 시작 안내)는 그림자 없이 옅게
      x.strokeStyle = s ? (wat ? 'rgba(200,248,255,' + (strong ? 0.85 : 0.4) + ')' : 'rgba(255,255,255,' + (strong ? 0.7 + 0.25 * pu : 0.34).toFixed(3) + ')') : 'rgba(30,20,40,0.35)';
      x.lineWidth = s ? (strong ? lw : lw * 0.7) : lw + Math.max(1, S * 0.03);
      var o = s ? 0 : S * 0.01;
      x.beginPath();
      x.moveTo(X + o, Y + a + o); x.lineTo(X + o, Y + o); x.lineTo(X + a + o, Y + o);
      x.moveTo(X + w - a + o, Y + o); x.lineTo(X + w + o, Y + o); x.lineTo(X + w + o, Y + a + o);
      x.moveTo(X + w + o, Y + w - a + o); x.lineTo(X + w + o, Y + w + o); x.lineTo(X + w - a + o, Y + w + o);
      x.moveTo(X + a + o, Y + w + o); x.lineTo(X + o, Y + w + o); x.lineTo(X + o, Y + w - a + o);
      x.stroke();
    }
  }
  x.restore();
};

// ---------- 우두머리 15종 제미나이 그림: 한 장(옆모습, 오른쪽을 봄)을 tf_spr.js 움직임 엔진(tfSprBake)으로 걸음 프레임 ----------
// TF_ART['boss_<적 키>']가 있으면 그 우두머리만 그림으로. 없으면 코드 그림 그대로. 왼쪽으로 갈 때는 뒤집음(옆모습 하나로 세 방향)
var TF_BOSS = {   // 움직임(mo), 몸 높이 배율(h), 발 중심(fx)
  mammothKing: { mo: 'heavy', h: 1.25 }, eg_pharaoh: { mo: 'walk', h: 1.3 }, ro_tyrant: { mo: 'drive', h: 1.2 }, tk_general: { mo: 'heavy', h: 1.3 },
  nr_giant: { mo: 'heavy', h: 1.3 }, ca_giant: { mo: 'heavy', h: 1.3 }, sa_kraken: { mo: 'crawl', h: 1.2 }, jo_imugi: { mo: 'crawl', h: 1.15 }, jo_yong: { mo: 'fly', h: 1.2 },
  tr_landship: { mo: 'drive', h: 1.0 }, st_super: { mo: 'drive', h: 1.0 }, wi_fortress: { mo: 'fly', h: 1.0 }, ju_gunship: { mo: 'drive', h: 1.0 },
  du_king: { mo: 'drive', h: 1.0 }, cy_titan: { mo: 'heavy', h: 1.3 }, sp_mother: { mo: 'fly', h: 0.95 }
};
// v1.8.1 일반 적도 제미나이 그림(en_<키>, 4x2 시트). 우두머리와 같은 길(정지 그림 + 코드 걸음)로 그림. 1장부터 차례로
var TF_ENI = {
  caveman: { mo: 'walk', h: 1.0 }, cshaman: { mo: 'walk', h: 1.0 }, hunter: { mo: 'walk', h: 1.0 }, mammoth: { mo: 'heavy', h: 0.98 },
  sabertooth: { mo: 'walk', h: 0.85 }, rhino: { mo: 'heavy', h: 0.85 }, ptero: { mo: 'fly', h: 0.85 }, raft: { mo: 'drive', h: 0.85 },
  eg_spear: { mo: 'walk', h: 1.0 }, eg_scorp: { mo: 'crawl', h: 0.8 }, eg_vulture: { mo: 'fly', h: 0.85 }, eg_sphinx: { mo: 'heavy', h: 0.95 },
  eg_ghost: { mo: 'fly', h: 1.0 }, eg_priest: { mo: 'walk', h: 1.05 }, eg_mummy: { mo: 'walk', h: 1.0 }, eg_boat: { mo: 'drive', h: 1.0 },
  ro_legion: { mo: 'walk', h: 1.0 }, ro_horse: { mo: 'walk', h: 1.0 }, ro_eagle: { mo: 'fly', h: 0.85 }, ro_glad: { mo: 'walk', h: 1.0 },
  ro_spy: { mo: 'walk', h: 1.0 }, ro_medic: { mo: 'walk', h: 1.0 }, ro_eleph: { mo: 'heavy', h: 1.05 }, ro_galley: { mo: 'drive', h: 1.0 },
  tk_spear: { mo: 'walk', h: 1.0 }, tk_cav: { mo: 'walk', h: 1.0 }, tk_kite: { mo: 'fly', h: 0.9 }, tk_shield: { mo: 'walk', h: 0.95 },
  tk_ninja: { mo: 'walk', h: 1.0 }, tk_drum: { mo: 'walk', h: 1.0 }, tk_tower: { mo: 'drive', h: 1.1 }, tk_junk: { mo: 'drive', h: 1.0 },
  nr_raider: { mo: 'walk', h: 1.0 }, nr_wolf: { mo: 'walk', h: 0.8 }, nr_raven: { mo: 'fly', h: 0.8 }, nr_shield: { mo: 'walk', h: 1.0 },
  nr_pelt: { mo: 'walk', h: 1.0 }, nr_horn: { mo: 'walk', h: 1.0 }, nr_troll: { mo: 'heavy', h: 1.1 }, nr_ship: { mo: 'drive', h: 1.0 }, nr_wisp: { mo: 'fly', h: 0.7 },
  ca_foot: { mo: 'walk', h: 1.0 }, ca_rider: { mo: 'walk', h: 1.0 }, ca_gargoyle: { mo: 'fly', h: 0.9 }, ca_knight: { mo: 'walk', h: 1.05 }, ca_thief: { mo: 'walk', h: 1.0 },
  ca_monk: { mo: 'walk', h: 1.0 }, ca_ram: { mo: 'drive', h: 0.95 }, ca_boat: { mo: 'drive', h: 0.95 }, ca_tower: { mo: 'drive', h: 1.15 },
  sa_pirate: { mo: 'walk', h: 1.0 }, sa_parrot: { mo: 'fly', h: 0.8 }, sa_runner: { mo: 'walk', h: 1.1 }, sa_cart: { mo: 'drive', h: 0.85 }, sa_brute: { mo: 'walk', h: 1.05 },
  sa_ghost: { mo: 'fly', h: 1.0 }, sa_cook: { mo: 'walk', h: 1.0 }, sa_ship: { mo: 'drive', h: 1.1 }, sa_ghostship: { mo: 'drive', h: 1.05 }, sa_shark: { mo: 'drive', h: 0.85 },
  jo_raider: { mo: 'walk', h: 1.0 }, jo_fox: { mo: 'walk', h: 0.85 }, jo_crow: { mo: 'fly', h: 0.8 }, jo_bulga: { mo: 'heavy', h: 0.95 },
  jo_egg: { mo: 'fly', h: 0.8 }, jo_tal: { mo: 'walk', h: 1.05 }, jo_tiger: { mo: 'walk', h: 0.9 }, jo_ship: { mo: 'drive', h: 1.05 },
  tr_rifle: { mo: 'walk', h: 1.0 }, tr_horse: { mo: 'walk', h: 1.0 }, tr_plane: { mo: 'fly', h: 0.85 }, tr_mk1: { mo: 'drive', h: 0.95 }, tr_gas: { mo: 'walk', h: 1.0 },
  tr_medic: { mo: 'drive', h: 0.95 }, tr_tractor: { mo: 'drive', h: 0.95 }, tr_boat: { mo: 'drive', h: 0.95 }, tr_zep: { mo: 'fly', h: 1.0 },
  st_rifle: { mo: 'walk', h: 1.0 }, st_jeep: { mo: 'drive', h: 0.85 }, st_fighter: { mo: 'fly', h: 0.85 }, st_tank: { mo: 'drive', h: 0.95 }, st_sniper: { mo: 'crawl', h: 0.85 },
  st_supply: { mo: 'drive', h: 0.95 }, st_ht: { mo: 'drive', h: 0.95 }, st_landing: { mo: 'drive', h: 0.95 }, st_bomber: { mo: 'fly', h: 1.0 }, st_sub: { mo: 'drive', h: 0.95 },
  wi_rifle: { mo: 'walk', h: 1.0 }, wi_bike: { mo: 'drive', h: 0.85 }, wi_heli: { mo: 'fly', h: 0.9 }, wi_apc: { mo: 'drive', h: 0.95 },
  wi_ghost: { mo: 'walk', h: 0.9 }, wi_truck: { mo: 'drive', h: 0.95 }, wi_tank: { mo: 'drive', h: 0.95 }, wi_boat: { mo: 'drive', h: 0.9 },
  ju_rifle: { mo: 'walk', h: 1.0 }, ju_bike: { mo: 'drive', h: 0.85 }, ju_heli: { mo: 'fly', h: 0.9 }, ju_croc: { mo: 'heavy', h: 0.8 },
  ju_tunnel: { mo: 'crawl', h: 0.9 }, ju_truck: { mo: 'drive', h: 0.95 }, ju_apc: { mo: 'drive', h: 0.95 }, ju_boat: { mo: 'drive', h: 0.95 },
  du_rifle: { mo: 'walk', h: 1.0 }, du_jeep: { mo: 'drive', h: 0.85 }, du_drone: { mo: 'fly', h: 0.7 }, du_tank: { mo: 'drive', h: 0.95 },
  du_missile: { mo: 'fly', h: 0.7 }, du_truck: { mo: 'drive', h: 0.95 }, du_mech: { mo: 'heavy', h: 1.05 }, du_boat: { mo: 'drive', h: 0.9 },
  sp_grunt: { mo: 'walk', h: 1.0 }, sp_hopper: { mo: 'walk', h: 0.85 }, sp_saucer: { mo: 'fly', h: 0.8 }, sp_walker: { mo: 'heavy', h: 1.05 }, sp_cloak: { mo: 'walk', h: 1.0 },
  sp_blob: { mo: 'crawl', h: 0.85 }, sp_blobS: { mo: 'crawl', h: 0.85 }, sp_crusher: { mo: 'heavy', h: 1.05 }, sp_cruiser: { mo: 'fly', h: 1.0 }, sp_ray: { mo: 'drive', h: 0.85 },
  cy_drone: { mo: 'fly', h: 0.7 }, cy_bike: { mo: 'drive', h: 0.85 }, cy_swarm: { mo: 'fly', h: 0.8 }, cy_mech: { mo: 'heavy', h: 1.05 }, cy_cloak: { mo: 'walk', h: 1.0 },
  cy_fixer: { mo: 'drive', h: 0.9 }, cy_boat: { mo: 'drive', h: 0.9 }, cy_tank: { mo: 'drive', h: 0.95 }, cy_missile: { mo: 'fly', h: 0.7 }
};
if (typeof TF_ART !== 'undefined' && TF_ART.en_sp_blob && !TF_ART.en_sp_blobS) TF_ART.en_sp_blobS = TF_ART.en_sp_blob;
if (typeof TF_ART !== 'undefined' && TF_ART.en_du_missile && !TF_ART.en_cy_missile) TF_ART.en_cy_missile = TF_ART.en_du_missile;   // 미래 도시 미사일은 사막 순항 미사일 그림을 같이 쓴다   // 분열한 작은 점액은 같은 그림(크기는 ENEMIES.size)
for (var tfEk in TF_ENI) if (typeof TF_ART !== 'undefined' && TF_ART['en_' + tfEk] && !TF_BOSS[tfEk]) { TF_BOSS[tfEk] = TF_ENI[tfEk]; TF_BOSS[tfEk].en = 1; }
var TF_BIMG = {};
function tfBossImg(k) {
  var src = TF_BOSS[k] && typeof TF_ART !== 'undefined' && (TF_ART['boss_' + k] || TF_ART['en_' + k]); if (!src) return null;
  var o = TF_BIMG[k];
  if (!o) {
    o = TF_BIMG[k] = new Image();
    o.onload = function () { o.ok = 1; if (typeof tfSprReady === 'function') tfSprReady(k); };   // 코드 그림으로 만들어 둔 프레임, 아이콘을 지움
    o.src = src;
  }
  return o.ok ? o : null;
}
function tfBossFrames(k, S) {
  var im = tfBossImg(k); if (!im || typeof tfSprBake !== 'function') return null;
  var E = ENEMIES[k], B = TF_BOSS[k], vis = enVis(E), asp = im.width / im.height, H = vis * S * B.h * (B.en ? 1 : 0.88) * (asp > 1.3 ? Math.sqrt(1.3 / asp) : 1), n = TF_SPR_NF;   // 옆으로 긴 그림(전차, 비행선)은 길을 덜 가리게 조금 작게
  var V = tfSprBake(im, H, B.fx || 0.5, 1, n, B.mo);
  return { fr: V.fr, wh: V.wh, n: n, h: vis * S, views: { s: V, f: V, b: V }, img: 1, icon: V.fr[0] };
}
(function () {
  if (typeof enemyFrames !== 'function') return;
  var f0 = enemyFrames;
  enemyFrames = function (k, S) {
    if (TF_BOSS[k]) { var key = k + ':' + Math.round(S); if (EN_SPR[key]) return EN_SPR[key]; var b = tfBossFrames(k, S); if (b) return (EN_SPR[key] = b); }
    return f0(k, S);
  };
  for (var k in TF_BOSS) tfBossImg(k);
  // 그림 적은 옆모습 한 장이라 위에서 본 탈것처럼 진행 방향으로 돌리지 않음(세로 길에서 전차가 물구나무서지 않게)
  if (typeof ruTopK === 'function') { var rt0 = ruTopK; ruTopK = function (k) { return TF_BOSS[k] && tfBossImg(k) ? false : rt0(k); }; }
})();

// ---------- 장 고르기 카드: 코드 실루엣 대신 장 풍경 그림(가운데 띠를 잘라 쓰고 왼쪽은 글자가 읽히게 어둡게) ----------
var TF_CHART = {};
if (typeof chArt === 'function') {
  var tfChArt0 = chArt;
  chArt = function (ch, w, h) {
    var key = ch + ':' + w + 'x' + h; if (TF_CHART[key]) return TF_CHART[key];
    var im = tfImg('side_' + ch); if (!im) return tfChArt0(ch, w, h);
    try {
      var c = mkC(w, h), x = cx2(c), sw = im.width, sh = Math.min(im.height, sw * h / w), sy = (im.height - sh) * 0.42;
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(im, 0, sy, sw, sh, 0, 0, w, h);
      var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(10,8,24,0.82)'); g.addColorStop(0.45, 'rgba(10,8,24,0.45)'); g.addColorStop(0.75, 'rgba(10,8,24,0.05)'); g.addColorStop(1, 'rgba(10,8,24,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      return (TF_CHART[key] = c.toDataURL('image/jpeg', 0.86));
    } catch (e) { return tfChArt0(ch, w, h); }
  };
  for (var tfc = 1; tfc <= 15; tfc++) tfImg('side_' + tfc);
}

// ---------- 움직임과 타격감(팀장 11/30 "이동시 타격시 방어시 움직임과 타격감") ----------
// 1) 막힐 때: 방책이나 병사에 막힌 땅 적은 뒤로 움츠렸다 들이받음. 부딪는 순간 먼지, 별, 작은 흔들림, 나무, 쇠 소리
// 2) 무거운 우두머리 그림은 걸음마다 땅이 울림
// 그림 위치만 잠깐 옮기고(판정 위치 그대로) 그린 뒤 되돌림
var TF_FEEL = { sndT: 0 };
function tfFeelSnd(k, v) { if (RD.time - TF_FEEL.sndT < 0.14) return; TF_FEEL.sndT = RD.time; sfx(k, v); }
function tfLunge(e, time) {
  var per = e.boss ? 1.05 : 0.72, ph = ((time + e.anim * 3) % per) / per, o;
  if (ph < 0.5) o = -0.07 * Math.sin(ph / 0.5 * Math.PI / 2);   // 움츠림
  else if (ph < 0.62) { var u = (ph - 0.5) / 0.12; o = -0.07 + 0.25 * u * u; }   // 들이받음(점점 빠르게)
  else o = 0.18 * Math.pow(1 - (ph - 0.62) / 0.38, 2);   // 되밀려 돌아옴
  return { o: o, ph: ph };
}
(function () {
  if (typeof drawEnemy !== 'function') return;
  var d0 = drawEnemy;
  drawEnemy = function (x, g, e, S, time) {
    var b = e.blocked;
    if (!b || e.dead || e.fly || e.stunT > 0 || e.kneel) { e.lgP = 0; return d0(x, g, e, S, time); }
    var L = tfLunge(e, time), k = Math.min(1.6, 0.7 + (e.size || 0.6) * 0.5), dx = (e.dirx || 0) * L.o * k, dy = (e.diry || 0) * L.o * k;
    if (e.lgP && e.lgP < 0.62 && L.ph >= 0.62 && ruLive() && !RD.lowFx) {
      // 부딪는 순간: 맞닿은 자리에 먼지와 별, 우두머리는 화면이 쿵
      var cx = e.x + (e.dirx || 0) * 0.3 * k, cy = e.y + (e.diry || 0) * 0.3 * k, wall = b.mhp != null && b.d != null;
      fxPuffs(cx, cy, 0.15, e.boss ? 6 : 3, ['#e8d8b8', '#cbb48c', '#fff4dc'], 1.4, 0.07 + 0.03 * k, 0.45, 0);
      fxTwinkles(cx, cy, 0.35, e.boss ? 4 : 2, ['#ffffff', '#ffe066'], 1.8, 0.05, 0.3, 0);
      if (e.boss) fxShake(0.07); else if ((e.size || 0) > 0.9) fxShake(0.02);
      tfFeelSnd(wall ? 'wood' : 'clash', e.boss ? 0.5 : 0.22);
      b.tfHitAt = RD.time;
    }
    e.lgP = L.ph;
    var ox = e.x, oy = e.y; e.x += dx; e.y += dy;
    try { d0(x, g, e, S, time); } finally { e.x = ox; e.y = oy; }
  };
})();
(function () {
  if (typeof tfStepDust !== 'function') return;
  var s0 = tfStepDust;
  tfStepDust = function (g, e, idx, n, S) {
    var was = e._dIdx; s0(g, e, idx, n, S);
    if (e.boss && e._dIdx !== was && e._dIdx >= 0 && TF_BOSS[e.k] && TF_BOSS[e.k].mo === 'heavy' && EN_SPR[e.k + ':' + Math.round(S)] && EN_SPR[e.k + ':' + Math.round(S)].img) {
      fxShake(0.035); tfFeelSnd('stomp', 0.18);
      fxPuffs(e.x, e.y, 0.02, 3, ['#d8c8a8', '#bfa880'], 1.1, 0.12, 0.5, 0);
    }
  };
})();

// ---------- 외곽선 통일(방향 문서 v1.8 6번): 탑과 적의 테두리 먹색을 한 색으로. 굵기는 art_tower3.js olr ----------
var TF_OL = '#22182a';
T3_OL = TF_OL; TF_INK = TF_OL;

// ---------- 타이틀 그림: TF_ART.title(세로 9:16 제미나이 그림)이 있으면 코드 그림 대신. 위쪽은 제목 글자 자리 ----------
if (typeof uiTitleArt2 === 'function') {
  var tfTitle0 = uiTitleArt2;
  uiTitleArt2 = function (c) {
    var im = tfImg('title');
    if (!im) {
      tfTitle0(c);
      var o = TF_IMG.title; if (o && !o.tfHook) { o.tfHook = 1; o.addEventListener('load', function () { var cv = document.getElementById('titleCv'); if (cv) try { uiTitleArt2(cv); } catch (e) { } }); }
      return;
    }
    var W = c.width, H = c.height, x = cx2(c), k = Math.max(W / im.width, H / im.height), dw = im.width * k, dh = im.height * k;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(im, (W - dw) / 2, Math.min(0, (H - dh) * 0.6), dw, dh);
    var g = x.createLinearGradient(0, 0, 0, H * 0.4); g.addColorStop(0, 'rgba(6,8,26,0.55)'); g.addColorStop(1, 'rgba(6,8,26,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H * 0.4);   // 제목이 읽히게 위를 살짝 어둡게
    var b = x.createLinearGradient(0, H * 0.72, 0, H); b.addColorStop(0, 'rgba(6,6,16,0)'); b.addColorStop(1, 'rgba(6,6,16,0.6)'); x.fillStyle = b; x.fillRect(0, H * 0.72, W, H * 0.28);   // 아래 단추 자리
  };
  tfImg('title');
}

// ---------- 제미나이 비평 반영(11/30): 땅과 소품을 조금 가라앉혀 탑, 적, 탄이 또렷하게. 질감을 깐 테마만 채도 16% 낮춤 ----------
var TF_CALM = 0.16;
(function () {
  if (typeof renderBackground !== 'function') return;
  var r0 = renderBackground;
  renderBackground = function (g, view) {
    var c = r0(g, view);
    try { if (TF_GT[g.M.theme] && tfImg('tex_' + TF_GT[g.M.theme][0])) { var x = cx2(c); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'saturation'; x.globalAlpha = TF_CALM; x.fillStyle = '#808080'; x.fillRect(0, 0, c.width, c.height); x.restore(); } } catch (e) { }
    return c;
  };
})();

// ---------- 탑 받침 그림(제미나이, ped_*): 시대와 단계에 맞는 받침. 1단계는 예전처럼 흙자리 ----------
//   1장(석기) 통나무 / 2~8장과 시대 밖 환상 탑(활, 마법, 연금 등 99) 돌(2~3단계), 사암(4~5), 대리석(6) / 9~12장 강철 / 13~15장 미래 금속
var TF_PED_KEY = null, TF_PED_ASP = { stone: 1, sand: 1, marble: 1, log: 1, steel: 1, scifi: 1 };
function tfPedOf(key, L) {
  var e = typeof tfEraOf === 'function' ? tfEraOf(key) : 99;
  if (e <= 1) return 'log';
  if (e <= 8 || e >= 99) return L >= 6 ? 'marble' : L >= 4 ? 'sand' : 'stone';
  return e <= 12 ? 'steel' : 'scifi';
}
(function () {
  if (typeof t3StageBack !== 'function' || typeof t3Make !== 'function') return;
  var mk0 = t3Make, sb0 = t3StageBack, left = 0;
  t3Make = function (key) { var k0 = TF_PED_KEY; TF_PED_KEY = key; try { return mk0.apply(this, arguments); } finally { TF_PED_KEY = k0; } };
  // 그림 한 장으로 받침: 윗면 가운데(그림 높이의 34% 지점)가 탑 몸체 자리(-ph)에 오게 놓음. 단위 좌표(sz = 1)
  function pedDraw(x, im, L, ph, f) {
    var w = 1.04 * f, h = w * im.height / im.width * 1.1, yb = h * 0.66 - ph;
    x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, -w / 2, yb - h, w, h); x.restore();
  }
  function pedFor(L) { return L >= 2 && TF_PED_KEY ? tfImg('ped_' + tfPedOf(TF_PED_KEY, L)) : null; }
  t3StageBack = function (x, L, B, rnd, col) {
    var im = pedFor(L); if (!im) return sb0(x, L, B, rnd, col);
    var ph = T3_PH[L] || 0; pedDraw(x, im, L, ph, L >= 6 ? 1.1 : L >= 4 ? 1.05 : 1);
    if (L >= 4) { x.beginPath(); x.ellipse(0, -ph, 0.29, 0.145, 0, 0, Math.PI * 2); x.strokeStyle = rgba(BRC[B].flag, 0.6); x.lineWidth = 0.022; x.setLineDash([0.05, 0.035]); x.stroke(); x.setLineDash([]); }   // 갈래 표시(파랑, 분홍)
    return ph;
  };
  // 예전 탑(활, 투석기, 병영, 대포 등 art_tower.js): 크림색 원통 대신 같은 받침 그림. 스킨을 쓰면 예전대로
  if (typeof twStageBack === 'function' && typeof towerSpr === 'function') {
    var ts0 = towerSpr, tb0 = twStageBack;
    towerSpr = function (type) { var k0 = TF_PED_KEY; TF_PED_KEY = type; try { return ts0.apply(this, arguments); } finally { TF_PED_KEY = k0; } };
    twStageBack = function (xb, gx, gy, sz, L, B, rnd) {
      var im = TW_SK ? null : pedFor(L); if (!im) return tb0(xb, gx, gy, sz, L, B, rnd);
      var ph = stagePh(L), ry = 0.52 * 0.56;
      xb.save(); xb.translate(gx, gy); xb.scale(sz, sz); pedDraw(xb, im, L, ph, L >= 6 ? 1.12 : L >= 4 ? 1.05 : 1);
      if (L >= 4 && L < 6) { xb.beginPath(); xb.ellipse(0, -ph, 0.29, 0.145, 0, 0, Math.PI * 2); xb.strokeStyle = rgba(BRC[B].flag, 0.6); xb.lineWidth = 0.022; xb.setLineDash([0.05, 0.035]); xb.stroke(); xb.setLineDash([]); }
      xb.restore();
      if (L >= 4) [-1, 1].forEach(function (sd) { twPillar(xb, gx + sd * 0.52 * sz * 0.78, gy - ph * sz - ry * sz * 0.5, sz, L, B, rnd, 1); });
    };
    if (typeof twStage6Base === 'function') { var t6 = twStage6Base; twStage6Base = function (xb, gx, gy, sz, B, rnd) { if (TW_SK || !pedFor(6)) t6(xb, gx, gy, sz, B, rnd); }; }
  }
  Object.keys(TF_PED_ASP).forEach(function (k) {
    if (typeof TF_ART === 'undefined' || !TF_ART['ped_' + k]) return;
    left++; tfImg('ped_' + k);
    TF_IMG['ped_' + k].addEventListener('load', function () { if (--left === 0 && typeof twSkinReset === 'function') twSkinReset(); });
  });
})();

// ---------- v1.8.1 탑 본체 그림(제미나이, tw_<탑><0 기본|1 갈래 A|2 갈래 B>)과 사수 그림(cr_<사수><0 준비|1 던짐>) ----------
//   원래 그리기 함수는 빈 캔버스에 돌려 움직이는 조각(큰 창 등)과 정보만 얻고, 본체는 그림 한 장으로 바꿈. 사수, 불, 눈 자리는 그림 비율 좌표(0~1)
//   w: 그림 폭(단위), yb: 그림 아래 끝 높이(받침 윗면 기준, 아래로 +)
var TF_TWI = {
  sling: { draw: 'tfSlingDraw', w: [0.92, 0.9, 1.02], crew: 'sling', men: [[[0.5, 0.14]], [[0.44, 0.52]], [[0.3, 0.5], [0.68, 0.52]]] },
  spear: { draw: 'tfSpearDraw', w: [1.0, 1.0, 1.05], crew: 'spear', men: [[[0.46, 0.92]], [[0.12, 0.96]], [[0.36, 0.66], [0.66, 0.66]]], big: [null, [0.47, 0.1], null] },
  bonfire: { draw: 'tfFireDraw', w: [0.86, 0.86, 1.0], fires: [[[0.5, 0.6, 1.1]], [[0.43, 0.13, 1.15]], [[0.17, 0.22, 0.62], [0.83, 0.22, 0.62], [0.52, 0.8, 0.62]]] },
  totem: { draw: 'tfTotemDraw', w: [0.72, 0.98, 0.56], eyes: [[[0.45, 0.42], [0.63, 0.42]], [[0.25, 0.17], [0.35, 0.17]], [[0.49, 0.19], [0.69, 0.19]]], drum: [null, [0.72, 0.45], null] }
};
var TF_CREW_H = 0.66;
function tfTwSpr(key, L, B, S) {
  var C = TF_TWI[key], ti = L >= 4 ? (B ? 2 : 1) : 0, im = tfImg('tw_' + key + ti), draw0 = C && typeof window !== 'undefined' ? TF_TWI_FN[key] : null;
  if (!im || !draw0) return null;
  var c0 = C.crew ? tfImg('cr_' + C.crew + '0') : null, c1 = C.crew ? tfImg('cr_' + C.crew + '1') : null;
  if (C.crew && (!c0 || !c1)) c0 = c1 = null;   // 사수 그림이 아직이면 코드 사수
  return t3Make(key, L, B, S, function (D) {
    var dm = cx2(mkC(4, 4)), sv = [D.b, D.f, D.g]; D.b = D.f = D.g = dm;
    var r; try { r = draw0(D) || {}; } finally { D.b = sv[0]; D.f = sv[1]; D.g = sv[2]; }
    var w = C.w[ti], h = w * im.height / im.width, yb = 0.1, P = function (q) { return [(q[0] - 0.5) * w, yb - (1 - q[1]) * h]; };
    D.b.save(); D.b.imageSmoothingEnabled = true; D.b.imageSmoothingQuality = 'high'; D.b.drawImage(im, -w / 2, yb - h, w, h); D.b.restore();
    if (C.men) {
      var men = C.men[ti].map(P); if (L >= 6 && ti === 2 && key === 'sling') men.push([0.02 * w, men[0][1] - 0.02]);
      r.men = men; r.mounts = men.map(function (m) { return [m[0] + 0.12, m[1] - TF_CREW_H * 0.8]; });
      if (c0) [c0, c1].forEach(function (ci, n) { var cw = TF_CREW_H * ci.width / ci.height; D.part('man' + n, [-cw * 0.5, -TF_CREW_H, cw * 0.5, 0.01], function (x) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(ci, -cw * 0.5, -TF_CREW_H, cw, TF_CREW_H); }, 0); });
    }
    if (C.big && C.big[ti] && r.big) { r.big = P(C.big[ti]); r.mounts = [r.big]; }
    if (C.fires) { r.fires = C.fires[ti].map(function (q) { var p = P(q); return [p[0], p[1], q[2]]; }); r.mounts = r.fires.map(function (q) { return [q[0], q[1] - 0.25]; }); }
    if (C.eyes) { r.eyes = C.eyes[ti].map(P); r.h = h * 0.85; r.drum = C.drum[ti] ? P(C.drum[ti]) : null; r.mounts = [[0, -h * 0.6]]; }
    return r;
  });
}
var TF_TWI_FN = {};
(function () {
  var fns = { sling: typeof tfSlingDraw === 'function' && tfSlingDraw, spear: typeof tfSpearDraw === 'function' && tfSpearDraw, bonfire: typeof tfFireDraw === 'function' && tfFireDraw, totem: typeof tfTotemDraw === 'function' && tfTotemDraw };
  var keys = [], left = 0;
  Object.keys(TF_TWI).forEach(function (k) {
    if (!fns[k] || !TW_EXT[k] || typeof TF_ART === 'undefined' || !TF_ART['tw_' + k + '0']) return;
    TF_TWI_FN[k] = fns[k]; var s0 = TW_EXT[k].spr;
    TW_EXT[k].spr = function (L, B, S) { return tfTwSpr(k, L, B, S) || s0(L, B, S); };
    [0, 1, 2].forEach(function (i) { keys.push('tw_' + k + i); });
    if (TF_TWI[k].crew) [0, 1].forEach(function (i) { keys.push('cr_' + TF_TWI[k].crew + i); });
  });
  keys.forEach(function (k) { if (!TF_ART[k]) return; left++; tfImg(k); TF_IMG[k].addEventListener('load', function () { if (--left === 0 && typeof twSkinReset === 'function') twSkinReset(); }); });
})();

// ---------- v1.8.2 2장 이후 시대 탑 본체 그림(tw_<탑><0 기본|1 갈래 A|2 갈래 B>) ----------
//   원래 그리기 함수를 그대로 돌려 조각(무기, 사수)과 정보(조준점, 빛, 깃발)를 얻은 뒤, 몸체 캔버스(b, f)는 지우고 그 자리(픽셀 상자)에 그림을 맞춰 넣음
//   k: 상자 대비 크기, dy: 아래로 옮김(단위). men, glow, gun: 그림 비율 좌표(0~1)로 자리를 다시 정할 때
var TF_TWX = {
  chariot: { crew: 'egarcher', ch: 0.5, k: [1.25, 1.3, 1.25], men: [[[0.62, 0.42]], [[0.66, 0.6]], [[0.4, 0.32], [0.66, 0.32]]], crewless: [0, 0, 0] },
  obelisk: { k: [1.05, 1.1, 1.0], glow: [[[0.5, 0.06, 0.16]], [[0.5, 0.12, 0.3]], [[0.27, 0.07, 0.16], [0.79, 0.12, 0.16]]] },
  scorpio: { crew: 'legion', gun: [[0.42, 0.08], [0.45, 0.32], [0.47, 0.3]], men: [[[0.2, 0.92]], [[0.24, 0.48]], [[0.26, 0.45]]] },
  onager: { crew: 'legion', gun: [[0.45, 0.5], [0.42, 0.5], [0.45, 0.45]], men: [[[0.84, 0.9]], [[0.1, 0.8]], [[0.12, 0.55]]] },
  barracks: {},
  repeater: { crew: 'cone', crew1: 'cone0', gun: [[0.45, 0.3], [0.47, 0.3], [0.47, 0.17]], men: [[[0.66, 0.5]], [[0.68, 0.45]], [[0.68, 0.3]]] },
  firecart: { crew: 'torch', gun: [[0.5, 0.22], [0.42, 0.35], [0.5, 0.35]], men: [[[0.14, 0.86]], [[0.12, 0.9]], [[0.1, 0.85]]] },
  runestone: { glow: [[[0.5, 0.42, 0.2]], [[0.55, 0.5, 0.2]], [[0.5, 0.35, 0.2], [0.2, 0.58, 0.12], [0.82, 0.58, 0.12]]] },
  brazier: { k: [1.0, 1.0, 1.05], glow: [[[0.5, 0.12, 0.22]], [[0.5, 0.1, 0.28]], [[0.25, 0.3, 0.16], [0.6, 0.22, 0.16]]] },
  hourglass: { k: [1.0, 1.0, 1.0], glow: [[[0.5, 0.42, 0.16]], [[0.5, 0.42, 0.18]], [[0.5, 0.35, 0.24]]] },
  railgun: { k: [1.0, 1.0, 1.0], glow: [[[0.8, 0.2, 0.16]], [[0.85, 0.18, 0.2]], [[0.88, 0.2, 0.16]]] },
  winterhorn: { glow: [[[0.1, 0.12, 0.18]], [[0.25, 0.12, 0.2]], [[0.04, 0.12, 0.16], [0.96, 0.12, 0.16]]] },
  crossbow: { crew: 'kettle', gun: [[0.45, 0.16], [0.45, 0.1], [0.76, 0.16]], men: [[[0.25, 0.28]], [[0.3, 0.22]], [[0.25, 0.3]]] },
  trebuchet: { gun: [[0.4, 0.08], [0.45, 0.12], [0.42, 0.1]] },
  fort: { gun: [[0.33, 0.3], [0.5, 0.16], [0.32, 0.26]], gun2: [[0.74, 0.2], null, [0.78, 0.14]] },
  galleon: { k: [1.1, 1.15, 1.15] },
  mortar: { gun: [[0.5, 0.5], [0.5, 0.68], [0.45, 0.55]] },
  shrine: { k: [1.1, 1.15, 1.15], clear: ['strips', 'candles', 'hang', 'flags', 'seal'], drum: [null, null, [0.76, 0.72]], orb: [null, [0.5, 0.8], null] }
};
function tfPxBox(c) {
  var w = c.width, h = c.height, d = cx2(c).getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (var y = 0; y < h; y += 2) for (var x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1 + 2, y1 + 2];
}
function tfTwxSpr(key, L, B, S) {
  var C = TF_TWX[key], ti = L >= 4 ? (B ? 2 : 1) : 0, im = tfImg('tw_' + key + ti), draw0 = typeof T3_DRAW !== 'undefined' && T3_DRAW[key];
  if (!im || !draw0) return null;
  return t3Make(key, L, B, S, function (D) {
    var r = draw0(D) || {}, m = D.b.getTransform(), u = m.a, ox = m.e, oy = m.f, bb = null;
    [D.b, D.f].forEach(function (x) { var q = tfPxBox(x.canvas); if (q) bb = bb ? [Math.min(bb[0], q[0]), Math.min(bb[1], q[1]), Math.max(bb[2], q[2]), Math.max(bb[3], q[3])] : q; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, x.canvas.width, x.canvas.height); x.restore(); });
    if (!bb) bb = [ox - u * 0.4, oy - u * 0.9, ox + u * 0.4, oy];
    var bx0 = (bb[0] - ox) / u, bx1 = (bb[2] - ox) / u, by0 = (bb[1] - oy) / u, by1 = (bb[3] - oy) / u, bw = bx1 - bx0, bh = by1 - by0;
    var asp = im.width / im.height, k = (C.k && C.k[ti]) || 1, h = Math.min(bh, bw / asp) * k, w = h * asp, cx = (bx0 + bx1) / 2, yb = Math.min(0.1, by1) + (C.dy || 0);
    var P = function (q) { return [cx + (q[0] - 0.5) * w, yb - (1 - q[1]) * h]; };
    D.b.save(); D.b.imageSmoothingEnabled = true; D.b.imageSmoothingQuality = 'high'; D.b.drawImage(im, cx - w / 2, yb - h, w, h); D.b.restore();
    if (C.men && r.men) { r.men = C.men[ti].map(P); r.mounts = r.men.map(function (q) { return [q[0] + 0.15, q[1] - 0.45]; }); }
    var c0 = C.crew ? tfImg('cr_' + C.crew + '0') : null, c1 = C.crew ? tfImg('cr_' + (C.crew1 || C.crew + '1')) : null, chh = C.ch || 0.56;
    if (r.men && c0 && c1 && c0.width && c1.width) {   // 코드 병사 대신 제미나이 사수 그림(준비, 쏨)
      [c0, c1].forEach(function (ci, n) { var cw = chh * ci.width / ci.height; D.part('man' + n, [-cw * 0.5, -chh, cw * 0.5, 0.01], function (x) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(ci, -cw * 0.5, -chh, cw, chh); }, 0); });
      r.mounts = r.men.map(function (q) { return [q[0] + 0.1, q[1] - chh * 0.8]; });
    }
    if (C.glow) { r.glow = C.glow[ti].map(function (q) { var p = P(q); return [p[0], p[1], q[2], (r.glow && r.glow[0] && r.glow[0][3]) || '#ffd24a']; }); r.mounts = [[r.glow[0][0], r.glow[0][1]]]; }
    if (C.gun && r.gun) { r.gun = P(C.gun[ti]); }
    if (C.gun2 && r.gun2) { r.gun2 = C.gun2[ti] ? P(C.gun2[ti]) : null; }
    if (C.clear) C.clear.forEach(function (q) { if (r[q] != null) r[q] = Array.isArray(r[q]) ? [] : null; });
    if (C.drum && r.drum) { var dp = C.drum[ti] ? P(C.drum[ti]) : null; r.drum = dp ? [dp[0], dp[1], r.drum[2]] : null; }
    if (C.orb && r.orbit && C.orb[ti]) { var op = P(C.orb[ti]); r.orbit.c = op; }
    if (r.flags) r.flags = []; if (r.fires) r.fires = []; r.door = null; r.bug = null;   // 그림에 이미 깃발, 불, 문이 그려져 있음
    if (!r.mounts || C.gun) r.mounts = r.gun ? [[r.gun[0], r.gun[1]]] : (r.mounts || [[cx, yb - h * 0.6]]);
    return r;
  });
}
(function () {
  var keys = [], left = 0;
  Object.keys(TF_TWX).forEach(function (k) {
    if (!TW_EXT[k] || typeof TF_ART === 'undefined' || !TF_ART['tw_' + k + '0']) return;
    var s0 = TW_EXT[k].spr; TW_EXT[k].spr = function (L, B, S) { return tfTwxSpr(k, L, B, S) || s0(L, B, S); };
    [0, 1, 2].forEach(function (i) { keys.push('tw_' + k + i); });
    if (TF_TWX[k].crew) [0, 1].forEach(function (i) { keys.push('cr_' + TF_TWX[k].crew + i); });
  });
  keys.forEach(function (k) { if (!TF_ART[k]) return; left++; tfImg(k); TF_IMG[k].addEventListener('load', function () { if (--left === 0 && typeof twSkinReset === 'function') twSkinReset(); }); });
})();

// ---------- v1.8.2 현대 포탑(9~15장) 받침 그림: art_tower2.js t2Spr가 부름. 포탑(돌아가는 무기)은 그대로 코드 ----------
//   i: 1, 2, 3단계 / 갈래 A(4~5) / 갈래 B(4~5) / 6단계. w: 그림 폭(단위), fy: 윗면 가운데 높이(그림 높이 비율)
var TF_T2B = [{ w: 0.98, fy: 0.52 }, { w: 1.0, fy: 0.435 }, { w: 1.06, fy: 0.384 }, { w: 1.12, fy: 0.4 }, { w: 1.14, fy: 0.386 }, { w: 1.16, fy: 0.392 }];
function tfT2Base(L, B) {
  var i = L <= 3 ? L - 1 : L === 6 ? 5 : B ? 4 : 3, im = typeof TF_ART !== 'undefined' && TF_ART['t2b_' + i] ? tfImg('t2b_' + i) : null;
  if (!im || !im.width) return null;
  return { im: im, w: TF_T2B[i].w * (L >= 4 ? 1 + (L - 4) * 0.03 : 1), fy: TF_T2B[i].fy };
}
(function () {
  if (typeof TF_ART === 'undefined' || !TF_ART.t2b_0) return;
  var left = 0; for (var i = 0; i < 6; i++) { var k = 't2b_' + i; if (!TF_ART[k]) continue; left++; tfImg(k); TF_IMG[k].addEventListener('load', function () { if (--left === 0 && typeof twSkinReset === 'function') twSkinReset(); }); }
})();

// ---------- v1.8.2 8장 탑: 움직이는 몸 조각(신기전 수레, 장승, 거북선 배)과 당산나무 본체를 그림으로 ----------
//   원래 그리기 함수로 조각과 정보를 얻은 뒤, 몸 조각만 그림으로 바꾸고 눈, 발사틀 축, 용머리 자리는 그림 비율 좌표로 다시 잡음
function tfPartImg(D, name, im, k) {
  var s = D.info.p[name]; if (!s || s.empty || !im || !im.width) return null;
  var u = D.u, bw = s.c.width, bh = s.c.height, asp = im.width / im.height, h = Math.min(bh, bw / asp) * (k || 1), w = h * asp, pad = 2;
  var c = mkC(Math.ceil(w + pad * 2), Math.ceil(h + pad * 2)), x = cx2(c); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, pad, pad, w, h);
  var ax = pad + w / 2 - (bw / 2 - s.ax), ay = pad + h - (bh - s.ay);
  D.info.p[name] = { c: c, ax: ax, ay: ay };
  return function (q) { return [(pad + q[0] * w - ax) / u, (pad + q[1] * h - ay) / u]; };
}
function tfClearBF(D) { [D.b, D.f].forEach(function (x) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, x.canvas.width, x.canvas.height); x.restore(); }); }
var TF_TW8 = {
  singijeon: { img: 'singi', part: 'cart', k: [1.15, 1.2, 1.2], pv: [[0.66, 0.14], [0.62, 0.16], [0.56, 0.12]], hide: ['wheel'] },
  jangseung: { img: 'jang', part: 'body', k: [1.3, 1.3, 1.3], eyes: [[[0.26, 0.27], [0.43, 0.27]], [[0.35, 0.31], [0.52, 0.31]], [[0.31, 0.23], [0.55, 0.23]]] },
  turtle: { img: 'turtle', part: 'hull', k: [1.0, 1.0, 1.0], head: [[0.97, 0.6], [0.97, 0.42], [0.98, 0.52]] }
};
function tfTw8Spr(key, L, B, S) {
  var C = TF_TW8[key], ti = L >= 4 ? (B ? 2 : 1) : 0, im = tfImg('tw_' + C.img + ti), draw0 = typeof T3_DRAW !== 'undefined' && T3_DRAW[key];
  if (!im || !im.width || !draw0) return null;
  return t3Make(key, L, B, S, function (D) {
    var r = draw0(D) || {}; tfClearBF(D);
    (C.hide || []).forEach(function (n) { if (D.info.p[n]) D.info.p[n] = { empty: 1 }; });
    var Q = tfPartImg(D, C.part, im, C.k[ti]); if (!Q) return r;
    if (C.pv && r.pv) { r.pv = Q(C.pv[ti]); r.flag = null; r.mounts = [[r.pv[0], r.pv[1] - 0.1]]; }
    if (C.eyes && r.eyes) { r.eyes = C.eyes[ti].map(Q); r.strips = []; r.mounts = [[r.eyes[0][0], r.eyes[0][1]]]; }
    if (C.head && r.head) { var hp = Q(C.head[ti]); r.head = [hp[0], hp[1], r.head[2]]; r.oars = []; r.ports = []; r.flags = []; r.drum = null; r.seam = null; r.mounts = [[hp[0] + 0.3 * r.head[2], hp[1] - 0.17 * r.head[2] + (r.oy || 0)]]; }
    return r;
  });
}
(function () {
  var keys = [], left = 0;
  Object.keys(TF_TW8).forEach(function (k) {
    if (!TW_EXT[k] || typeof TF_ART === 'undefined' || !TF_ART['tw_' + TF_TW8[k].img + '0']) return;
    var s0 = TW_EXT[k].spr; TW_EXT[k].spr = function (L, B, S) { return tfTw8Spr(k, L, B, S) || s0(L, B, S); };
    [0, 1, 2].forEach(function (i) { keys.push('tw_' + TF_TW8[k].img + i); });
  });
  keys.forEach(function (k) { if (!TF_ART[k]) return; left++; tfImg(k); TF_IMG[k].addEventListener('load', function () { if (--left === 0 && typeof twSkinReset === 'function') twSkinReset(); }); });
})();
