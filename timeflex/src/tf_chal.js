// ===== tf_chal.js : v1.13 시대 도전 (각 시대 마지막 판의 따로 붙은 어려운 판) =====
// 시대 마지막 판을 보통으로 이기면 그 판 창에 '시대 도전' 단추가 열림. 난이도 키 'chal'(DIFFS.chal)
// 시대마다 모든 적에 한 가지 성질(갑옷, 재생, 마법 막음, 은신, 빠름, 분열)이 붙어서 그 상성 탑 없이는 깨기 어려움
// 첫 5분 판(1장 앞쪽)과 보통 진행에는 영향 없음. 별은 따로(rec.chal), 장 별 합계와 관문에는 안 셈
DIFFS.chal = { name: '시대 도전', hp: 1.0, lives: 15, gold: 1.0, extra: 3, starMax: 3, chal: 1 };
var TF_CHAL_AFX = {
  armor: { tr: 'armor', name: '강철 피부', desc: '모든 적이 두꺼운 갑옷을 둘렀어요(물리 피해 55% 막음)', hint: '불, 마법, 꿰뚫는 탑을 꼭 챙기세요' },
  regen: { tr: 'heal', name: '불사의 저주', desc: '모든 적이 계속 체력을 되찾아요(1초에 3.5%)', hint: '불이나 독에 타는 동안은 회복이 멈춰요' },
  mres: { tr: 'mres', name: '마법 결계', desc: '모든 적이 마법을 60% 막아요', hint: '화살, 돌, 포탄 같은 물리 탑으로' },
  stealth: { tr: 'stealth', name: '그림자 행군', desc: '적 셋 가운데 하나는 숨어서 와요', hint: '탐지하는 탑 곁이나 Ⅴ단계 탑만 숨은 적을 겨눠요' },
  swift: { tr: 'rush', name: '질풍 돌격', desc: '모든 적이 35% 빨라요(체력은 조금 낮음)', hint: '느리게 하기와 기절로 붙잡으세요' },
  split: { tr: 'split', name: '끝없는 무리', desc: '쓰러진 적이 작은 적 둘로 갈라져요', hint: '범위 공격으로 한꺼번에 쓸어 버리세요' }
};
var TF_CHAL = { 1: 'armor', 2: 'regen', 3: 'mres', 4: 'stealth', 5: 'swift', 6: 'armor', 7: 'split', 8: 'regen', 9: 'stealth', 10: 'swift', 11: 'split', 12: 'mres', 13: 'armor', 14: 'regen', 15: 'split' };
// 시대별 체력 배율(봇 시험으로 맞춤: 앞 시대는 탑이 적어 성질만으로는 쉬웠고, 6, 8, 15장 마지막 판은 원래부터 빡빡함)
var TF_CHAL_HP = { 1: 1.05, 2: 1.25, 3: 1.7, 4: 1.4, 5: 1.4, 6: 0.65, 8: 0.75, 9: 1.05, 15: 0.85 };
function tfChalAfx(ch) { return TF_CHAL_AFX[TF_CHAL[ch] || 'armor']; }
function tfChalKey(ch) { return TF_CHAL[ch] || 'armor'; }
// v1.20 오늘의 도전(tf_daily.js, 난이도 키 'daily')도 같은 성질을 씀. 성질은 그날 정해진 것(g.dailyK)
function tfChalOn(g) { return !!g && (g.dk === 'chal' || g.dk === 'daily'); }
function tfChalKeyG(g) { if (g.dk === 'daily') { if (!g.dailyK) g.dailyK = typeof tfDailyK === 'function' ? tfDailyK(g.mi) : 'armor'; return g.dailyK; } return tfChalKey(g.M.ch); }
// 시대 마지막 판인지(그 장에서 번호가 가장 큰 판)
function tfChalStage(mi) {
  var M = MAPS[mi]; if (!M || !M.ch) return false;
  for (var i = 0; i < MAPS.length; i++) if (MAPS[i].ch === M.ch && i > mi) return false;
  return true;
}
function tfChalOpen(mi) { var r = SAVE.rec[MAPS[mi].id] || {}; return !!SAVE.admin || (r.normal || 0) > 0 || (r.hard || 0) > 0; }

