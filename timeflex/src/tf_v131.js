// ===== tf_v131.js : v1.31 출시 점검 손질 =====
// 1) 웨이브 단추 글자 맞춤(모든 언어). 단추 폭은 기술 단추가 쓰고 남은 만큼으로 정해지고(tf_ult.js fit), 글자가 거기에 맞춘다
//    전에는 글자 길이에 따라 기술 단추 크기 단계가 바뀌어 웨이브마다 단추가 커졌다 작아졌고, 영어는 두 줄이 되어 위아래가 잘렸다
// 게임 규칙, 저장 형식은 건드리지 않음

// 글자 조각(이름 b, 일찍 부르기 보너스 em)이 단추 밖으로 나가거나 단추 높이를 넘으면: 큰 글자부터 11px까지 줄이고, 그래도 안 되면 이름을 숨긴다(숫자 고리, 재생 그림, 보너스, 적 그림이 뜻을 대신함)
function tfWaveLbl() {
  var b = $('bWave'), l = $('waveLbl'); if (!b || !l || !b.clientWidth) return;
  var t = [].slice.call(l.querySelectorAll('b, em')), i, fs, sz;
  b.classList.remove('wlNoLb'); for (i = 0; i < t.length; i++) t[i].style.fontSize = '';
  if (!t.length) return;
  var lim = b.getBoundingClientRect().right - (parseFloat(getComputedStyle(b).paddingRight) || 4) - (parseFloat(getComputedStyle(b).borderRightWidth) || 2);
  function over() {
    for (var c = l.firstElementChild; c; c = c.nextElementSibling) if (c.offsetWidth && c.getBoundingClientRect().right > lim + 0.5) return true;   // 가로: 조각이 단추 밖
    return b.scrollHeight > b.clientHeight + 1;                                                                                                 // 세로: 줄이 늘어 단추 높이를 넘음
  }
  if (!over()) return;
  sz = t.map(function (e) { return Math.round(parseFloat(getComputedStyle(e).fontSize)) || 12; });
  fs = Math.max.apply(null, sz);
  while (fs > 11 && over()) { fs--; for (i = 0; i < t.length; i++) if (sz[i] > fs) t[i].style.fontSize = fs + 'px'; }
  if (over() && l.querySelector('b')) {
    for (i = 0; i < t.length; i++) t[i].style.fontSize = '';
    b.classList.add('wlNoLb');
    if (over()) { fs = 13; while (fs > 10 && over()) { fs--; for (i = 0; i < t.length; i++) if (sz[i] > fs) t[i].style.fontSize = fs + 'px'; } }   // 보너스만으로도 넘치면(아주 좁은 화면) 보너스 글자를 줄임
  }
}

// 2) 불러오는 중 표시 끝내기. 틀(template*.html)의 머리 스크립트가 html.tfLd를 걸어 타이틀의 시작 단추 대신 불러오는 막대를 보이고, 여기서(준비가 끝난 뒤) 푼다
//    DOMContentLoaded 듣개는 등록한 순서대로 불린다: main.js boot → portal.js portalFirstRun(처음 온 사람은 1-1 전투로) → 여기
function tfLoaded() { try { document.documentElement.classList.remove('tfLd'); } catch (e) { } }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(tfLoaded, 0); });
else setTimeout(tfLoaded, 0);

// 3) 도전 규칙 칩(위 막대). 'Elite Tribe (Gate S…', '정예 부족 (관…'처럼 말줄임으로 잘렸다: 처음 잴 때는 들어갔다가 금화 자릿수가 늘면 넘쳤고, 번역되기 전 글자로 쟀다.
//    칩에는 괄호 뒷말을 뗀 짧은 이름만 쓰고(온전한 이름은 누르면 뜨는 설명에 그대로), 그래도 안 들어가면 표지만 남긴다. 막대 폭이나 글자가 바뀔 때마다 다시 잰다.
var tfRuleSig = '';
function tfRuleFit() {
  var b = $('hRule'); if (!b || b.classList.contains('hide')) return;
  var sp = b.querySelector('span'), hl = b.parentNode; if (!sp || !hl) return;
  var sig = hl.clientWidth + ':' + hl.textContent; if (sig === tfRuleSig) return; tfRuleSig = sig;
  b.classList.remove('ico');
  var over = false;
  try { var rg = document.createRange(); rg.selectNodeContents(sp); over = rg.getBoundingClientRect().width > sp.getBoundingClientRect().width + 0.5; } catch (e) { over = sp.scrollWidth > sp.clientWidth + 1; }
  if (over) b.classList.add('ico');
}
var tfHudInit0 = uibHudInit;
uibHudInit = function (g) {
  tfHudInit0(g);
  var b = $('hRule'), sp = b && b.querySelector('span');
  if (sp) { var t = sp.textContent, i = t.indexOf(' ('); if (i > 0) sp.textContent = t.slice(0, i); b.classList.remove('ico'); tfRuleSig = ''; }
};
setInterval(function () { try { if (UI.scr === 'battle') tfRuleFit(); } catch (e) { } }, 300);

// 4) 곡마다 음량 맞추기. 전투곡(제미나이 실제 곡, -14 LUFS)과 지도, 타이틀 곡(합성, -24 ~ -20 LUFS)을 같은 음량(0.55)으로 틀어
//    지도에서는 음악이 거의 안 들리다가 전투에 들어가면 10dB쯤 커졌다. 합성곡은 녹음할 때 잰 평균 세기(MUSIC.stat.rms)로 음량을 올려
//    전투곡보다 4dB쯤 낮은 자리에 맞춘다(최고점이 0.5 아래라 1.0으로 틀어도 찌그러지지 않음). 실제 곡은 그대로 0.55
//    음악을 잠깐 줄였다 되돌리는 곳(tf_sfx2.js)과 멈춤(MUSIC.stop)은 모두 MUSIC.vol을 읽으므로 그대로 따라온다
var TF_MUS_VOL0 = typeof MUSIC !== 'undefined' ? MUSIC.vol : 0.55, TF_MUS_RMS = 0.058;
function tfMusVol(name) {
  try {
    var r = MUSIC.resolve(name), st = MUSIC.stat[r];
    if ((typeof tfBgmKey === 'function' && tfBgmKey(r)) || !st || !(st.rms > 0)) return TF_MUS_VOL0;
    return Math.min(1, Math.max(0.4, TF_MUS_RMS / st.rms));
  } catch (e) { return TF_MUS_VOL0; }
}
if (typeof MUSIC !== 'undefined') {
  var tfMusPlay0 = MUSIC.play;
  MUSIC.play = function (name) {
    if (name !== 'victory' && name !== 'defeat') { var v = tfMusVol(name), same = MUSIC.cur === MUSIC.resolve(name); MUSIC.vol = v; if (same && MUSIC.audio && !MUSIC.audio.paused) { try { MUSIC.audio.volume = v; } catch (e) { } } }
    return tfMusPlay0.apply(this, arguments);
  };
}

// 5) 알림(토스트)과 막대 위 필살기 단추. 필살기 단추가 막대 위로 올라간 화면(폰 대부분)에서 알림이 그 단추를 덮었다
//    (영어는 두 줄이라 통째로 가림). 그런 전투 화면에서는 알림을 단추 위로 올린다(style_v131.css #toast.tfUp)
var tfToast0 = toast;
toast = function (msg, ms) {
  try { $('toast').classList.toggle('tfUp', UI.scr === 'battle' && document.body.classList.contains('ultUp')); } catch (e) { }
  return tfToast0(msg, ms);
};
