// ===== tf_side.js : v1.9.5 PC 가로 화면 양옆 판 (전투 중에만) =====
// 포털 기둥(body.pcol, portal.js)일 때 양옆 빈 곳에
//   왼쪽: 판 이름과 난이도, 금화, 목숨, 웨이브, 다음 웨이브 적 목록(누르면 웨이브 시작)
//   오른쪽: 탑 상점(고르고 빈 땅을 클릭하면 바로 건설, 마우스 위치에 탑과 사거리 미리보기), 키보드 안내
// 폰, 좁은 창(pcol 아님)에서는 아무것도 보이지 않음. 게임 규칙, 저장은 건드리지 않음
var TFS = { on: false, pick: null, hov: null, L: {}, mx: -1, my: -1 };
function tfsEl(id, cls, parent) { var d = document.createElement('div'); d.id = id; if (cls) d.className = cls; (parent || document.body).appendChild(d); return d; }
function tfsInit() {
  if ($('tfsL')) return;
  var L = tfsEl('tfsL', 'tfsSide'), R = tfsEl('tfsR', 'tfsSide');
  L.innerHTML = '<div class="tfsCard tfsStage"><em id="tfsEra"></em><b id="tfsName"></b><span id="tfsDk"></span><div id="tfsBest" class="tfsBest"></div></div>' +
    '<div class="tfsCard tfsStats"><div class="tfsSt"><img data-tfs="coin" alt=""><b id="tfsGold">0</b><span>금화</span></div><div class="tfsSt"><img data-tfs="life" alt=""><b id="tfsLife">0</b><span>목숨</span></div><div class="tfsSt"><img data-tfs="skull" alt=""><b id="tfsWave">0</b><span>웨이브</span></div></div>' +
    '<div class="tfsCard tfsNext"><h4 id="tfsNextT">다음 웨이브</h4><div id="tfsEnemies"></div><button id="tfsGo" class="tfsGo"><b id="tfsGoT">전투 시작</b><kbd>Space</kbd></button></div>';
  R.innerHTML = '<div class="tfsCard tfsShop"><h4>탑 세우기</h4><div id="tfsGrid" class="tfsGrid"></div><p id="tfsHint" class="tfsHint">탑을 고르고 빈 땅을 클릭하세요</p><div id="tfsInfo" class="tfsInfo"></div></div>' +
    '<div class="tfsCard tfsKeys"><h4>키보드</h4>' +
    '<div class="tfsK"><kbd>Space</kbd><span>다음 웨이브</span></div><div class="tfsK"><kbd>P</kbd><span>멈추기</span></div>' +
    '<div class="tfsK"><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><span>게임 속도</span></div><div class="tfsK"><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd><span>시간 기술</span></div><div class="tfsK"><kbd>R</kbd><span>필살기</span></div>' +
    '<div class="tfsK"><kbd>Esc</kbd><span>고른 탑 취소</span></div></div>';
  [].forEach.call(document.querySelectorAll('img[data-tfs]'), function (im) { im.src = icon(im.getAttribute('data-tfs'), 48); });
  var ghost = tfsEl('tfsGhost', 'hide'); ghost.innerHTML = '<i class="tfsRng"></i><img alt="">';
  $('tfsGo').onclick = function () { var b = $('bWave'); if (b) b.click(); };
  $('tfsGrid').addEventListener('click', function (e) {
    var b = e.target.closest('.tfsT'); if (!b || !G) return;
    var k = b.getAttribute('data-k');
    if (TFS.pick === k) { tfsSetPick(null); sfx('click', 0.3); return; }
    if (towerCost(G, k, 0) > G.gold) { sfx('warn', 0.4); toast('금화가 모자랍니다', 1200); return; }
    sfx('click', 0.4); tfsSetPick(k);
  });
  $('tfsGrid').addEventListener('mouseover', function (e) { var b = e.target.closest('.tfsT'); TFS.hov = b ? b.getAttribute('data-k') : null; tfsInfo(); });
  $('tfsGrid').addEventListener('mouseleave', function () { TFS.hov = null; tfsInfo(); });
  document.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; TFS.mx = e.clientX; TFS.my = e.clientY; if (TFS.pick) tfsGhost(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && TFS.pick) { e.preventDefault(); tfsSetPick(null); } });
  document.addEventListener('contextmenu', function (e) { if (TFS.pick && RD.cv && e.target === RD.cv) { e.preventDefault(); tfsSetPick(null); } });
}
function tfsSetPick(k) {
  TFS.pick = k; TFS.L.grid = null;
  if (k) { if (UI.tray) trayClose(); UIS.sel = null; UIS.preview = { type: k }; UIS.gridHint = 0.3; }
  else if (UIS.preview && UIS.preview.type && !UIS.sel) UIS.preview = null;
  document.body.classList.toggle('tfsPicking', !!k);
  tfsGhost(); tfsInfo(); tfsTick(true);
}
// 마우스 아래 칸에 고른 탑 그림과 사거리 원
function tfsGhost() {
  var gh = $('tfsGhost'); if (!gh) return;
  var g = G, k = TFS.pick, cv = RD.cv, V = RD.view;
  if (!k || !g || !cv || !V || TFS.mx < 0) { gh.className = 'hide'; return; }
  var r0 = cv.getBoundingClientRect(), wx = (TFS.mx - r0.left - V.ox / V.dpr) / V.css, wy = (TFS.my - r0.top - V.oy / V.dpr) / V.css, c = Math.floor(wx), r = Math.floor(wy);
  if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) { gh.className = 'hide'; return; }
  var ok = canBuildAt(g, c, r, k) && !uibWhyNot(g, k, c, r), s1 = towerStats(k, 1, 0) || {}, rng = (s1.range || 0) * (typeof tfBellK === 'function' && tfBellK(k) ? 1 : g.rangeMod * (1 + (g.R.trng[k] || 0)));
  var cx = r0.left + V.ox / V.dpr + (c + 0.5) * V.css, cy = r0.top + V.oy / V.dpr + (r + 0.5) * V.css, sz = V.css * 1.15;
  gh.className = ok ? 'ok' : 'no';
  gh.style.left = cx + 'px'; gh.style.top = cy + 'px';
  var im = gh.querySelector('img'), src = uibTwIcon(k, 1, 0, 96); if (im.getAttribute('src') !== src) im.src = src;
  im.style.width = im.style.height = sz + 'px';
  var rr = gh.querySelector('.tfsRng'), d = rng >= 20 ? 0 : rng * 2 * V.css; rr.style.width = rr.style.height = d + 'px'; rr.style.display = ok && d ? '' : 'none';
}
// v1.28 상성: 다음 웨이브 적마다 약점 탑(이번 편성에 있는 탑은 밝게, 없는 탑은 흐리게)
function tfsWeak(g, k) {
  var E = ENEMIES[k] || {}, w = Array.isArray(E.weak) ? E.weak.filter(function (q) { return TOWERS[q]; }) : [], ok = g.towersOk || [];
  if (!w.length) return '';
  w.sort(function (a, b) { return (ok.indexOf(b) >= 0) - (ok.indexOf(a) >= 0); });
  return '<i class="tfsWk"><small>약점</small>' + w.slice(0, 3).map(function (q) { return '<img class="' + (ok.indexOf(q) >= 0 ? 'on' : 'off') + '" src="' + uibTwIcon(q, 1, 0, 48) + '" alt="" title="' + esc(TOWERS[q].short || TOWERS[q].name) + '">'; }).join('') + '</i>';
}
// v1.28 상성: 이 판에 나오는 적 가운데 이 탑이 약점인 적
function tfsGoodVs(g, k) {
  // v1.30: RD.warm은 그림을 미리 굽는 동안 한 프레임에 하나씩 비워져 판 시작 몇 초 뒤에는 늘 비었음 → 판의 적 목록을 따로 한 번 구해 둠
  var all = g && (g._tfsAll || (g._tfsAll = typeof warmList === 'function' ? warmList(g) : (RD.warm || []).slice()));
  var list = (all || []).filter(function (q) { var E = ENEMIES[q]; return E && Array.isArray(E.weak) && E.weak.indexOf(k) >= 0; });
  if (!list.length) return '';
  return '<div class="tfsGv"><small>잘 잡는 적</small>' + list.slice(0, 6).map(function (q) { return '<img src="' + enemyIcon(q, 48) + '" alt="" title="' + esc(ENEMIES[q].name) + '">'; }).join('') + '</div>';
}
// 상점 칸 위에 손을 올리면 설명과 능력치
function tfsInfo() {
  var el = $('tfsInfo'); if (!el) return;
  var k = TFS.hov || TFS.pick, L = 1, B = 0, st = UI.tray && UI.tray.kind === 'tower' && UI.tray.t;
  if (!k && st) { k = st.k; L = st.lvl; B = st.br; }   // v1.23 맵에서 고른 탑은 그 단계 모습으로
  var sig = k ? k + L + ':' + B : '';
  document.body.classList.toggle('tfsInfoOn', !!(k && TOWERS[k] && G));
  if (!k || !TOWERS[k] || !G) { TFS.isig = ''; el.innerHTML = ''; el.className = 'tfsInfo'; return; }
  if (TFS.isig === sig) return; TFS.isig = sig;
  var T = TOWERS[k], nm = typeof towerTitle === 'function' && L > 1 ? towerTitle(k, L, B) : T.name, pr = '';
  try { pr = '<img class="tfsPor" alt="" src="' + uibTwIcon(k, L, B, Math.round(150 * Math.min(2, window.devicePixelRatio || 1))) + '">'; } catch (e) { }   // v1.23 큰 탑 초상
  var h = pr + '<b>' + esc(nm) + '</b><p>' + esc(T.desc || '') + '</p>';
  try { h += '<span>' + esc(statLine(towerStats(k, L, B), k)) + '</span>'; } catch (e) { }
  try { h += tfsGoodVs(G, k); } catch (e) { }
  el.innerHTML = h; el.className = 'tfsInfo on';
}
// 캔버스 클릭: 상점에서 탑을 골랐으면 그 칸에 바로 건설
if (typeof tapWorld === 'function') {
  var tfsTap0 = tapWorld;
  tapWorld = function (e) {
    var g = G, k = TFS.pick;
    if (!k || !g || g.over) return tfsTap0(e);
    var p = evWorld(e), c = Math.floor(p.x), r = Math.floor(p.y);
    if (c < 0 || r < 0 || c >= g.cols || r >= g.rows || g.towerAt[r * g.cols + c] >= 0) { tfsSetPick(null); return tfsTap0(e); }
    var no = fdCellSite(g, c, r) ? uibWhyNot(g, k, c, r) : '여기에는 지을 수 없습니다';
    if (no) { sfx('warn', 0.4); toast(no, 1400); return; }
    if (towerCost(g, k, 0) > g.gold) { sfx('warn', 0.4); toast('금화가 모자랍니다', 1200); tfsSetPick(null); return; }
    UI.pick = k; trayBuild(c, r); doBuild(k);
    tfsSetPick(e && e.shiftKey && towerCost(g, k, 0) <= g.gold ? k : null);   // Shift를 누르고 있으면 같은 탑을 이어서
  };
}
function tfsVisible() { return !!(document.body.classList.contains('pcol') && UI.scr === 'battle' && G && $('sTitle').classList.contains('hide')); }
function tfsTick(force) {
  var on = tfsVisible();
  if (on !== TFS.on) { TFS.on = on; document.body.classList.toggle('tfsOn', on); TFS.L = {}; if (!on && TFS.pick) tfsSetPick(null); }
  if (!on) return;
  var g = G, L = TFS.L, M = g.M || {};
  document.body.classList.toggle('tfsDim', !!UI.modalOpen);   // 창이 떠 있는 동안은 옆 판을 흐리게, 누를 수 없게
  // 옆 폭이 좁으면 작게
  var side = (document.documentElement.clientWidth - (typeof PORTAL !== 'undefined' && PORTAL.col ? PORTAL.col.w : 0)) / 2;
  document.body.classList.toggle('tfsNarrow', side < 330);
  document.body.classList.toggle('tfsHide', side < 220);
  var nm = (typeof M_TITLE === 'function' ? M_TITLE(g) : M.name || '');
  if (L.nm !== nm) { L.nm = nm; $('tfsName').textContent = nm; $('tfsEra').textContent = M.region || ''; $('tfsDk').textContent = DIFFS[g.dk] ? DIFFS[g.dk].name : ''; $('tfsDk').className = 'dk_' + g.dk;
    var rc = typeof rec === 'function' && M.id ? rec(M.id) : null, st = rc ? (rc[g.dk] || 0) : 0, h = '';
    for (var i = 0; i < 3; i++) h += '<i class="' + (i < st ? 'on' : '') + '">★</i>';
    $('tfsBest').innerHTML = M.id && !g.D.endless ? h : ''; }
  tfsInfo();
  var gold = g.gold | 0; if (L.gold !== gold) { L.gold = gold; $('tfsGold').textContent = gold; L.grid = null; }
  var life = Math.max(0, g.lives | 0); if (L.life !== life) { L.life = life; $('tfsLife').textContent = life; }
  var wv = g.D.endless ? g.wave + '' : g.wave + ' / ' + g.N; if (L.wv !== wv) { L.wv = wv; $('tfsWave').textContent = wv; }
  // 다음 웨이브
  var info = typeof nextWaveInfo === 'function' ? nextWaveInfo(g) : null, key = info ? info.i + ':' + JSON.stringify(info.types) : 'none';
  if (L.nx !== key) {
    L.nx = key; var h2 = '';
    if (info) {
      var ks = Object.keys(info.types).filter(function (k) { return ENEMIES[k]; });
      ks.sort(function (a, b) { return (ENEMIES[b].boss ? 1e9 : 0) + threatOf(b) * info.types[b] - (ENEMIES[a].boss ? 1e9 : 0) - threatOf(a) * info.types[a]; });
      ks.slice(0, 6).forEach(function (k) {
        var E = ENEMIES[k], d = fdDom(E);
        h2 += '<div class="tfsE' + (E.boss ? ' boss' : '') + '"><img src="' + enemyIcon(k, 64) + '" alt=""><span>' + esc(E.name) + (typeof tfTraitHtml === 'function' ? tfTraitHtml(k) : '') + (E.boss ? '<em>우두머리</em>' : d === 'a' ? '<em class="a">하늘</em>' : d === 's' ? '<em class="s">바다</em>' : '') + tfsWeak(g, k) + '</span><b>×' + info.types[k] + '</b></div>';
      });
      if (ks.length > 6) h2 += '<div class="tfsMore">+' + (ks.length - 6) + '</div>';
    } else h2 = '<div class="tfsDone">남은 적을 모두 막으면 승리</div>';   // v1.31: 제목과 내용이 둘 다 '마지막 웨이브'였다
    $('tfsEnemies').innerHTML = h2;
    $('tfsNextT').textContent = info ? '다음 웨이브' : '마지막 웨이브';
  }
  var go = g.over ? '' : g.waiting ? '전투 시작' : info ? '다음 웨이브' : '';
  if (L.go !== go) { L.go = go; $('tfsGoT').textContent = go; $('tfsGo').style.display = go ? '' : 'none'; }
  // 탑 상점
  var ks2 = (g.towersOk || TOWER_ORDER).filter(function (k) { return TOWERS[k]; }), gk = ks2.join(',') + '|' + TFS.pick;
  if (L.grid !== gk || force) {
    L.grid = gk;
    $('tfsGrid').innerHTML = ks2.map(function (k) { var c = towerCost(g, k, 0), wat = fdSite(k) === 'water';
      return '<button class="tfsT' + (TFS.pick === k ? ' sel' : '') + (c > g.gold ? ' poor' : '') + '" data-k="' + k + '"><img src="' + uibTwIcon(k, 1, 0, 72) + '" alt=""><span>' + esc(TOWERS[k].short || TOWERS[k].name) + '</span><i><img src="' + icon('coin', 32) + '" alt="">' + c + '</i>' + (wat ? '<u>수상</u>' : '') + '</button>'; }).join('');
    $('tfsHint').textContent = TFS.pick ? '빈 땅을 클릭하면 세워집니다 (Esc 취소)' : '탑을 고르고 빈 땅을 클릭하세요';
  }
  if (TFS.pick) { UIS.gridHint = Math.max(UIS.gridHint || 0, 0.3); if (!UIS.sel) UIS.preview = { type: TFS.pick }; }
}
tfsInit();
setInterval(function () { try { tfsTick(false); } catch (e) { } }, 200);
