// ===== portal.js : CrazyGames 포털판 손잡이 (원본 Tower-test에는 없음, 포털판 사본에만) =====
// 빌드 순서 맨 끝(main.js 뒤). 함수 선언은 끌어올려지므로 여기서 다시 대입하면 모든 호출이 새 함수를 씀
// 1) PC 가로 화면: 세로형 화면을 가운데 기둥으로(옆은 배경). window.innerWidth를 기둥 폭으로 돌려 기존 배치 계산을 그대로 씀
// 2) 처음 온 사람: 타이틀, 이야기 없이 1-1 전투로 바로(포털 요건: 새 사용자는 바로 게임 화면)
// 3) 광고: 포털 1단계(Basic Launch)는 광고 금지. 상점 광고 보석 줄 숨김, 패배 이어하기는 판당 1번 무료
// 4) 패배 도움말: 타워플렉스 탑 이름이 섞인 옛 도움말을 타임플렉스 공통 도움말로
// 5) PC 키보드: Space 다음 웨이브, P 일시 정지, 1, 2, 3 속도, Q, W, E 기술
var PORTAL = { ads: false, col: { on: false, w: 0 } };

// ---------- 1) PC 가로 화면 기둥 ----------
function portalColFit() {
  var de = document.documentElement, W = de.clientWidth || 0, H = window.innerHeight || de.clientHeight || 0;
  var cw = Math.max(320, Math.round(H * 0.6)), on = W >= 700 && W > cw * 1.2;   // 폰 세로, 좁은 창은 원래대로 꽉 채움
  PORTAL.col.on = on; PORTAL.col.w = on ? cw : W;
  if (document.body) document.body.classList.toggle('pcol', on);
  de.style.setProperty('--colW', (on ? cw : W) + 'px');
}
try {
  Object.defineProperty(window, 'innerWidth', { configurable: true, get: function () { var w = document.documentElement.clientWidth; return PORTAL.col.on ? PORTAL.col.w : w; } });
} catch (e) { }
portalColFit();
window.addEventListener('resize', portalColFit);

// ---------- 2) 처음 온 사람은 1-1 전투로 바로 ----------
function portalFirstRun() {
  try {
    if (SAVE.plays || !MAPS.length || fdWon(MAPS[0].id)) return false;
    SAVE.story[MAPS[0].id] = 1; saveNow();   // 1-1 앞 이야기는 건너뜀(장 이야기는 지도에 들어갈 때 나옴)
    $('sTitle').classList.add('hide');
    setTimeout(function () { try { MUSIC.prepare('battle'); MUSIC.prepare('boss'); } catch (e) { } }, 600);
    startBattle(0, 'normal', false);
    return true;
  } catch (e) { try { console.error(e); } catch (x) { } return false; }
  finally { document.documentElement.classList.remove('tfFirst'); }   // 포털 틀이 처음 온 사람에게 걸어 둔 타이틀 가림을 푼다
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(portalFirstRun, 0); });
else setTimeout(portalFirstRun, 0);

// ---------- 3) 광고 (포털 1단계: 없음) ----------
metaAdShow = function (reason, onDone) {
  onDone = typeof onDone === 'function' ? onDone : function () { };
  if (reason === 'continue') { setTimeout(function () { onDone(true); }, 0); return true; }   // 이어하기는 판당 1번 무료(logic.js metaRevive가 횟수를 셈)
  setTimeout(function () { onDone(false); }, 0); return false;
};
window.adShow = metaAdShow;
var portalShowResult0 = showResult;
showResult = function (g) {
  var r = portalShowResult0.apply(this, arguments);
  try { var b = $('rCont'), rl = b ? b.querySelector('.rl') : null; if (rl) rl.textContent = '생명 3 회복하고 이어하기'; } catch (e) { }
  return r;
};

// ---------- 4) 패배 도움말 ----------
loseTip = function (g) {
  var tips = ['장애물을 부수면 금화가 나옵니다. 웨이브 사이에 눌러 두세요.', '길이 굽는 안쪽 모퉁이에 세운 탑이 길을 가장 오래 겨눕니다.', '적마다 약한 무기가 있습니다. 판 창에서 나오는 적을 누르면 약점이 보입니다.', '하늘의 적은 길을 따르지 않습니다. 하늘을 맞히는 탑을 시간의 문 가까이에 두세요.', '숨은 적은 그 적을 드러내는 탑 곁에서만 겨눌 수 있습니다.', '느리게 하는 탑을 화력 탑 사이에 두면 적이 오래 머뭅니다.', '공방에서 별로 연구를 배우면 훨씬 쉬워집니다.', '탑 하나를 끝까지 강화하면 갈래를 고를 수 있습니다.'];
  return '도움말: ' + tips[(g.mi * 3 + g.wave + SAVE.plays) % tips.length];
};

// ---------- 5) PC 키보드 ----------
function portalSpeed(n) { UI.speed = n; $('spdTxt').textContent = UI.speed + '배'; $('bSpeed').classList.toggle('on', UI.speed > 1); }
document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  if (UI.scr !== 'battle' || !G) return;
  var k = (e.key || '').toLowerCase(), story = !$('story').classList.contains('hide');
  if (story) return;
  if (k === 'p') { e.preventDefault(); if (UI.modalOpen && UI.modalKind === 'pause') closeModal(); else if (!UI.modalOpen) $('bPause').click(); return; }
  if (UI.modalOpen || UI.paused) return;
  if (k === ' ') { e.preventDefault(); $('bWave').click(); }
  else if (k === '1' || k === '2' || k === '3') { portalSpeed(+k); }
  else if (k === 'q') $('sk_rain').click();
  else if (k === 'w') $('sk_wall').click();
  else if (k === 'e') $('sk_last').click();
});
