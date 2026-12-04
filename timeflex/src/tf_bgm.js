// ===== tf_bgm.js : v1.22 제미나이로 만든 실제 전투곡 (자료는 tf_bgm_data.js, 만드는 법은 tools/tf_bgm.py) =====
// 시대 묶음마다 전투곡 하나, 우두머리 곡 하나. 지도 곡은 지금처럼 합성음(tf_music.js)
//   anc 원시, 이집트, 로마 / east 삼국, 조선 / euro 바이킹, 성, 대항해 / war 참호, 강철, 설원, 밀림 / future 사막 행성, 사이버, 우주 / boss 모든 우두머리
// 브라우저가 Opus(webm)를 못 틀면 원래 합성곡을 그대로 씀
var TF_BGM_GROUP = { prim: 'anc', egypt: 'anc', rome: 'anc', three: 'east', joseon: 'east', norse: 'euro', castle: 'euro', sail: 'euro', trench: 'war', steel: 'war', winter: 'war', jungle: 'war', dune: 'future', cyber: 'future', space: 'future' };
function tfBgmKey(name) {
  if (typeof TF_BGM === 'undefined' || !name) return null;
  var m = /^(battle|boss)_([a-z]+)$/.exec(name); if (!m) return null;
  var k = m[1] === 'boss' ? 'boss' : TF_BGM_GROUP[m[2]];
  if (m[1] === 'boss' && !TF_BGM_GROUP[m[2]]) return null;
  return k && TF_BGM[k] ? k : null;
}
(function () {
  if (typeof MUSIC === 'undefined' || typeof document === 'undefined' || typeof TF_BGM === 'undefined') return;
  var ok = false;
  try { var a = document.createElement('audio'); ok = !!(a.canPlayType && a.canPlayType('audio/webm; codecs="opus"').replace(/no/, '')); } catch (e) { }
  if (!ok) return;
  var URLS = {};
  // 합성곡이 없는 시대(조선은 옛 곡을 빌려 씀)도 이름으로 찾을 수 있게 자리만 만들어 둠(주소는 실제 곡으로 채움)
  if (typeof SONGS !== 'undefined') Object.keys(TF_BGM_GROUP).forEach(function (m) { ['battle', 'boss'].forEach(function (kd) { if (!SONGS[kd + '_' + m] && SONGS[kd]) SONGS[kd + '_' + m] = SONGS[kd]; }); });
  function urlOf(k) {
    if (URLS[k]) return URLS[k];
    try {   // data: 주소를 그대로 쓰면 탭 메모리를 두 번 먹으므로 Blob 주소로
      var s = TF_BGM[k], i = s.indexOf(','), bin = atob(s.slice(i + 1)), u = new Uint8Array(bin.length);
      for (var j = 0; j < bin.length; j++) u[j] = bin.charCodeAt(j);
      URLS[k] = URL.createObjectURL(new Blob([u], { type: 'audio/webm' }));
    } catch (e) { URLS[k] = TF_BGM[k]; }
    return URLS[k];
  }
  function fill(name) { var r = MUSIC.resolve(name), k = tfBgmKey(r); if (k && !MUSIC.urls[r]) MUSIC.urls[r] = urlOf(k); return r; }
  var _prep = MUSIC.prepare, _play = MUSIC.play, _gc = MUSIC.gc;
  MUSIC.prepare = function (name, cb) { fill(name); return _prep.apply(this, arguments); };
  MUSIC.play = function (name) { if (name !== 'victory' && name !== 'defeat') fill(name); return _play.apply(this, arguments); };
  // 녹음 정리(gc)가 Blob 주소를 버리면 다시 못 씀: 실제 곡 주소는 정리에서 빼 둠
  MUSIC.gc = function (keep) {
    var own = {}; Object.keys(MUSIC.urls).forEach(function (n) { var k = tfBgmKey(n); if (k && MUSIC.urls[n] === URLS[k]) { own[n] = MUSIC.urls[n]; delete MUSIC.urls[n]; } });
    var r = _gc.apply(this, arguments);
    Object.keys(own).forEach(function (n) { MUSIC.urls[n] = own[n]; });
    return r;
  };
  window.__tfBgm = { key: tfBgmKey, ok: function () { return ok; }, st: function () { var a = MUSIC.audio; return { cur: MUSIC.cur, real: !!(a && Object.keys(URLS).some(function (k) { return URLS[k] === a.src; })), t: a ? +a.currentTime.toFixed(1) : -1, paused: a ? a.paused : null, dur: a ? a.duration : 0, vol: a ? a.volume : 0 }; } };   // 시험용
})();
