// ===== tf_sfx2.js : v1.21 효과음 마감 (파일 없이, 소리를 내는 길만 다듬음) =====
// 1) 자리 소리: 사건이 난 가로 위치로 좌우를 나눔(render.js rdEvents가 SFX.px에 0~1을 적음, 화면 쪽 소리는 가운데)
// 2) 무게: 폭발, 포, 우두머리 같은 큰 소리 밑에 낮은 쿵(40~90Hz)을 겹침
// 3) 공간: 효과음 길에 짧은 방 울림과 낮은 소리, 높은 소리 결을 살짝 올림
// 4) 숨 고르기: 큰 소리가 날 때 음악을 0.45초 동안 살짝 낮춰 타격이 묻히지 않게
// 소리 자체(SFX_DEF)와 제한(SFX_LIM, SFX_CAP)은 그대로
(function () {
  if (typeof SFX === 'undefined' || typeof document === 'undefined') return;
  var HEAVY = { ultCut: 1.2, boom: 1, boomBig: 1.3, boomFire: 1, cannon: 0.9, mortar: 0.9, fireCannon: 0.9, hitBig: 0.6, crit: 0.5, dieBig: 1, bossDie: 1.4, roar: 1.1, slam: 1, stomp: 0.9, gateBreak: 1.2,
    blastHe: 1, blastFire: 0.9, blastEmp: 0.8, blastHoly: 0.9, blastDark: 1, meteor: 1.4, tankGun: 0.9, navgun: 1, bombDrop: 1.1, torpedo: 0.8, rktSalvo: 0.9, sinSalvo: 0.8, upgradeBig: 0.6, transform: 0.7, defeat: 0.8 };
  var FX = null, SUB = null, duckT = 0, NP = 0, NPAN = 0;
  SFX.px = -1;
  function setup() {
    if (FX || !AC || !SFX_BUS || !MASTER) return;
    try {
      // 효과음 길: SFX_BUS → 결(낮은 +2.5dB, 높은 +1.5dB) → 바로, 그리고 방 울림 14%
      var lo = AC.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 120; lo.gain.value = 2.5;
      var hi = AC.createBiquadFilter(); hi.type = 'highshelf'; hi.frequency.value = 5200; hi.gain.value = 1.5;
      var vb = makeVerb(AC, 0.85, 3.4), wet = AC.createGain(); wet.gain.value = 0.14;
      SFX_BUS.disconnect(); SFX_BUS.connect(lo); lo.connect(hi); hi.connect(MASTER); hi.connect(vb); vb.connect(wet); wet.connect(MASTER);
      // 낮은 쿵: 90Hz에서 38Hz로 떨어지는 사인과 짧은 딸깍
      var sr = AC.sampleRate, n = Math.floor(sr * 0.32), b = AC.createBuffer(1, n, sr), d = b.getChannelData(0), ph = 0;
      for (var i = 0; i < n; i++) { var t = i / sr, f = 38 + 52 * Math.exp(-t * 14); ph += 2 * Math.PI * f / sr; d[i] = Math.sin(ph) * Math.exp(-t * 9) * Math.min(1, t * 400) * 0.9 + (t < 0.006 ? (Math.random() * 2 - 1) * 0.25 * (1 - t / 0.006) : 0); }
      SUB = b; FX = { lo: lo, hi: hi };
    } catch (e) { FX = { fail: 1 }; }
  }
  var _un = SFX.unlock;
  SFX.unlock = function () { var r = _un.apply(this, arguments); setup(); return r; };
  function duck(w) {
    if (typeof MUSIC === 'undefined' || !MUSIC.audio || MUSIC.audio.paused) return;
    var now = performance.now(); if (now - duckT < 160) return; duckT = now;
    var el = MUSIC.audio, base = MUSIC.vol, low = base * (1 - 0.4 * Math.min(1, w)), t0 = now;
    try { el.volume = low; } catch (e) { return; }
    var id = setInterval(function () {
      var u = (performance.now() - t0) / 450; if (MUSIC.audio !== el || duckT !== now) { clearInterval(id); return; }
      try { el.volume = u >= 1 ? MUSIC.vol : low + (MUSIC.vol - low) * u * u; } catch (e) { }
      if (u >= 1) clearInterval(id);
    }, 30);
  }
  // SFX.play와 같은 규칙에 자리, 무게, 숨 고르기만 더함
  SFX.play = function (k, vol, rate) {
    if (!SFX.on) return;
    var now = performance.now(), L = SFX_LIM[k], n = SFX_VOX[k] || 0;
    if (SFX_LAST[k] && now - SFX_LAST[k] < (L ? L[0] : 45)) return;
    var b = SFX_BUF[k];
    if (!b) { if (!L) SFX_LAST[k] = now; if (SFX.need) SFX.need(k); return; }
    if (L && (n >= L[1] || SFX_LIVE >= SFX_CAP)) return;
    SFX_LAST[k] = now;
    if (SFX.log) SFX.log.push([k, +(vol == null ? 1 : vol).toFixed(2), Math.round(now)]);
    if (AC && AC.state === 'running') {
      try {
        if (!FX) setup();
        var v = (vol == null ? 1 : vol) * SFX.vol, s = AC.createBufferSource(); s.buffer = b;
        s.playbackRate.value = (rate || 1) * (0.94 + Math.random() * 0.12);
        var g = AC.createGain(); g.gain.value = v * (L && n ? Math.pow(L[2] || 0.8, n) : 1);
        var out = SFX_BUS, px = SFX.px;
        if (px >= 0 && AC.createStereoPanner) { try { var p = AC.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, (px * 2 - 1) * 0.6)); p.connect(SFX_BUS); out = p; } catch (e2) { out = SFX_BUS; } }
        s.connect(g); g.connect(out); s.start(); NP++; if (out !== SFX_BUS) NPAN++;
        if (L) { SFX_VOX[k] = n + 1; SFX_LIVE++; s.onended = function () { SFX_VOX[k] = Math.max(0, (SFX_VOX[k] || 1) - 1); SFX_LIVE = Math.max(0, SFX_LIVE - 1); }; }
        var hv = HEAVY[k];
        if (hv && v > 0.05) {
          if (SUB) { var s2 = AC.createBufferSource(), g2 = AC.createGain(); s2.buffer = SUB; s2.playbackRate.value = 0.9 + Math.random() * 0.2; g2.gain.value = Math.min(1, v * hv * 0.55); s2.connect(g2); g2.connect(SFX_BUS); s2.start(); }
          duck(v * hv);
        }
      } catch (e) { }
    } else SFX.fallback(k, vol);
  };
  if (typeof rdEvents === 'function') { var _rde = rdEvents; rdEvents = function () { var r = _rde.apply(this, arguments); SFX.px = -1; return r; }; }
  window.__tfSfx = { fx: function () { return !!(FX && !FX.fail); }, sub: function () { return !!SUB; }, n: function () { return [NP, NPAN]; } };   // 시험용
})();