(function () {
  if (typeof spawnEnemy !== 'function') return;
  // ---------- 적에 성질 붙이기 ----------
  var _spawn = spawnEnemy;
  spawnEnemy = function (g, type, pi, d) {
    var e = _spawn.apply(this, arguments);
    if (!e || !tfChalOn(g) || !g.M) return e;
    var hk = g.dk === 'daily' ? (typeof TF_DAILY_HP !== 'undefined' ? TF_DAILY_HP : 1) : TF_CHAL_HP[g.M.ch] || 1; if (hk !== 1 && !e.chalHp) { e.chalHp = 1; e.hp *= hk; e.mhp *= hk; }
    if (e.boss) return e;
    var k = tfChalKeyG(g);
    e.chalK = k;
    if (k === 'armor') e.armor = Math.max(e.armor || 0, 0.55);
    else if (k === 'mres') e.mres = Math.max(e.mres || 0, 0.6);
    else if (k === 'stealth') { g.chalN = (g.chalN || 0) + 1; if (g.chalN % 3 === 0) e.stealth = true; else e.chalK = null; }
    else if (k === 'swift') { e.spd *= 1.35; e.hp *= 0.85; e.mhp *= 0.85; }
    return e;
  };
  // 재생: 불이나 독에 타는 중이 아니면 차오름
  var _step = stepGame;
  stepGame = function (g, dt) {
    var r = _step.apply(this, arguments);
    if (tfChalOn(g) && g.M && tfChalKeyG(g) === 'regen' && !g.over) {
      for (var i = 0; i < g.enemies.length; i++) { var e = g.enemies[i]; if (e.dead || e.boss || e.burnT > 0 || e.poisonT > 0 || e.hp >= e.mhp) continue; e.hp = Math.min(e.mhp, e.hp + e.mhp * 0.035 * dt); }
    }
    return r;
  };
  // 분열: 쓰러지면 작은 적 둘(한 번만, 하늘 적과 바다 적은 빼고)
  var _kill = killEnemy;
  killEnemy = function (g, e, src) {
    var was = e && !e.dead;
    var r = _kill.apply(this, arguments);
    if (was && e.dead && tfChalOn(g) && e.chalK === 'split' && !e.chalKid && !e.boss && !e.fly && !e.lane && e.P && e.E && !e.E.carry && !e.E.split && !e.E.brood && !e.E.cap && (g.enemies.length < 160)) {
      for (var j = 0; j < 2; j++) {
        var c = _spawn(g, e.k, e.pi || 0, Math.max(0, (e.d || 0) - 0.15 + j * 0.3));
        if (!c) continue;
        c.chalKid = 1; c.chalK = null; c.mhp = c.hp = e.mhp * 0.25; c.shield = 0; c.gold = Math.max(1, Math.round((e.gold || 2) * 0.2)); c.leak = 1; c.size = (c.size || 0.6) * 0.72;
        if (e.armor) c.armor = e.armor;
      }
    }
    return r;
  };

  // ---------- 판 창: 시대 도전 단추 ----------
  if (typeof chOpenStage === 'function') {
    var _open = chOpenStage;
    chOpenStage = function (mi, dkSel) {
      var r = _open.apply(this, arguments);
      try {
        if (!tfChalStage(mi)) return r;
        var bt = $('modal').querySelector('.mbtns'), go = $('bGo'); if (!bt || !go) return r;
        var M = MAPS[mi], A = tfChalAfx(M.ch), op = tfChalOpen(mi), rc = rec(M.id), st = rc.chal || 0;
        var box = document.createElement('div'); box.className = 'tfChal' + (op ? '' : ' off');
        var T = typeof TF_TRAIT !== 'undefined' ? TF_TRAIT.filter(function (q) { return q.k === A.tr; })[0] : null;
        box.title = op ? A.hint : '이 판을 보통으로 이기면 열려요';
        box.innerHTML = (T && typeof tfTrUrl === 'function' ? '<img src="' + tfTrUrl(T) + '" alt="">' : '') +
          '<div class="tfChTx"><b><span>시대 도전</span>: <span>' + A.name + '</span>' + (st ? ' <i>' + '★'.repeat(Math.min(3, st)) + '</i>' : '') + '</b><span>' + (op ? A.desc : '이 판을 보통으로 이기면 열려요') + '</span></div>' +
          '<button class="tfChGo" id="bChal">' + (op ? '도전' : '잠김') + '</button>';
        // 창 높이를 늘리지 않게: 별 안내 줄(.recs) 자리에 넣음(시대 마지막 판만)
        var rc2 = $('modal').querySelector('.recs'); if (rc2) { rc2.parentNode.insertBefore(box, rc2); rc2.style.display = 'none'; } else bt.parentNode.insertBefore(box, bt);
        $('bChal').onclick = function () {
          if (!op) { toast('이 판을 보통으로 이기면 열려요'); sfx('warn', 0.3); return; }
          if (!loGet(mi).length) { toast('출전할 탑을 하나 이상 골라 주세요'); return; }
          closeModal(); sfx('ui', 0.6); beginStage(mi, 'chal', false);
        };
      } catch (er) {}
      return r;
    };
  }
  // 시작할 때 무엇이 붙었는지 알림
  if (typeof startBattle === 'function') {
    var _sb = startBattle;
    startBattle = function (mi, dk, resume) {
      var r = _sb.apply(this, arguments);
      if (dk === 'chal' && MAPS[mi]) { var A = tfChalAfx(MAPS[mi].ch); setTimeout(function () { if (G && G.dk === 'chal') toast(A.desc, 4200); }, 2100); }
      return r;
    };
  }
  // 첫 승리 보석
  if (typeof tfOnResult === 'function') {
    var _res = tfOnResult;
    tfOnResult = function (g, win) {
      var r = _res.apply(this, arguments);
      if (!win || !g || g.dk !== 'chal' || !g.M) return r;
      if (!SAVE.tfChal || typeof SAVE.tfChal !== 'object') SAVE.tfChal = {};
      if (SAVE.tfChal[g.M.id]) return r;
      SAVE.tfChal[g.M.id] = 1; SAVE.gems = (SAVE.gems || 0) + 15; saveNow();
      setTimeout(function () {
        var box = UI.modalKind === 'result' ? $('modal').querySelector('.res') : null;
        if (!box) { toast('시대 도전 첫 승리: 보석 +15', 2000); return; }
        var d = document.createElement('div'); d.className = 'rgain gm'; d.innerHTML = '<img src="' + uiIcon('gem', 48) + '" alt="">시대 도전 첫 승리: 보석 +15';
        var at = box.querySelector('.rhint') || box.querySelector('.rcont') || box.querySelector('.mbtns'); if (at) box.insertBefore(d, at); else box.appendChild(d);
        if (typeof uiGemsShow === 'function') uiGemsShow(false);
      }, 60);
      return r;
    };
  }
  if (typeof document === 'undefined') return;
  window.__tfChal = { open: function (mi) { chOpenStage(mi); } };   // 시험용: 판 창 열기
  var css = document.createElement('style');
  css.textContent = '.tfChal{margin:6px 0;padding:6px 8px;border-radius:14px;background:linear-gradient(180deg,#3a2230,#5a2a2a);color:#ffe9c8;border:2px solid #e0a040;display:flex;align-items:center;gap:8px;text-align:left;font-size:12px;line-height:1.3}' +
    '.tfChal>img{width:26px;height:26px;flex:none}.tfChal .tfChTx{flex:1;min-width:0;display:flex;flex-direction:column}.tfChal .tfChTx b{font-size:14px}.tfChal .tfChTx i{font-style:normal;color:#ffd24a}' +
    '.tfChal .tfChGo{flex:none;padding:8px 14px;border-radius:12px;border:0;background:linear-gradient(180deg,#ffb04a,#e0601e);color:#fff;font-weight:700;font-size:15px;box-shadow:0 3px 0 #8a3510;cursor:pointer}.tfChal.off{filter:grayscale(.7);opacity:.75}';
  document.head.appendChild(css);
})();
