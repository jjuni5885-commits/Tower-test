// ===== tf_daily.js : v1.20 오늘의 도전 (다음 날 다시 들어올 이유) =====
// 하루에 한 판: 이미 이긴 판 가운데 날짜로 하나를 고르고, 시대 도전 성질(tf_chal.js TF_CHAL_AFX) 하나를 붙임. 난이도 키 'daily'
// 그날 처음 이기면 보석 +20, 며칠 이어서 이기면 연속 일수가 쌓이고 3일마다 보석 +20 덤. 진 날은 끊기지 않고, 하루를 건너뛰면 다시 1일
// 고른 판과 성질은 그날 처음 정할 때 SAVE.tfDaily에 적어 둠(그날 새 판을 이겨도 오늘의 도전이 바뀌지 않게)
// 입구: 챕터 고르기 화면 맨 위 카드, 그 판 창의 '오늘의 도전' 줄
DIFFS.daily = { name: '오늘의 도전', hp: 1.0, lives: 15, gold: 1.0, extra: 2, starMax: 3 };
var TF_DAILY_HP = 1.0, TF_DAILY_GEM = 20, TF_DAILY_BONUS = 20;
function tfDayStr(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function tfDailyToday() { return tfDayStr(new Date()); }
function tfDailyYest() { var d = new Date(); d.setDate(d.getDate() - 1); return tfDayStr(d); }
function tfDailySave() { var s = SAVE.tfDaily; if (!s || typeof s !== 'object') s = SAVE.tfDaily = { day: '', id: '', k: '', won: '', streak: 0, best: 0, n: 0 }; return s; }
function tfDailyAfxPool(ch) { var a = ['armor', 'regen', 'swift', 'split']; if (ch >= 3) a.push('mres'); if (ch >= 4) a.push('stealth'); return a; }
// 오늘의 판 { mi, k, M } 또는 null(아직 이긴 판이 없음)
function tfDaily() {
  if (typeof SAVE === 'undefined' || !SAVE || !SAVE.rec) return null;
  var s = tfDailySave(), day = tfDailyToday();
  if (s.day === day && s.id) { var mi0 = fdMi(s.id); if (mi0 >= 0 && TF_CHAL_AFX[s.k]) return { mi: mi0, k: s.k, M: MAPS[mi0] }; }
  var won = [], top = 0;
  MAPS.forEach(function (M, i) {
    if (!M || !M.id || !fdWon(M.id) || (typeof tfChalStage === 'function' && tfChalStage(i))) return;
    won.push(i); top = Math.max(top, M.ch || 1);
  });
  if (!won.length) return null;
  var near = won.filter(function (i) { return (MAPS[i].ch || 1) >= top - 2; }), C = near.length >= 2 ? near : won;
  var r = rngOf(hashStr('tfDaily' + day)), mi = C[Math.floor(r() * C.length) % C.length], pool = tfDailyAfxPool(MAPS[mi].ch || 1);
  if (pool.length > 1 && s.k) pool = pool.filter(function (k) { return k !== s.k; });   // 어제와 같은 성질은 피함
  var k = pool[Math.floor(r() * pool.length) % pool.length];
  s.day = day; s.id = MAPS[mi].id; s.k = k; if (typeof saveNow === 'function') saveNow();
  return { mi: mi, k: k, M: MAPS[mi] };
}
function tfDailyK(mi) { var D = tfDaily(); return D && D.mi === mi ? D.k : tfDailyAfxPool((MAPS[mi] || {}).ch || 1)[0]; }
function tfDailyDone() { return tfDailySave().won === tfDailyToday(); }
function tfDailyStreak() { var s = tfDailySave(); return s.won === tfDailyToday() || s.won === tfDailyYest() ? (s.streak || 0) : 0; }
// 이번에 이기면 받을 보석(덤 포함)
function tfDailyNextGem() { if (tfDailyDone()) return 0; var n = tfDailyStreak() + 1; return TF_DAILY_GEM + (n % 3 === 0 ? TF_DAILY_BONUS : 0); }

(function () {
  // ---------- 이겼을 때 보석과 연속 일수 ----------
  if (typeof tfOnResult === 'function') {
    var _res = tfOnResult;
    tfOnResult = function (g, win) {
      var r = _res.apply(this, arguments);
      if (!win || !g || g.dk !== 'daily' || !g.M) return r;
      var s = tfDailySave(), day = tfDailyToday();
      if (s.won === day) return r;
      s.streak = s.won === tfDailyYest() ? (s.streak || 0) + 1 : 1; s.won = day; s.best = Math.max(s.best || 0, s.streak); s.n = (s.n || 0) + 1;
      var bonus = s.streak % 3 === 0 ? TF_DAILY_BONUS : 0, gem = TF_DAILY_GEM + bonus;
      SAVE.gems = (SAVE.gems || 0) + gem; saveNow();
      setTimeout(function () {
        var box = UI.modalKind === 'result' ? $('modal').querySelector('.res') : null;
        var tt = typeof T === 'function' ? T : function (f, x, y) { return f.replace('{s}', x).replace('{t}', y); };
        var txt = '<span>' + esc(tt('오늘의 도전 성공: 보석 +{s}, 연속 {t}', gem, s.streak) + (bonus ? ' ' + tt('(3일 덤)') : '')) + '</span>';
        if (!box) { toast(typeof T === 'function' ? T('오늘의 도전 성공: 보석 +{s}', gem) : '오늘의 도전 성공: 보석 +' + gem, 2200); return; }
        var d = document.createElement('div'); d.className = 'rgain gm'; d.innerHTML = '<img src="' + uiIcon('gem', 48) + '" alt="">' + txt;
        var at = box.querySelector('.rhint') || box.querySelector('.rcont') || box.querySelector('.mbtns'); if (at) box.insertBefore(d, at); else box.appendChild(d);
        if (typeof uiGemsShow === 'function') uiGemsShow(false);
        if (typeof i18nRefit === 'function') setTimeout(i18nRefit, 0);
      }, 80);
      return r;
    };
  }
  // 시작할 때 오늘 붙은 성질을 알림
  if (typeof startBattle === 'function') {
    var _sb = startBattle;
    startBattle = function (mi, dk, resume) {
      var r = _sb.apply(this, arguments);
      if (dk === 'daily') { var D = tfDaily(), A = TF_CHAL_AFX[D && D.mi === mi ? D.k : tfDailyK(mi)]; if (A) setTimeout(function () { if (G && G.dk === 'daily') toast(A.desc, 4200); }, 2100); }
      return r;
    };
  }
  if (typeof document === 'undefined') return;
  function afxImg(k, px) {
    var A = TF_CHAL_AFX[k], T0 = A && typeof TF_TRAIT !== 'undefined' ? TF_TRAIT.filter(function (q) { return q.k === A.tr; })[0] : null;
    return T0 && typeof tfTrUrl === 'function' ? '<img src="' + tfTrUrl(T0) + '" alt="" style="width:' + px + 'px;height:' + px + 'px">' : '';
  }
  function streakChip() { var n = tfDailyStreak(); return n ? '<span class="ccChip tfdSt"><span>연속</span> ' + n + '</span>' : ''; }
  // ---------- 챕터 고르기 맨 위 카드 ----------
  if (typeof chGoSelect === 'function') {
    var _sel = chGoSelect;
    chGoSelect = function () {
      var r = _sel.apply(this, arguments);
      try {
        var box = $('chSel'); if (!box) return r;
        var D = tfDaily(), W = Math.min(480, window.innerWidth || 360), done = tfDailyDone(), b = document.createElement('button');
        b.className = 'chCard tfdCard' + (D ? '' : ' locked') + (done ? ' done' : ''); b.id = 'tfdCard';
        if (D) {
          var A = TF_CHAL_AFX[D.k], g = tfDailyNextGem();
          b.innerHTML = '<img class="ccArt" src="' + chArt(D.M.ch || 1, Math.round(W * 2), Math.round(W * 0.66)) + '" alt=""><span class="tfdShade"></span>' +
            '<span class="ccT"><i class="ccNo">' + chStageNo(D.M) + '</i><b>오늘의 도전</b><span class="tfdAfx">' + afxImg(D.k, 22) + '<span>' + esc(A.name) + '</span></span></span><span class="ccB">' + streakChip() +
            (done ? '<span class="ccChip tfdOk"><span>오늘 완료</span>, <span>내일 새 도전</span></span>' : '<span class="ccChip"><img src="' + uiIcon('gem', 32) + '" alt="">+' + g + '</span><span class="ccChip go">도전</span>') + '</span>';
        } else {
          b.innerHTML = '<span class="tfdShade"></span><span class="ccT"><i class="ccNo">★</i><b>오늘의 도전</b><span>날마다 바뀌는 도전 판</span></span><span class="ccB"><span class="ccChip lk"><img src="' + icon('lock', 32) + '" alt=""><span>첫 판을 이기면 열려요</span></span></span>';
        }
        box.insertBefore(b, box.firstChild);
        b.onclick = function (e) {
          e.stopPropagation(); var D2 = tfDaily();
          if (!D2) { sfx('warn', 0.4); toast('첫 판을 이기면 열려요', 2000); return; }
          sfx('ui', 0.6); chOpenStage(D2.mi);
        };
        if (typeof i18nRefit === 'function') setTimeout(i18nRefit, 0);
      } catch (er) { }
      return r;
    };
  }
  // ---------- 그 판 창: 오늘의 도전 줄 ----------
  if (typeof chOpenStage === 'function') {
    var _open = chOpenStage;
    chOpenStage = function (mi, dkSel) {
      var r = _open.apply(this, arguments);
      try {
        var D = tfDaily(); if (!D || D.mi !== mi) return r;
        var bt = $('modal').querySelector('.mbtns'); if (!bt || !$('bGo')) return r;
        var A = TF_CHAL_AFX[D.k], done = tfDailyDone(), g = tfDailyNextGem(), n = tfDailyStreak();
        var box = document.createElement('div'); box.className = 'tfChal tfdBox';
        box.title = A.hint;
        box.innerHTML = afxImg(D.k, 26) + '<div class="tfChTx"><b><span>오늘의 도전</span>: <span>' + esc(A.name) + '</span>' + (n ? ' <i><span>연속</span> ' + n + '</i>' : '') + '</b><span>' + esc(A.desc) + '</span><span class="tfdRw">' +
          (done ? '<span>오늘 보상을 받았어요. 내일 새 도전이 열려요</span>' : '<span>이기면 보석</span> +' + g) + '</span></div><button class="tfChGo" id="bDaily">도전</button>';
        var rc2 = $('modal').querySelector('.recs'); if (rc2) { rc2.parentNode.insertBefore(box, rc2); rc2.style.display = 'none'; } else bt.parentNode.insertBefore(box, bt);
        $('bDaily').onclick = function () {
          if (!loGet(mi).length) { toast('출전할 탑을 하나 이상 골라 주세요'); return; }
          closeModal(); sfx('ui', 0.6); beginStage(mi, 'daily', false);
        };
        if (typeof i18nRefit === 'function') setTimeout(i18nRefit, 0);
      } catch (er) { }
      return r;
    };
  }
  window.__tfDaily = { get: tfDaily, save: tfDailySave, gem: tfDailyNextGem, sel: function () { chGoSelect(); } };   // 시험용
  var css = document.createElement('style');
  css.textContent = '.tfdCard{border:3px solid #ffd24a!important;box-shadow:0 0 0 2px #a8601a,0 6px 18px rgba(255,180,60,.35)}' +
    '.tfdCard .tfdShade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(60,20,40,.78),rgba(60,20,40,.15))}.tfdCard.locked .tfdShade{background:linear-gradient(90deg,#3a2a4a,#2a2238)}' +
    '.tfdCard .tfdShade{z-index:0}.tfdCard .ccT .tfdAfx{display:flex;align-items:center;gap:4px;font-size:14px;color:#ffe9a0}.tfdCard .ccT .tfdAfx span{display:inline}.tfdCard .ccT .tfdAfx img{flex:none}.tfdCard .tfdSt{background:#ff7a3a;color:#fff}.tfdCard .tfdOk{background:#2a8a5a;color:#fff}' +
    '.tfdBox{background:linear-gradient(180deg,#2a2a4a,#3a2a5a);border-color:#ffd24a}.tfdBox .tfdRw{color:#ffd24a;font-weight:700}';
  document.head.appendChild(css);
})();
