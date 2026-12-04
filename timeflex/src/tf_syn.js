// ===== tf_syn.js : v1.17 탑끼리 짝 효과 (서로 다른 계열 탑을 가까이 두면 켜짐) =====
// 계열(tfSynTags): chill 느리게(느림, 얼림, 맥동) / fire 불 / bolt 번개 / heavy 범위 폭발 / pierce 꿰뚫기 / rapid 빠른 연사. 종탑 방식 지원 탑과 금광은 계열 없음
// 짝(TF_SYN): 두 탑 사이가 TF_SYN_R칸 이내면 '받는 쪽' 탑의 공격이 강해짐
//   산산조각 chill + heavy : 범위 탑이 느려진 적을 때리면 피해 +30%
//   과부하   fire + bolt   : 번개 탑이 불타는 적을 때리면 피해 +35%
//   전도     chill + bolt  : 번개 탑이 느려진 적을 때리면 15% 확률로 0.4초 기절
//   집중 사격 rapid + pierce: 꿰뚫는 탑에 맞은 적에 표식(3초 동안 모든 피해 +12%)
//   불화살   fire + rapid  : 연사 탑의 공격이 불을 붙임(맞힌 피해 15%를 2초 동안)
// 판 위에는 짝 지은 두 탑 사이에 짝 색 빛줄. 짝이 처음 켜질 때 한 번 알림('syn' 사건), 탑 창에 켜진 짝과 어울리는 짝 안내
var TF_SYN_R = 2.3;
var TF_SYN = [
  { id: 'shatter', a: 'chill', b: 'heavy', to: 'b', name: '산산조각', desc: '범위 탑이 느려진 적에게 피해 +30%', col: '#9fe4ff' },
  { id: 'overload', a: 'fire', b: 'bolt', to: 'b', name: '과부하', desc: '번개 탑이 불타는 적에게 피해 +35%', col: '#ffb04a' },
  { id: 'conduct', a: 'chill', b: 'bolt', to: 'b', name: '전도', desc: '번개 탑이 느려진 적을 가끔 기절시킴', col: '#7ad8ff' },
  { id: 'focus', a: 'rapid', b: 'pierce', to: 'b', name: '집중 사격', desc: '꿰뚫린 적이 3초 동안 피해를 12% 더 받음', col: '#ff6a8a' },
  { id: 'firearrow', a: 'fire', b: 'rapid', to: 'b', name: '불화살', desc: '연사 탑의 공격이 불을 붙임', col: '#ff7a3a' }
];
var TF_SYN_TAG_NAME = { chill: '느리게 하는', fire: '불', bolt: '번개', heavy: '범위 폭발', pierce: '꿰뚫는', rapid: '빠른 연사' };
function tfSynTags(g, t) {
  // 탑 본디 계열(1단계 능력치)로 정하고, 불, 번개 속성(카드나 갈래)만 지금 것을 더함. 갈래를 바꿔도 짝이 갑자기 사라지지 않게
  var o = {}, T = TOWERS[t.k] || {};
  if (tfBellK(t.k) || t.k === 'mint' || T.kind === 'mint' || T.kind === 'aura') return o;
  var b = towerStats(t.k, 1, 0) || {}, kind = b.kind || T.kind, st = t.st || {};
  var el = st.el || (typeof towerEl === 'function' ? towerEl(g, t.k, t.lvl, t.br) : null), el0 = EL_NATURAL[t.k] || T.dmgType;
  if (b.slow > 0 || b.freeze > 0 || kind === 'pulse') o.chill = 1;
  if (el === 'fire' || el0 === 'fire' || b.burn > 0 || b.flameDps > 0 || st.cardEl === 'fire') o.fire = 1;
  if (el === 'bolt' || el0 === 'bolt' || kind === 'chain' || b.chain > 0 || st.cardEl === 'bolt') o.bolt = 1;
  if (b.splash > 0 && !o.chill) o.heavy = 1;
  if (b.pierce > 1) o.pierce = 1;
  if ((b.rate || 0) >= 1.4 && (b.dmg || 0) > 0 && !o.heavy && !o.fire && !o.chill) o.rapid = 1;
  return o;
}
(function () {
  if (typeof refreshStats !== 'function') return;
  var _rs = refreshStats;
  refreshStats = function (g) {
    var r = _rs.apply(this, arguments);
    try { tfSynCalc(g); } catch (e) { }
    return r;
  };
  function tfSynCalc(g) {
    var T = g.towers, tags = T.map(function (t) { return tfSynTags(g, t); }), pairs = [];
    T.forEach(function (t) { if (t.st) t.st.syn = null; });
    for (var i = 0; i < T.length; i++) for (var j = 0; j < T.length; j++) {
      if (i === j || T[i].k === T[j].k) continue;
      var dx = T[i].x - T[j].x, dy = T[i].y - T[j].y; if (dx * dx + dy * dy > TF_SYN_R * TF_SYN_R) continue;
      for (var s = 0; s < TF_SYN.length; s++) {
        var S = TF_SYN[s], gv = T[i], rc = T[j];
        if (!tags[i][S.a] || !tags[j][S.b] || !rc.st) continue;
        if (rc.st.syn && rc.st.syn[S.id]) continue;
        (rc.st.syn || (rc.st.syn = {}))[S.id] = 1;
        pairs.push({ id: S.id, a: gv, b: rc, col: S.col });
        g.synSeen = g.synSeen || {};
        if (!g.synSeen[S.id]) { g.synSeen[S.id] = 1; emit(g, 'syn', { id: S.id, name: S.name, desc: S.desc, x: (gv.x + rc.x) / 2, y: (gv.y + rc.y) / 2 }); }
      }
    }
    g.synPairs = pairs;
  }
  var _hurt = hurt;
  hurt = function (g, e, amt, kind, src, quiet, opt) {
    var tw = src && src.tw, sy = tw && tw.st && tw.st.syn;
    if (sy && !e.dead && kind !== 'true') {
      if (sy.shatter && e.slowT > 0) amt *= 1.3;
      if (sy.overload && e.burnT > 0) amt *= 1.35;
    }
    var a = _hurt.call(this, g, e, amt, kind, src, quiet, opt);
    if (sy && a > 0 && !e.dead && kind !== 'true') {
      if (sy.conduct && e.slowT > 0 && !quiet && g.rnd() < 0.15) stunE(e, 0.4);
      if (sy.focus) { e.markT = Math.max(e.markT, 3); e.markA = Math.max(e.markA, 0.12); }
      if (sy.firearrow) burnE(e, amt * 0.15 * (1 + (g.R.dotMul || 0)), 2);
    }
    return a;
  };
  if (typeof document === 'undefined') return;
  // ---------- 판 위 빛줄 ----------
  if (typeof rtGround === 'function') {
    var _rg = rtGround;
    rtGround = function (x, g, S, time) {
      var r = _rg.apply(this, arguments), P = g && g.synPairs;
      if (P && P.length) {
        x.save(); x.lineCap = 'round';
        for (var i = 0; i < P.length; i++) {
          var p = P[i]; if (p.a.sold || p.b.sold) continue;
          var X0 = WX(p.a.x), Y0 = WY(p.a.y) + S * 0.18, X1 = WX(p.b.x), Y1 = WY(p.b.y) + S * 0.18, pu = 0.5 + 0.5 * Math.sin(time * 2.4 + i);
          x.globalAlpha = 0.45 + 0.2 * pu; x.strokeStyle = p.col; x.lineWidth = Math.max(2, S * 0.11);
          x.setLineDash([S * 0.16, S * 0.12]); x.lineDashOffset = -time * S * 0.6;
          x.beginPath(); x.moveTo(X0, Y0); x.lineTo(X1, Y1); x.stroke();
          x.setLineDash([]); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 * pu;
          var u = (time * 0.6 + i * 0.37) % 1, gx = X0 + (X1 - X0) * u, gy = Y0 + (Y1 - Y0) * u, gr = S * 0.22;
          x.drawImage(glowSpr(p.col, 32), gx - gr, gy - gr, gr * 2, gr * 2); x.globalCompositeOperation = 'source-over';
        }
        x.restore();
      }
      return r;
    };
  }
  // ---------- 처음 켜질 때 알림 ----------
  if (typeof FX_EV !== 'undefined') {
    var sy0 = FX_EV.syn;
    FX_EV.syn = function (g, e) {
      if (sy0) sy0(g, e);
      if (typeof toast === 'function') toast(typeof T === 'function' ? T('짝 효과 {s}: {t}', e.name, e.desc) : '짝 효과 ' + e.name + ': ' + e.desc, 2600);
      if (typeof fxTwinkles === 'function') fxTwinkles(e.x, e.y, 0.6, 8, ['#ffffff', '#ffe066', '#9fe4ff'], 2, 0.07, 0.5);
      if (typeof sfx === 'function') sfx('combo', 0.4);
      return true;
    };
  }
  // ---------- 탑 창: 켜진 짝과 어울리는 짝 ----------
  if (typeof uibFuseHtml === 'function') {
    var _fz = uibFuseHtml;
    uibFuseHtml = function (g, t) {
      var h = _fz.apply(this, arguments);
      try {
        var on = t.st && t.st.syn ? TF_SYN.filter(function (S) { return t.st.syn[S.id]; }) : [], my = tfSynTags(g, t), hint = [];
        TF_SYN.forEach(function (S) {
          if (on.indexOf(S) >= 0) return;
          if (my[S.b]) hint.push([S.name, TF_SYN_TAG_NAME[S.a] + ' 탑과']);
          else if (my[S.a]) hint.push([S.name, TF_SYN_TAG_NAME[S.b] + ' 탑과']);
        });
        if (!on.length && !hint.length) return h;
        var s = '<div class="tfSyn">';
        on.forEach(function (S) { s += '<div class="on" style="--c:' + S.col + '"><b><span>짝 효과</span> <span>' + S.name + '</span></b> <span>' + S.desc + '</span></div>'; });
        if (hint.length) s += '<div class="hint"><span>가까이 두면 짝 효과</span>: ' + hint.slice(0, 2).map(function (q) { return '<span>' + q[0] + '</span> (<span>' + q[1] + '</span>)'; }).join(', ') + '</div>';
        return h + s + '</div>';
      } catch (er) { return h; }
    };
    var css = document.createElement('style');
    css.textContent = '.tfSyn{margin:4px 0;display:flex;flex-direction:column;gap:3px;font-size:12px;line-height:1.3;text-align:left}' +
      '.tfSyn .on{padding:4px 8px;border-radius:10px;background:#2a2238;color:#fff;border-left:4px solid var(--c)}.tfSyn .on b{color:var(--c)}' +
      '.tfSyn .hint{padding:2px 6px;color:#6a5a7a;opacity:.9}';
    document.head.appendChild(css);
  }
})();
