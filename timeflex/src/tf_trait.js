// ===== tf_trait.js : v1.12 적 특성 표시 (상성이 눈에 보이게) =====
// 적 머리 위 작은 동그란 표(은신, 갑옷, 마법 막음, 앞 방패, 치유, 분열, 높은 하늘, 불 면역, 탑 방해, 돌진)
// 다음 웨이브 목록과 '새로운 적' 카드에도 같은 표와 공략 한 줄. 특성 있는 적이 성에 닿으면 그 특성 공략을 한 번 알려 줌
var TF_TRAIT = [
  { k: 'stealth', c: '#9a6cff', n: '은신', h: '은신: 탐지하는 탑 곁이나 Ⅴ단계 탑만 겨눌 수 있어요',
    t: function (E) { return !!(E.stealth || E.hide || E.fadeCyc || E.subCyc); } },
  { k: 'armor', c: '#8a9bb0', n: '갑옷', h: '갑옷: 불, 마법, 꿰뚫는 공격이 잘 통해요',
    t: function (E) { return (E.armor || 0) >= 0.35 || !!E.hull; } },
  { k: 'mres', c: '#3f8cff', n: '마법 막음', h: '마법 막음: 화살, 돌, 포탄 같은 물리 공격으로',
    t: function (E) { return (E.mres || 0) >= 0.25 || !!E.magRef; } },
  { k: 'front', c: '#c99a3a', n: '앞 방패', h: '앞 방패: 옆이나 뒤에서, 또는 범위 공격으로',
    t: function (E) { return !!E.frontGuard; } },
  { k: 'heal', c: '#33c26a', n: '치유', h: '치유: 주변 적을 고쳐요. 먼저 잡으세요',
    t: function (E) { return !!E.heal || tfTrActs(E, ['repair', 'shield']); } },
  { k: 'split', c: '#ff9a2e', n: '분열', h: '분열: 쓰러지면 작은 적이 나와요. 범위 공격으로',
    t: function (E) { return !!(E.split || E.carry || E.brood || E.morph); } },
  { k: 'aa', c: '#ff5050', n: '높은 하늘', h: '높은 하늘: 대공 탑이 아니면 잘 안 맞아요',
    t: function (E) { return !!E.aaOnly; } },
  { k: 'fire', c: '#ff6a1a', n: '불 면역', h: '불 면역: 불 공격이 통하지 않아요',
    t: function (E) { return !!E.fireImm; } },
  { k: 'jam', c: '#f2c21a', n: '탑 방해', h: '탑 방해: 곁의 탑을 멈춰요. 멀리서 먼저 잡으세요',
    t: function (E) { return !!E.frostNova || tfTrActs(E, ['jam', 'hex', 'charm', 'stun', 'drain']); } },
  { k: 'rush', c: '#ff3f7a', n: '돌진', h: '돌진: 갑자기 빨라져요. 기절이나 느리게 하기로 끊으세요',
    t: function (E) { return !!(E.leap || E.rage || E.haste || E.warcry) || tfTrActs(E, ['blink']); } }
];
function tfTrActs(E, ks) {
  var A = [].concat(E.acts || []);
  if (E.phase) E.phase.forEach(function (p) { if (p.set && p.set.acts) A = A.concat(p.set.acts); });
  if (E.rot && E.rot.acts) A = A.concat(E.rot.acts);
  return A.some(function (a) { return a && ks.indexOf(a.k) >= 0; });
}
var TF_TR_C = {};
function tfTraits(k) {
  if (TF_TR_C[k]) return TF_TR_C[k];
  var E = ENEMIES[k], o = [];
  if (E) TF_TRAIT.forEach(function (T) { try { if (T.t(E)) o.push(T); } catch (er) {} });
  return (TF_TR_C[k] = o);
}

