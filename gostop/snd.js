// 녹음처럼 만든 소리 덮어쓰기(모든 화투 놀이 공용). 페이지의 sfx(), say()보다 뒤에 불러온다.
// snd/: 화투 "짝!"(모포 위 패 + 채찍 맺힘), 뒤집기, 쓸어 담기, 꽹과리/징/장구 가락(gostop 밖 /tmp 합성 스크립트로 만듦)
// voice/g: 우리말 외침(Google Gemini 음성 합성으로 만든 파일). voice/r: 컴퓨터 상대의 얄미운 말(t*), 실망한 말(s*)
// voice/h: 재촉하기. h0~h11, a0~a4는 Gemini 음성, h12부터와 a5부터는 공개 음성 AI Qwen3-TTS 1.7B VoiceDesign(Apache-2.0)으로 만들고 받아쓰기로 확인한 것
// snd/place*, deal*: 모포 덮은 상 두드림(870681), 천 위 손바닥(333516), 카드 돌리기(539274, 747561) CC0 녹음을 겹친 '모포에 던지는' 소리
// snd/slap*, flip*: freesound.org CC0 실제 카드 녹음을 잘라 겹친 것(cards/README.md)
// 파일이 없으면 원래 합성음, 기기 음성으로 돌아간다
// 목소리가 있는 재촉하기 멘트 번호(내 말 h0~h59, 컴퓨터 대꾸 a0~a14). 파일이 없는 번호는 빼 두면 글자로 뜬다
const HVH = [...Array(60).keys()], HVA = [...Array(15).keys()];
(function () {
  'use strict';
  const S = {}; // 이름 → AudioBuffer
  const RAW = {}; // 이름 → ArrayBuffer(받는 중)
  const FILES = ['slap0', 'slap1', 'slap2', 'slap3', 'place0', 'place1', 'place2', 'place3', 'flip0', 'flip1', 'flip2', 'deal0', 'deal1', 'deal2', 'deal3', 'take',
    'swish0', 'swish1', 'swish2', 'boom', 'kk_short', 'kk_fanfare', 'kk_big', 'jing', 'go_drum', 'ppeok_drum', 'lose'].map(n => ['snd/' + n + '.mp3', n]);
  const VOICE = { '나가리': 'nagari', '따닥': 'ttadak', '보너스': 'bonus', '뻑 먹었다': 'eatppeok', '뻑': 'ppeok', '스톱': 'stop', '싹쓸이': 'sseul',
    '이겼습니다': 'win', '자뻑': 'jappeok', '쪽': 'jjok', '폭탄': 'bomb', '흔들었습니다': 'shake', '흔들기': 'shake',
    '1고': 'go1', '2고': 'go2', '3고': 'go3', '4고': 'go4', '5고': 'go5', '고도리': 'godori', '홍단': 'hong', '청단': 'cheong', '초단': 'cho',
    '삼광': 'gwang3', '사광': 'gwang4', '오광': 'gwang5', '비삼광': 'bigwang', '피박': 'pibak', '광박': 'gwangbak', '멍따': 'mungtta', '고박': 'gobak',
    '다이': 'die', '콜': 'call', '하프': 'half', '체크': 'check', '삼팔광땡': 'gd38', '일팔광땡': 'gd', '일삼광땡': 'gd', '장땡': 'jang',
    '뽕': 'ppong', '피 한 장': 'steal', '3뻑': 'ppeok3', '쓰리 뻑': 'ppeok3', '광땡': 'gd', '총통': 'chong' };
  const VKEYS = [...new Set(Object.values(VOICE).concat('ttaeng'))];
  const vset = ['g'];
  vset.forEach(v => VKEYS.forEach(k => FILES.push(['voice/' + v + '/' + k + '.mp3', v + ':' + k])));
  // t1 메롱 내꺼지롱, t2 미안해서 어쩌나, t3 고맙습니다, t4 피 한 장 잘 먹을게요, t5 또 가져간다, t6 따라와 보시든가, t7 그것밖에 안 돼요, t8 오늘 운이 좋네
  // s1 아이고야, s2 아깝다, s3 내 피, s4 망했네, s5 말도 안 돼, s6 이걸 또 먹어, s7 그만 좀 해요
  // 피 이야기를 하는 말은 정말로 피를 가져갈 때(Pi)만. 내가 이겼을 때 하던 sl(졌다 졌어)은 쓰지 않음(성호님 12/24)
  const RX = { taunt: ['t1', 't2', 't3', 't6', 't7', 't8'], sad: ['s1', 's2', 's4', 's5', 's7'], tauntPi: ['t4', 't4', 't5', 't1', 't2', 't3'], sadPi: ['s3', 's3', 's6', 's1', 's2', 's5'],
    winT: ['tw'], myPpeok: ['tp'], aiPpeok: ['sp'] };
  const HAVE = 't1 t2 t3 t4 t5 t6 t7 t8 tw tp s1 s2 s3 s4 s5 s6 s7 sp'.split(' '); // voice/r 에 있는 파일
  HAVE.forEach(k => FILES.push(['voice/r/' + k + '.mp3', 'r:' + k]));
  // 한꺼번에 부르면 서버가 몇 개를 거절(503)할 때가 있어 k개씩 나눠 받고, 못 받은 것은 잠시 뒤 두 번까지 다시 받는다
  const get = ([u, n], on, left = 2) => fetch(u).then(r => { if (r.ok) return r.arrayBuffer(); throw r.status; }).then(b => { RAW[n] = b; if (on) on(n); })
    .catch(e => e === 404 || !left ? 0 : new Promise(r => setTimeout(r, 1500)).then(() => get([u, n], on, left - 1)));
  const getAll = (list, k, on) => { let i = 0; const next = () => i < list.length ? get(list[i++], on).then(next) : 0; while (k--) next(); };
  getAll(FILES, 8, n => { if (typeof AC !== 'undefined' && AC) dec(n); });
  // 재촉하기 목소리(구수하고 얄밉게, 아저씨 아줌마): voice/h/h번호 = 화면 HURRY 순서, a번호 = 컴퓨터 대꾸. 목소리가 없는 멘트는 글자로 뜸
  // 수가 많아 다른 소리를 먼저 받고 몇 초 뒤에 받으며, 풀어 두면 메모리를 많이 먹으니 말할 때 풀어서 쓴다
  const HVOICE = typeof HURRY === 'undefined' ? [] : HVH.map(i => 'h' + i).concat(HVA.map(i => 'a' + i));
  if (HVOICE.length) addEventListener('load', () => setTimeout(() => getAll(HVOICE.map(k => ['voice/h/' + k + '.mp3', 'h:' + k]), 4), 3500));
  function dec(n) { const b = RAW[n]; if (!b || S[n] || b._d) return; b._d = 1; AC.decodeAudioData(b.slice(0)).then(x => S[n] = x).catch(() => {}); }
  function decAll() { for (const n in RAW) if (n[1] !== ':' || n[0] !== 'h') dec(n); }
  function play(n, vol, rate, delay) {
    const ac = audio(); if (!ac) return false; decAll();
    const b = S[n]; if (!b) return false;
    const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1;
    const g = ac.createGain(); g.gain.value = vol == null ? 1 : vol; s.connect(g); g.connect(master); s.start(ac.currentTime + (delay || 0)); return true;
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const jit = () => 0.94 + Math.random() * 0.12;
  const MAP = {
    slap: a => play(pick(a ? ['slap0', 'slap1', 'slap2', 'slap3'] : ['place0', 'place1', 'place2', 'place3']), a ? 1.25 : 1.1, jit()),
    swish: d => play(pick(['swish0', 'swish1', 'swish2']), 0.75, jit(), typeof d === 'number' ? d : 0),
    flip: () => play(pick(['flip0', 'flip1', 'flip2']), 0.8, jit()),
    deal: d => play(pick(['deal0', 'deal1', 'deal2', 'deal3']), 0.9, jit(), typeof d === 'number' ? d : 0),
    take: () => play('take', 0.85, jit()),
    sweep: () => play('take', 0.9, 0.9) && play('kk_short', 0.7, 1, 0.15),
    jjok: () => play('kk_short', 0.6),
    fanfare: k => play(k === 'big' ? 'kk_big' : 'kk_fanfare', 0.8),
    win: () => play('kk_fanfare', 0.85),
    go: () => play('go_drum', 1),
    go3: () => play('go_drum', 1.2) && play('kk_big', 0.9, 1, 0.12) && play('jing', 0.8, 0.9, 0.3),
    power: () => play(pick(['slap0', 'slap1', 'slap2', 'slap3']), 1.6, 0.86) && play('boom', 1.1) && play(pick(['slap0', 'slap2']), 0.5, 0.7, 0.07),
    stop: () => play('jing', 0.8),
    ppeok: () => play('ppeok_drum', 1),
    lose: () => play('lose', 0.8),
    bomb: () => play('slap0', 1.3, 0.8) && play('jing', 0.7, 1, 0.05),
    steal: () => play(pick(['place0', 'place1']), 0.7, 1.15),
  };
  // 컴퓨터 상대의 한마디: 좋은 일을 컴퓨터가 하면 얄밉게, 내가 하면 실망하게. 너무 자주 하지 않게 간격을 둔다
  let lastR = 0, lastK = '';
  window.react = function (kind, delay) {
    if (!save.sound) return;
    const pool = RX[kind]; if (!pool) return;
    const now = performance.now(), once = kind === 'winT';
    if (!once && (now - lastR < 5000 || (/^(taunt|sad)/.test(kind) && Math.random() < 0.3))) return;
    const c = pool.filter(k => k !== lastK && S['r:' + k]); if (!c.length) return;
    const k = pick(c); if (play('r:' + k, 1.1, 1, delay == null ? 0.75 : delay)) { lastR = now; lastK = k; }
  };
  let hEnd = 0; // 앞말이 끝나는 때(겹치지 않게 그 뒤에 말함)
  window.hurryVoice = function (k) { // 말할 목소리가 있으면 [몇 초 뒤에 시작하는지, 몇 초 동안 말하는지], 없거나 너무 밀렸으면 null(글자로 뜸)
    const b = RAW['h:' + k], ac = save.sound && b && audio(); if (!ac) return null;
    const now = ac.currentTime, t = Math.max(now, hEnd), len = b.byteLength / 7000; if (t - now > 5) return null; // 56kbps라 크기로 길이를 앎
    hEnd = t + len + .15;
    ac.decodeAudioData(b.slice(0)).then(x => {
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = x; g.gain.value = 1.2; s.connect(g); g.connect(master); s.start(Math.max(ac.currentTime, t));
    }).catch(() => {});
    return [t - now, len];
  };
  const _sfx = window.sfx;
  window.sfx = function (name, a) {
    if (!save.sound) return;
    const f = MAP[name]; if (f && f(a)) return;
    return _sfx(name, a);
  };
  const _say = window.say;
  window.say = function (text) {
    if (!save.sound) return;
    const t = String(text).trim(), k = VOICE[t] || (t.endsWith('이겼습니다') ? 'win' : null);
    if (k && play(vset[0] + ':' + k, 1.15)) return;
    if (!k && /^\d+고$/.test(text) && play(vset[0] + ':go5', 1.15)) return;
    if (!k && /땡$/.test(text) && play(vset[0] + ':ttaeng', 1.15)) return;
    if (S['g:go3']) return; // 녹음 목소리가 있으면 기계 음성은 섞지 않는다
    return _say(text);
  };
})();
