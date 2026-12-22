// ===== tf_v130.js : v1.30 전체 점검 손질 (편의, 잘린 글자, 상점) =====
// 1) PC 키보드: 시작 능력 카드를 1, 2, 3으로 고름(카드에 숫자 표시). Esc로 탑 창, 새 적 카드, 멈춤 창, 닫기 단추가 있는 창을 닫음. 결과 창은 Enter로 다음
// 2) 지도 위 제목(장 이름, 게임 제목): 길면 글자를 줄이고, 그래도 넘치면 뒤로 단추를 화살표만 남기고, 그래도 넘치면 두 줄(모든 언어)
// 3) 상점: 광고 문구를 빼고 보석 얻는 곳(오늘 임무, 오늘의 도전, 도감, 판 첫 승리)과 바로 가기, 소환 단추
// 4) 휴대폰 탑 세우기 창: 고른 탑이 이 판에서 잘 잡는 적(PC 옆 판과 같은 목록)
// 게임 규칙, 저장 형식은 건드리지 않음

// ---------- 1) PC 키보드 ----------
function tfKeyPickBadges() {
  var M = $('modal'); if (!M) return;
  M.querySelectorAll('.pkc').forEach(function (b, i) { if (i > 2 || b.querySelector('.pkKey')) return; var k = document.createElement('kbd'); k.className = 'pkKey'; k.textContent = String(i + 1); b.appendChild(k); });
}
if (typeof uiPkOpen === 'function') {
  var tfPkOpen0 = uiPkOpen;
  uiPkOpen = function (q) { var r = tfPkOpen0.apply(this, arguments); try { tfKeyPickBadges(); } catch (e) { } return r; };
}
document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if (!$('story').classList.contains('hide')) return;   // 이야기 장면은 tf_story.js가 받음
  var key = e.key, M = $('modal');
  // v1.31 새 탑 획득 창(#rwLayer)이 떠 있으면 그 창의 확인만 누른다. 전에는 Enter가 밑에 깔린 결과 창의 '다음 지역'을 눌러 판 창이 획득 창 밑에 겹쳐 떴다
  if ($('rwLayer')) {
    e.stopImmediatePropagation();
    if (key === 'Enter' || key === ' ' || key === 'Escape') { e.preventDefault(); var ok = $('rwOk'); if (ok) ok.click(); }
    return;
  }
  if (!UI.modalOpen) {
    // 탑 창 닫기 (PC 옆 상점에서 탑을 고른 중이면 tf_side.js가 고르기를 취소)
    if (key === 'Escape' && UI.scr === 'battle' && UI.tray && !(typeof TFS !== 'undefined' && TFS.pick)) { e.preventDefault(); trayClose(); }
    return;
  }
  var kind = UI.modalKind, b = null;
  if (kind === 'pick') {
    if (/^[1-3]$/.test(key)) { b = M.querySelectorAll('.pkc')[+key - 1]; if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } }
    return;
  }
  if (key === 'Escape') {
    if (kind === 'card') b = $('bOk');
    else if (kind === 'pause') b = $('pRes');
    else if (kind !== 'result') b = M.querySelector('.xbtn');
    if (b && b.offsetParent) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); }
    return;
  }
  if (key === 'Enter' && kind === 'result') {
    b = $('rNext') || $('rRetry');
    if (b && b.offsetParent) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); }
  }
}, true);

// ---------- 2) 지도 위 제목 맞추기 ----------
function tfFitTop() {
  var t = $('mTitle'), top = t && t.parentNode && t.closest('.mtop'); if (!t || !top) return;
  top.classList.remove('tfTight', 'tfTwo'); t.style.fontSize = ''; t.style.whiteSpace = '';
  if (!t.clientWidth) return;
  // 제목 칸은 flex 항목이라 글자 폭에 맞춰 줄어듦: 줄지 않은 폭(flex none)과 지금 폭을 견줌. 끝 글자 뒤 자간 1px도 넘침으로 보아 말줄임이 그려지므로 소수점까지 잼
  var fits = function () { var w0 = t.getBoundingClientRect().width, f = t.style.flex; t.style.flex = 'none'; var w1 = t.getBoundingClientRect().width; t.style.flex = f; return w1 <= w0 + 0.05 && t.scrollWidth <= t.clientWidth; };
  var shrink = function (min) { var fs = Math.round(parseFloat(getComputedStyle(t).fontSize)) || 18; while (fs > min && !fits()) { fs--; t.style.fontSize = fs + 'px'; } return fits(); };
  if (fits() || shrink(15)) return;
  t.style.fontSize = ''; top.classList.add('tfTight');   // 뒤로 단추는 화살표만
  if (shrink(14)) return;
  t.style.fontSize = ''; top.classList.add('tfTwo');     // 두 줄
}
function tfFitTopSoon() { setTimeout(tfFitTop, 30); setTimeout(tfFitTop, 260); }
(function () {
  var t = $('mTitle');
  if (t && typeof MutationObserver === 'function') new MutationObserver(function () { requestAnimationFrame(tfFitTop); }).observe(t, { childList: true, characterData: true, subtree: true });
  if (typeof chGoMap === 'function') { var gm = chGoMap; chGoMap = function () { var r = gm.apply(this, arguments); tfFitTopSoon(); return r; }; }
  if (typeof chGoSelect === 'function') { var gs = chGoSelect; chGoSelect = function () { var r = gs.apply(this, arguments); tfFitTopSoon(); return r; }; }
  window.addEventListener('resize', tfFitTopSoon);
  // 오른쪽 보석, 별 숫자 자리수가 바뀌면 제목 칸 폭도 바뀜
  try { var mtr = t && t.closest('.mtop') && t.closest('.mtop').querySelector('.mtr'); if (mtr && typeof ResizeObserver === 'function') new ResizeObserver(function () { requestAnimationFrame(tfFitTop); }).observe(mtr); } catch (e) { }
  tfFitTopSoon();
  // 글꼴(data URI)은 처음 쓰일 때 읽혀서, 읽히기 전 대체 글꼴로 잰 맞춤이 어긋남 → 글꼴이 다 읽히면 다시 맞춤(외국어 i18nFit 포함)
  try { if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { tfFitTopSoon(); if (typeof i18nRefit === 'function') i18nRefit(); }); } catch (e) { }
})();

