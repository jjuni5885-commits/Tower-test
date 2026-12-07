// 화투 놀이 공용: 저장(gostop.v1, 돈은 모든 놀이가 함께), 합성 소리, 우리말 안내, 연출
'use strict';
const $ = id => document.getElementById(id);
const won = n => Math.round(n).toLocaleString('ko-KR');
const IMG = id => 'cards/' + id + '.webp';
// ---------- 저장 ----------
const KEY = 'gostop.v1';
let save = { money: 1000000, win: 0, lose: 0, nagariMul: 1, first: 0, slow: 0, sound: 1 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
// 뒤로 가기로 돌아온 화면(옛 값을 들고 있음)이 다른 놀이에서 바뀐 돈을 덮어쓰지 않게 다시 읽음
addEventListener('pageshow', e => { try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}  });
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
// ---------- 소리(합성) ----------
let AC = null, master = null;
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .72;
    const comp = AC.createDynamicsCompressor(); master.connect(comp); comp.connect(AC.destination); } catch (e) { return null; } }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
addEventListener('pointerdown', () => audio(), { capture: true });
let noiseBuf = null;
function noise() { if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; }
function nz(t, dur, f, q, vol, type) { const s = AC.createBufferSource(); s.buffer = noise(); const bp = AC.createBiquadFilter(); bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(bp); bp.connect(g); g.connect(master); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }
function tone(t, f, dur, vol, type, f2) { const o = AC.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02); }
const SND = {
  slap(strong) { // 패 내려치는 "탁"
    const t = AC.currentTime; const v = strong ? 1 : .7;
    nz(t, .05, 2600, .8, .9 * v); nz(t, .09, 900, 1.2, .7 * v); tone(t, 150, .12, .8 * v, 'sine', 60); tone(t, 420, .03, .25 * v, 'triangle');
  },
  deal() { const t = AC.currentTime; nz(t, .05, 4200, 1.2, .12); },
  flip() { const t = AC.currentTime; nz(t, .12, 5000, .7, .25, 'highpass'); nz(t + .03, .06, 3000, 1, .18); },
  swish() { const t = AC.currentTime; nz(t, .2, 1800, .6, .18); },
  take() { const t = AC.currentTime; for (let i = 0; i < 3; i++) nz(t + i * .045, .05, 2200 + i * 300, 1, .25); },
  coin() { const t = AC.currentTime; [1568, 2093, 2637].forEach((f, i) => tone(t + i * .06, f, .25, .18, 'triangle')); },
  fanfare(kind) { const t = AC.currentTime; const seq = kind === 'big' ? [523, 659, 784, 1047, 784, 1047, 1319] : [587, 784, 880, 1175];
    seq.forEach((f, i) => { tone(t + i * .09, f, .32, .2, 'sawtooth'); tone(t + i * .09, f * 2, .25, .08, 'triangle'); });
    tone(t, 130, .6, .3, 'sine'); nz(t, .25, 6000, .5, .12, 'highpass'); },
  ppeok() { const t = AC.currentTime; const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(70, t + .55);
    const lfo = AC.createOscillator(); lfo.frequency.value = 22; const lg = AC.createGain(); lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = AC.createGain(); g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .6);
    o.connect(f); f.connect(g); g.connect(master); o.start(t); lfo.start(t); o.stop(t + .62); lfo.stop(t + .62); },
  jjok() { const t = AC.currentTime; tone(t, 900, .09, .4, 'sine', 2400); nz(t, .03, 4000, 2, .3); tone(t + .12, 1600, .12, .15, 'triangle', 2600); },
  bomb() { const t = AC.currentTime; nz(t, .7, 300, .5, 1, 'lowpass'); tone(t, 90, .6, .9, 'sine', 35); nz(t, .15, 2000, .5, .5); },
  sweep() { const t = AC.currentTime; const s = AC.createBufferSource(); s.buffer = noise(); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(5000, t + .5); const g = AC.createGain(); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.5, t + .25); g.gain.exponentialRampToValueAtTime(.001, t + .55);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + .6); [1047, 1319, 1568].forEach((q, i) => tone(t + .35 + i * .07, q, .3, .15, 'triangle')); },
  steal() { const t = AC.currentTime; tone(t, 700, .12, .2, 'square', 1400); nz(t, .1, 3000, 1, .2); },
  go() { const t = AC.currentTime; [0, .12, .24].forEach(d => { tone(t + d, 110, .18, .7, 'sine', 50); nz(t + d, .08, 1500, .8, .4); }); tone(t + .3, 784, .4, .2, 'sawtooth'); tone(t + .3, 988, .4, .15, 'sawtooth'); },
  stop() { const t = AC.currentTime; [196, 247, 294].forEach(f => tone(t, f, 1.4, .18, 'triangle')); tone(t, 98, 1.5, .4, 'sine'); },
  shake() { const t = AC.currentTime; for (let i = 0; i < 6; i++) nz(t + i * .06, .05, 3500, 2, .25); },
  win() { const t = AC.currentTime; [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(t + i * .1, f, .5, .18, 'triangle')); tone(t + .6, 1047, 1, .2, 'sawtooth'); },
  lose() { const t = AC.currentTime; [392, 349, 311, 262].forEach((f, i) => tone(t + i * .18, f, .4, .2, 'triangle')); },
  tick() { const t = AC.currentTime; tone(t, 1200, .04, .12, 'square'); }
};
function sfx(name, a) { if (!save.sound) return; if (!audio()) return; try { SND[name](a); } catch (e) {} }
// 우리말 안내 목소리(폰에 한국어 목소리가 있으면)
function say(text) {
  if (!save.sound || !window.speechSynthesis) return;
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 1.05; u.pitch = 1.1;
    const v = speechSynthesis.getVoices().find(v => /ko/i.test(v.lang)); if (v) u.voice = v; else return; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
}
function toast(t, ms) { const e = $('toast'); e.textContent = t; e.classList.remove('hide'); clearTimeout(toast._t); toast._t = setTimeout(() => e.classList.add('hide'), ms || 1600); }
function sp(ms) { return ms * (save.slow ? 1.45 : 1); }
const wait = ms => new Promise(r => setTimeout(r, sp(ms)));
function shakeScreen(px) { stage.animate([{ transform: 'translateX(-50%)' }, { transform: `translate(calc(-50% + ${px}px),${px * .6}px)` }, { transform: `translate(calc(-50% - ${px * .7}px),${-px * .4}px)` }, { transform: 'translateX(-50%)' }], { duration: 220 }); }
function puff(x, y, n, color) {
  const r = stage.getBoundingClientRect();
  for (let i = 0; i < (n || 8); i++) {
    const d = document.createElement('div'); d.className = 'dust'; if (color) d.style.background = color;
    d.style.left = (r.left + x - 7) + 'px'; d.style.top = (r.top + y - 7) + 'px'; fx.appendChild(d);
    const a = Math.PI * 2 * i / (n || 8) + Math.random() * .4, dist = 30 + Math.random() * 28;
    d.animate([{ transform: 'translate(0,0) scale(.6)', opacity: .9 }, { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist * .6}px) scale(1.6)`, opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => d.remove();
  }
}
function ring(x, y, w) { // 내려칠 때 퍼지는 충격 고리
  const r = stage.getBoundingClientRect(); const d = document.createElement('div');
  d.style.cssText = `position:absolute;left:${r.left + x - w}px;top:${r.top + y - w}px;width:${w * 2}px;height:${w * 2}px;border-radius:50%;border:4px solid rgba(255,240,190,.95);box-shadow:0 0 16px rgba(255,220,120,.9)`;
  fx.appendChild(d);
  d.animate([{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(1.35)', opacity: 0 }], { duration: 320, easing: 'ease-out' }).onfinish = () => d.remove();
}
function confetti(n, colors) {
  colors = colors || ['#ffd23f', '#ff5a4a', '#4aa8ff', '#5ad06a', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div'); d.className = 'pt'; d.style.background = colors[i % colors.length];
    d.style.left = (innerWidth / 2) + 'px'; d.style.top = (innerHeight * 0.42) + 'px'; d.style.borderRadius = i % 2 ? '50%' : '2px'; fx.appendChild(d);
    const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 240;
    d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v - 60}px) rotate(${Math.random() * 720}deg)`, opacity: 1, offset: .6 },
      { transform: `translate(${Math.cos(a) * v * 1.2}px,${Math.sin(a) * v + 200}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => d.remove();
  }
}
function banner(text, opt) {
  opt = opt || {};
  return new Promise(res => {
    const wrap = document.createElement('div');
    if (opt.rays) { const r = document.createElement('div'); r.className = 'ray'; fx.appendChild(r); r.animate([{ transform: 'rotate(0) scale(.3)', opacity: 0 }, { transform: 'rotate(40deg) scale(1)', opacity: 1, offset: .3 }, { transform: 'rotate(90deg) scale(1.1)', opacity: 0 }], { duration: sp(1500) }).onfinish = () => r.remove(); }
    wrap.className = 'ban ' + (opt.color || '');
    wrap.innerHTML = (opt.cards ? '<div class="cards">' + opt.cards.map(id => `<div style="background-image:url('${IMG(id)}')"></div>`).join('') + '</div>' : '') +
      '<span class="t">' + text + '</span>' + (opt.sub ? '<span class="s">' + opt.sub + '</span>' : '');
    fx.appendChild(wrap);
    const dur = sp(opt.dur || 1100);
    const kf = opt.wobble ?
      [{ transform: 'translate(-50%,-50%) scale(.2) rotate(-20deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.25) rotate(8deg)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-6deg)', offset: .35 }, { transform: 'translate(-50%,-50%) scale(1.05) rotate(4deg)', offset: .5 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1, offset: .82 }, { transform: 'translate(-50%,-40%) scale(.9)', opacity: 0 }] :
      [{ transform: 'translate(-50%,-50%) scale(2.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.92)', opacity: 1, offset: .16 }, { transform: 'translate(-50%,-50%) scale(1.06)', offset: .26 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-62%) scale(1.04)', opacity: 0 }];
    let k = 0; const fin = () => { if (k++) return; wrap.remove(); res(); };
    wrap.animate(kf, { duration: dur, easing: 'ease-out' }).onfinish = fin; setTimeout(fin, dur + 500);
    if (!opt.wobble) setTimeout(() => shakeScreen(6), dur * 0.16);
    if (opt.confetti) setTimeout(() => confetti(opt.confetti), dur * 0.16);
  });
}
