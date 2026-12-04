// ===== tf_boss.js : v1.14 시대 우두머리 패턴 정리 =====
// 15장 우두머리마다 대표 기술 하나와 체력 구간(phase)마다 바뀌는 패턴. 부르는 부하는 그 시대 적으로(예전에는 귀염판 적이 섞여 나옴)
// 기술 종류는 logic_enemies2.js en2Act 그대로: slam(예고 원 → 곁 탑 기절), shell, bomb, summon, launch, shield, dash, jam, stun, scatter, drain
// 9, 10, 13장 전차와 11, 15장 요새가 똑같던 것을 서로 다르게 나눔
(function () {
  function S(k, o) { var E = ENEMIES[k]; if (!E) return; for (var q in o) E[q] = o[q]; E.tfBoss = 1; }
  var slam = function (cd, r, fx, stun) { return { k: 'slam', cd: cd, r: r, stun: stun || 2, tele: 1.4, fx: fx || 'he' }; };
  var sum = function (cd, type, n) { return { k: 'summon', cd: cd, type: type, n: n }; };
  // 1 원시: 땅 구르기
  S('mammothKing', { acts: [slam(11, 2.2, 'he', 1.8)],
    phase: [{ below: 0.5, set: { acts: [slam(9, 2.4, 'he', 1.8), sum(10, 'sabertooth', 2)] } }, { below: 0.25, set: { spdX: 1.25 } }],
    desc: '울음으로 주변 적을 빠르게 하고, 발을 구르면 곁의 탑이 멈춘다(붉은 원이 뜨면 곧 구른다). 체력이 절반 아래면 검치호를 부른다. 기절 기술로 끊고 탑을 길에서 조금 떨어뜨려라.' });
  // 2 이집트: 풍뎅이로 흩어짐, 저주로 탑 멈추고 회복, 마지막엔 관 뚜껑 보호막
  S('eg_pharaoh', { acts: [{ k: 'scatter', cd: 12, sec: 3, spd: 1.8, type: 'eg_scarab', n: 4 }, { k: 'drain', cd: 8, r: 2.8, n: 2, sec: 2, heal: 0.03 }],
    phase: [{ below: 0.5, set: { acts: [{ k: 'scatter', cd: 9, sec: 3, spd: 1.8, type: 'eg_scarab', n: 6 }, { k: 'drain', cd: 7, r: 3, n: 3, sec: 2, heal: 0.03 }, sum(10, 'eg_spear', 3)] } },
      { below: 0.25, set: { acts: [{ k: 'drain', cd: 6, r: 3, n: 3, sec: 2, heal: 0.03 }, { k: 'shield', cd: 12, pct: 0.06 }, sum(9, 'eg_spear', 3)] } }],
    desc: '풍뎅이 떼로 흩어져 잠깐 맞지 않고, 곁의 탑을 저주로 멈춰 체력을 빨아들인다. 마지막에는 황금 보호막을 두른다. 범위 공격과 마법이 통한다.' });
  // 3 로마: 방패 군단 호출, 거북 대형 보호막
  S('ro_tyrant', { acts: [sum(10, 'ro_legion', 3)],
    phase: [{ below: 0.5, set: { acts: [sum(8, 'ro_legion', 3), { k: 'shield', cd: 12, pct: 0.08 }, slam(10, 2.2, 'he')] } }, { below: 0.25, set: { spdX: 1.2 } }],
    desc: '방패 군단을 계속 부르고, 절반 아래에서는 방패 보호막과 땅 내려치기를 쓴다. 방패병은 앞을 막으니 옆에서 치거나 마법으로.' });
  // 4 삼국: 창병과 기병 돌격
  S('tk_general', { acts: [sum(8, 'tk_spear', 3), slam(10, 2.2, 'he')],
    phase: [{ below: 0.5, set: { acts: [sum(7, 'tk_spear', 3), slam(9, 2.4, 'he'), sum(9, 'tk_cav', 2)] } }, { below: 0.25, set: { spdX: 1.3, acts: [slam(8, 2.4, 'he'), { k: 'dash', cd: 12, sec: 3, spd: 1.6 }] } }],
    desc: '창병을 부르며 내려치기로 탑을 멈춘다. 절반 아래에서는 기병까지, 마지막에는 돌진한다. 느리게 하기를 길 끝에 두어라.' });
  // 5 바이킹: 얼음 땅 내려치기, 서리로 탑 느리게
  S('nr_giant', { acts: [sum(8, 'nr_raider', 3), slam(10, 2.3, 'water')],
    phase: [{ below: 0.5, set: { acts: [sum(7, 'nr_raider', 3), slam(9, 2.5, 'water'), { k: 'jam', cd: 9, r: 3, sec: 3, f: 0.4 }] } }, { below: 0.25, set: { spdX: 1.2 } }],
    desc: '약탈자를 부르고 얼음 땅을 내려친다. 절반 아래에서는 서리 바람으로 곁의 탑 공격을 느리게 한다. 사거리 긴 탑으로 멀리서.' });
  // 6 중세: 강철 거인 기사(얼음 폭발 + 보병 + 보호막)
  S('ca_giant', { acts: [sum(9, 'ca_foot', 3), slam(10, 2.4, 'he')],
    phase: [{ below: 0.5, set: { acts: [sum(8, 'ca_foot', 3), slam(9, 2.4, 'he'), { k: 'shield', cd: 12, pct: 0.08 }] } }, { below: 0.25, set: { spdX: 1.25, acts: [slam(8, 2.6, 'he'), { k: 'dash', cd: 12, sec: 3, spd: 1.6 }] } }],
    desc: '얼음 폭발로 곁의 탑을 얼리고 보병을 부른다. 절반 아래에서는 강철 보호막, 마지막에는 돌진. 불과 갑옷 뚫는 공격으로.' });
  // 7 대항해: 촉수 내려치기 + 해적 + 촉수로 탑 붙잡기
  S('sa_kraken', { acts: [slam(9, 3, 'water'), sum(12, 'sa_pirate', 3)],
    phase: [{ below: 0.5, set: { acts: [slam(8, 3, 'water'), sum(10, 'sa_pirate', 3), { k: 'stun', cd: 8, r: 4, n: 2, sec: 2, rand: 1, fx: 'bolt' }] } }],
    desc: '촉수로 넓게 내려치고 해적을 부른다. 절반 아래에서는 먼 탑까지 촉수로 붙잡아 멈춘다. 탑을 흩어 놓아라.' });
  // 9 1910년대: 육상 전함(포격 + 소총수 + 독가스로 탑 느리게)
  S('tr_landship', { acts: [{ k: 'shell', cd: 6, r: 3.6, n: 2, stun: 2, br: 0.5, big: 1 }],
    phase: [{ below: 0.6, set: { acts: [{ k: 'shell', cd: 6, r: 3.6, n: 2, stun: 2, br: 0.5, big: 1 }, sum(10, 'tr_rifle', 3)] } },
      { below: 0.3, set: { acts: [{ k: 'shell', cd: 5, r: 3.8, n: 2, stun: 2, br: 0.5, big: 1 }, sum(9, 'tr_rifle', 3), { k: 'jam', cd: 9, r: 3, sec: 3, f: 0.4 }] } }],
    desc: '대포로 탑을 맞혀 멈추고, 소총수를 내린다. 마지막에는 독가스로 곁의 탑을 느리게 한다. 폭발과 갑옷 뚫는 공격으로.' });
  // 10 1940년대: 초중전차(포격 + 지프 돌파 + 돌진)
  S('st_super', { acts: [{ k: 'shell', cd: 6, r: 3.6, n: 2, stun: 2, br: 0.5, big: 1 }],
    phase: [{ below: 0.6, set: { acts: [{ k: 'shell', cd: 6, r: 3.6, n: 2, stun: 2, br: 0.5, big: 1 }, sum(10, 'st_rifle', 3)] } },
      { below: 0.3, set: { acts: [{ k: 'shell', cd: 5, r: 3.8, n: 3, stun: 2, br: 0.5, big: 1 }, sum(9, 'st_jeep', 2), { k: 'dash', cd: 12, sec: 4, spd: 1.6 }] } }],
    desc: '두꺼운 장갑으로 대포를 쏘며 보병을 내리고, 마지막에는 지프를 풀고 돌진한다. 기절과 느리게 하기로 붙잡아라.' });
  // 11 1950년대: 공중 요새(폭격 + 헬기)
  S('wi_fortress', { acts: [sum(8, 'wi_heli', 2), { k: 'bomb', cd: 5, r: 1.9, stun: 2 }],
    phase: [{ below: 0.5, set: { acts: [sum(7, 'wi_heli', 3), { k: 'bomb', cd: 4, r: 2.1, stun: 2.2, br: 0.9 }, { k: 'shield', cd: 12, pct: 0.08 }] } }],
    desc: '하늘에서 폭탄으로 탑을 멈추고 헬기를 띄운다. 절반 아래에서는 보호막을 두른다. 대공 탑을 여러 곳에.' });
  // 12 1960년대: 강의 포함(헬기 발진 + 포격)
  S('ju_gunship', { acts: [{ k: 'launch', cd: 9, type: 'ju_heli', n: 2 }, { k: 'shell', cd: 7, r: 3.6, n: 1, stun: 1.8, br: 0.45 }],
    phase: [{ below: 0.5, set: { acts: [{ k: 'launch', cd: 8, type: 'ju_heli', n: 3 }, { k: 'shell', cd: 7, r: 3.6, n: 2, stun: 1.8, br: 0.45 }] } },
      { below: 0.3, set: { acts: [{ k: 'launch', cd: 7, type: 'ju_heli', n: 3 }, { k: 'shell', cd: 6, r: 3.8, n: 2, stun: 1.8, br: 0.45 }, sum(9, 'ju_rifle', 3)] } }],
    desc: '헬기를 곧장 성으로 날려 보내고 포격한다. 마지막에는 상륙 보병까지. 대공 탑을 성 가까이에.' });
  // 13 1990년대: 사막의 강철 왕(드론 발진 + 방해 전파 + 보호막)
  S('du_king', { acts: [{ k: 'shell', cd: 7, r: 3.6, n: 2, stun: 1.8, br: 0.5, fx: 'missile' }, { k: 'launch', cd: 10, type: 'du_drone', n: 2 }],
    phase: [{ below: 0.5, set: { acts: [{ k: 'shell', cd: 6, r: 3.8, n: 2, stun: 1.8, br: 0.5, fx: 'missile' }, { k: 'launch', cd: 9, type: 'du_drone', n: 3 }, { k: 'jam', cd: 10, r: 3.2, sec: 3, f: 0.4 }] } },
      { below: 0.25, set: { acts: [{ k: 'shield', cd: 10, pct: 0.08 }, { k: 'launch', cd: 8, type: 'du_drone', n: 3 }, sum(9, 'du_rifle', 3)] } }],
    desc: '미사일로 탑을 멈추고 드론을 띄운다. 절반 아래에서는 방해 전파로 곁의 탑을 느리게, 마지막에는 보호막. 대공과 마법 탑을 섞어라.' });
  // 15 우주: 외계 모선(접시 호출 + 견인 광선으로 먼 탑 붙잡기)
  S('sp_mother', { acts: [sum(8, 'sp_saucer', 3), { k: 'bomb', cd: 5, r: 1.9, stun: 2 }],
    phase: [{ below: 0.5, set: { acts: [sum(7, 'sp_saucer', 4), { k: 'stun', cd: 7, r: 4.4, n: 2, sec: 2, rand: 1, fx: 'bolt' }, { k: 'shield', cd: 12, pct: 0.08 }] } },
      { below: 0.25, set: { acts: [sum(6, 'sp_grunt', 4), { k: 'stun', cd: 6, r: 4.6, n: 3, sec: 2, rand: 1, fx: 'bolt' }, { k: 'bomb', cd: 4, r: 2.1, stun: 2.2, br: 0.9 }] } }],
    desc: '접시를 부르고 폭격한다. 절반 아래에서는 견인 광선으로 먼 탑까지 붙잡고, 마지막에는 병사를 쏟아낸다. 대공 탑과 넉넉한 탑 수로.' });
})();

// ---------- 패턴이 바뀔 때 화면에 알림 ----------
if (typeof setTimeout === 'function') setTimeout(function () {   // FX_EV, banner는 뒤 파일(render.js, ui.js)에 있어 다 읽힌 뒤에 감쌈
  if (typeof FX_EV === 'undefined' || typeof banner !== 'function') return;
  var _ph = FX_EV.phase;
  FX_EV.phase = function (g, e) {
    var r = _ph ? _ph.apply(this, arguments) : undefined;
    try {
      var E = e && ENEMIES[e.k]; if (E && E.tfBoss && e.en && e.en.boss) {
        banner(E.name, e.n >= 2 ? '마지막 발악' : '분노! 패턴이 바뀝니다', 1500);
        if (typeof fxShake === 'function') fxShake(0.12);
        if (typeof sfx === 'function') sfx('roar', 0.6);
      }
    } catch (er) {}
    return r;
  };
}, 0);