// ---------- 3) 상점: 보석 얻는 곳 ----------
function tfShopRow(img, title, sub, st, act, dot) {
  return '<div class="tfgRow"><span class="tfgI">' + img + (dot ? '<i class="dot"></i>' : '') + '</span><span class="tfgT"><b>' + title + '</b><small>' + sub + '</small></span>' +
    (st ? '<em class="tfgS' + (dot ? ' hot' : '') + '">' + st + '</em>' : '') + (act ? '<button class="btn sm" data-g="' + act + '">' + (act === 'daily' ? '가기' : '보기') + '</button>' : '') + '</div>';
}
function tfShopAfx(k) {
  try { var A = TF_CHAL_AFX[k], T0 = A && typeof TF_TRAIT !== 'undefined' ? TF_TRAIT.filter(function (q) { return q.k === A.tr; })[0] : null; return T0 && typeof tfTrUrl === 'function' ? '<img src="' + tfTrUrl(T0) + '" alt="">' : ''; } catch (e) { return ''; }
}
uiShop = function () {
  var gems = SAVE.gems || 0, gem = function (px) { return '<img src="' + uiIcon('gem', px) + '" alt="">'; }, h = '';
  var d = null, qn = 0, qd = 0; try { d = metaDaily(); qn = d.ids.length; qd = d.ids.filter(function (id) { return d.got[id]; }).length; } catch (e) { }
  var qReady = false; try { qReady = metaQuestReady(); } catch (e) { }
  var dl = null, dDone = false, dGem = 0; try { dl = typeof tfDaily === 'function' ? tfDaily() : null; dDone = tfDailyDone(); dGem = tfDailyNextGem(); } catch (e) { dl = null; }
  var cN = 0; try { cN = ENEMY_ORDER.filter(metaCodexCan).length; } catch (e) { }
  h += '<div class="pt">상점</div><div class="shHead"><span class="stat gem">' + gem(64) + '<b class="gemN">' + fmt(gems) + '</b></span></div>';
  h += '<div class="tfgH">보석 얻는 곳</div><div class="tfgList">';
  h += tfShopRow('<img src="' + uiIcon('quest', 64) + '" alt="">', '오늘 임무', '임무 하나에 보석 +' + metaQuestGem, qReady ? '받을 보상이 있어요' : qd + ' / ' + qn, 'quest', qReady);
  if (dl) h += tfShopRow(tfShopAfx(dl.k) || gem(48), '오늘의 도전', dDone ? '내일 새 도전이 열려요' : '이기면 보석 +' + dGem, dDone ? '오늘 완료' : '', dDone ? '' : 'daily', !dDone);
  h += tfShopRow('<img src="' + icon('book', 64) + '" alt="">', '도감', '새 적을 처음 물리치면 보석 +' + metaCodexGem, cN ? '받을 보상 ' + cN + '개' : '', 'codex', cN > 0);
  h += tfShopRow('<img src="' + icon('flag', 64) + '" alt="">', '판 첫 승리', '판을 처음 이기면 보석과 탑을 받습니다', '', '', false);
  h += '</div><button class="btn gold tfgSum" id="tfgSum"><img src="' + gcIcon('summon', 64) + '" alt="">보석으로 탑 소환</button>' +
    '<p class="shNote">현금 결제는 없습니다. 보석은 게임 안에서만 모읍니다.</p><button class="xbtn" id="shClose">닫기</button>';
  openModal(h, 'shop');
  var M = $('modal');
  M.querySelectorAll('[data-g]').forEach(function (b) {
    b.onclick = function () {
      var a = b.getAttribute('data-g'); sfx('ui', 0.5); closeModal();
      if (a === 'quest') uiQuests();
      else if (a === 'codex') openCodex('enemy');
      else if (a === 'daily') { if (dl && typeof chOpenStage === 'function') { if (typeof chGoMap === 'function') chGoMap(MAPS[dl.mi].ch || 1); chOpenStage(dl.mi); } }
    };
  });
  $('tfgSum').onclick = function () { sfx('ui', 0.5); closeModal(); uiGacha(); };
  $('shClose').onclick = function () { closeModal(); uiMetaDots(); };
};

// ---------- 4) 휴대폰 탑 세우기 창: 잘 잡는 적 ----------
if (typeof trayBuild === 'function') {
  var tfTrayBuild0 = trayBuild;
  trayBuild = function (c, r) {
    var res = tfTrayBuild0.apply(this, arguments);
    try {
      var box = $('tray').querySelector('.uInfoT'), k = UI.pick;
      if (box && k && typeof tfsGoodVs === 'function' && !box.querySelector('.tfsGv')) { var gv = tfsGoodVs(G, k); if (gv) box.insertAdjacentHTML('beforeend', gv); }
    } catch (e) { }
    return res;
  };
}