// ---------- 표 그림(64px, 한 번 그려 둠) ----------
var TF_TR_SPR = {};
function tfTrSpr(T) {
  if (TF_TR_SPR[T.k]) return TF_TR_SPR[T.k];
  var P = 64, c = document.createElement('canvas'); c.width = c.height = P; var x = c.getContext('2d');
  x.beginPath(); x.arc(32, 33, 29, 0, 6.2832); x.fillStyle = 'rgba(20,16,30,0.55)'; x.fill();
  x.beginPath(); x.arc(32, 31, 28, 0, 6.2832); x.fillStyle = T.c; x.fill();
  x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke();
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 5;
  var k = T.k;
  if (k === 'stealth') {   // 눈에 사선
    x.beginPath(); x.moveTo(14, 31); x.quadraticCurveTo(32, 15, 50, 31); x.quadraticCurveTo(32, 47, 14, 31); x.stroke();
    x.beginPath(); x.arc(32, 31, 5, 0, 6.2832); x.fill(); x.beginPath(); x.moveTo(17, 46); x.lineTo(47, 16); x.stroke();
  } else if (k === 'armor' || k === 'front') {   // 방패
    x.beginPath(); x.moveTo(32, 14); x.lineTo(47, 19); x.quadraticCurveTo(47, 40, 32, 49); x.quadraticCurveTo(17, 40, 17, 19); x.closePath();
    if (k === 'armor') x.fill(); else { x.stroke(); x.beginPath(); x.moveTo(32, 14); x.lineTo(17, 19); x.quadraticCurveTo(17, 40, 32, 49); x.closePath(); x.fill(); }
  } else if (k === 'mres') {   // 별 하나에 막는 줄
    x.beginPath(); for (var i = 0; i < 10; i++) { var a = -1.5708 + i * 0.6283, r = i % 2 ? 7 : 15; x.lineTo(32 + Math.cos(a) * r, 31 + Math.sin(a) * r); } x.closePath(); x.fill();
    x.strokeStyle = T.c; x.lineWidth = 4; x.beginPath(); x.moveTo(18, 45); x.lineTo(46, 17); x.stroke();
  } else if (k === 'heal') {
    x.fillRect(27, 15, 10, 32); x.fillRect(16, 26, 32, 10);
  } else if (k === 'split') {   // 하나가 셋으로
    x.beginPath(); x.moveTo(32, 46); x.lineTo(32, 30); x.moveTo(32, 30); x.lineTo(19, 20); x.moveTo(32, 30); x.lineTo(45, 20); x.stroke();
    [[19, 18], [32, 15], [45, 18]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 5, 0, 6.2832); x.fill(); });
  } else if (k === 'aa') {   // 조준선
    x.lineWidth = 4; x.beginPath(); x.arc(32, 31, 12, 0, 6.2832); x.stroke();
    x.beginPath(); x.moveTo(32, 12); x.lineTo(32, 22); x.moveTo(32, 40); x.lineTo(32, 50); x.moveTo(13, 31); x.lineTo(23, 31); x.moveTo(41, 31); x.lineTo(51, 31); x.stroke();
  } else if (k === 'fire') {   // 불꽃
    x.beginPath(); x.moveTo(32, 13); x.quadraticCurveTo(46, 28, 43, 38); x.quadraticCurveTo(40, 48, 32, 48); x.quadraticCurveTo(22, 48, 21, 38); x.quadraticCurveTo(20, 30, 28, 24); x.quadraticCurveTo(28, 32, 33, 33); x.quadraticCurveTo(36, 24, 32, 13); x.fill();
    x.strokeStyle = '#3a2a2a'; x.lineWidth = 4; x.beginPath(); x.moveTo(17, 46); x.lineTo(47, 16); x.stroke();
  } else if (k === 'jam') {   // 번개
    x.beginPath(); x.moveTo(36, 12); x.lineTo(20, 34); x.lineTo(31, 34); x.lineTo(27, 50); x.lineTo(44, 27); x.lineTo(33, 27); x.closePath(); x.fill();
  } else if (k === 'rush') {   // 겹 화살표
    x.lineWidth = 6; x.beginPath(); x.moveTo(17, 19); x.lineTo(29, 31); x.lineTo(17, 43); x.moveTo(31, 19); x.lineTo(43, 31); x.lineTo(31, 43); x.stroke();
  }
  return (TF_TR_SPR[k] = c);
}
var TF_TR_URL = {};
function tfTrUrl(T) { return TF_TR_URL[T.k] || (TF_TR_URL[T.k] = tfTrSpr(T).toDataURL()); }
// 목록, 카드용 작은 표(글자는 title로)
function tfTraitHtml(k, withName) {
  return tfTraits(k).map(function (T) { return '<i class="tfTr" title="' + T.n + '"><img src="' + tfTrUrl(T) + '" alt="">' + (withName ? '<span>' + T.n + '</span>' : '') + '</i>'; }).join('');
}

(function () {
  var css = document.createElement('style');
  css.textContent = '.tfTr{display:inline-flex;align-items:center;gap:2px;font-style:normal;vertical-align:middle;margin-left:3px}.tfTr img{width:16px;height:16px;display:block}' +
    '.tfTrRow{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:6px 0 2px}.tfTrRow .tfTr{margin:0;padding:2px 8px 2px 3px;border-radius:12px;background:rgba(0,0,0,.07);font-size:13px}.tfTrRow .tfTr img{width:20px;height:20px}' +
    '.tfTrH{font-size:13px;line-height:1.35;margin:2px 0;opacity:.85}';
  document.head.appendChild(css);

  // ---------- 적 머리 위 표 ----------
  if (typeof ruBars === 'function') {
    var _bars = ruBars;
    ruBars = function (x, g, S, dt) {
      _bars(x, g, S, dt); 
      if (!g || !g.enemies) return;
      try { drawTr(x, g, S); } catch (er) { window.__trE = String(er); }
    };
    function drawTr(x, g, S) {
      var dpr = RD.view.dpr, d = Math.max(S * 0.3, 16 * dpr), t = RD.time || 0;
      for (var i = 0; i < g.enemies.length; i++) {
        var e = g.enemies[i]; if (e.dead || e.ruHid || e.fade > 0.6 || e.sub > 0.6 || e.kneel) continue;
        var L = tfTraits(e.k);
        if (e.chalK && typeof TF_CHAL_AFX !== 'undefined' && TF_CHAL_AFX[e.chalK]) { var ct = TF_CHAL_AFX[e.chalK].tr, CT = null; for (var q = 0; q < TF_TRAIT.length; q++) if (TF_TRAIT[q].k === ct) CT = TF_TRAIT[q]; if (CT && L.indexOf(CT) < 0) L = [CT].concat(L); }
        if (!L.length) continue;
        if (e.stealth && !e.revealed) continue;
        var eh = EH(e) * ruGrow(e), top = ruTopK(ruKey(e)) ? ruHeadZ(e) + 0.1 : Math.max(e.fly ? ruFlyZ(e) + 0.03 + eh * 0.72 : eh * 0.94 + 0.05, ruHeadZ(e) + 0.06);
        // 체력 막대 왼쪽 끝에 붙여서(막대가 없을 때도 같은 자리)
        var bw = Math.max(S * Math.min(1.0, 0.46 + eh * 0.28), 20 * dpr), Y = WY(e.y) - S * top - Math.max(0, 4 * dpr - S * 0.07) + 2 * dpr, n = Math.min(2, L.length);
        x.globalAlpha = e.stealth ? 0.8 : 1;
        for (var j = 0; j < n; j++) x.drawImage(tfTrSpr(L[j]), WX(e.x) - bw / 2 - d * 0.5 - j * d * 0.9 - d / 2, Y - d / 2, d, d);
        x.globalAlpha = 1;
      }
    };
  }

  // ---------- 새로운 적 카드에 특성과 공략 ----------
  if (typeof enemyCard === 'function') {
    var _card = enemyCard;
    enemyCard = function (k) {
      _card(k);
      var L = tfTraits(k), c = document.querySelector('.ecard'); if (!L.length || !c) return;
      var st = c.querySelector('.est'), div = document.createElement('div');
      div.innerHTML = '<div class="tfTrRow">' + tfTraitHtml(k, true) + '</div>' + L.map(function (T) { return '<p class="tfTrH">' + T.h + '</p>'; }).join('');
      if (st) st.parentNode.insertBefore(div, st.nextSibling); else c.appendChild(div);
    };
  }

  // ---------- 성에 닿으면 그 특성 공략을 한 번 ----------
  if (typeof FX_EV !== 'undefined') {
    var _leak = FX_EV.leak;
    FX_EV.leak = function (g, e) {
      var r = _leak ? _leak.apply(this, arguments) : undefined;
      try {
        if (g && e && e.k) {
          var L = tfTraits(e.k), seen = g.trSeen || (g.trSeen = {});
          for (var i = 0; i < L.length; i++) if (!seen[L[i].k]) { seen[L[i].k] = 1; toast(L[i].h, 3600); break; }
        }
      } catch (er) {}
      return r;
    };
  }
})();
