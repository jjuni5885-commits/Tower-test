// 효과음: 파일 없이 WebAudio로 합성. 톤은 유리·금속 공명 + 끈적한 액체(Gemini와 합의 12/5)
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let verb: ConvolverNode | null = null;
export let muted = false;
const VOL = 0.9; // 전체 음량(배경음은 bgm.ts에서 따로 낮춤)
try { muted = localStorage.getItem('slimesplit.mute') === '1'; } catch { /* 저장 불가 */ }

export function setMuted(v: boolean) {
  muted = v;
  try { localStorage.setItem('slimesplit.mute', v ? '1' : '0'); } catch { /* 저장 불가 */ }
  if (master) master.gain.value = v ? 0 : VOL;
}

// 첫 입력 때 부른다(iOS는 사용자 동작 안에서만 소리가 열림)
export function unlock() {
  if (!ac) {
    const C = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext });
    const Ctor = C.AudioContext || C.webkitAudioContext;
    if (!Ctor) return;
    ac = new Ctor();
    master = ac.createGain(); master.gain.value = muted ? 0 : VOL;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp); comp.connect(ac.destination);
    // 짧은 방 울림(돌 방)
    verb = ac.createConvolver();
    const len = Math.floor(ac.sampleRate * 1.1), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    verb.buffer = ir;
    const vg = ac.createGain(); vg.gain.value = 0.22;
    verb.connect(vg); vg.connect(master);
  }
  if (ac.state === 'suspended') ac.resume();
}

export function audio() { return ac && master ? { ac, master } : null; }
// 탭이 가려지면 소리를 멈춘다(포털 기준: 안 보일 때 소리 금지)
export function audioHidden(hidden: boolean) { if (!ac) return; if (hidden) ac.suspend(); else ac.resume(); }

function out(pan = 0, wet = true): AudioNode {
  const p = ac!.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(master!); if (wet) p.connect(verb!);
  return p;
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, pan = 0, delay = 0, wet = true) {
  const t = ac!.currentTime + delay;
  const o = ac!.createOscillator(), g = ac!.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out(pan, wet)); o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur: number, vol: number, freq: number, q: number, pan = 0, delay = 0, type: BiquadFilterType = 'bandpass', f1 = freq) {
  const t = ac!.currentTime + delay;
  const n = Math.floor(ac!.sampleRate * dur), b = ac!.createBuffer(1, n, ac!.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac!.createBufferSource(); s.buffer = b;
  const f = ac!.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = ac!.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out(pan)); s.start(t);
}

// 유리 공명: 배음이 어긋난 사인 몇 개
function glass(f: number, vol: number, dur: number, pan = 0, delay = 0) {
  [1, 2.76, 5.4].forEach((m, i) => tone('sine', f * m, f * m * 0.995, dur / (1 + i * 0.6), vol / (1 + i * 1.6), pan, delay));
}

const ok = () => !!ac && !muted;
const jit = () => 0.94 + Math.random() * 0.12;

export const SFX = {
  select(pan = 0) { if (!ok()) return; glass(880 * jit(), 0.07, 0.35, pan); tone('sine', 300, 520, 0.08, 0.06, pan); },
  move(pan = 0) { if (!ok()) return; const j = jit(); tone('sine', 180 * j, 420 * j, 0.12, 0.12, pan); tone('sine', 420 * j, 160 * j, 0.16, 0.1, pan, 0.1); noise(0.08, 0.05, 900, 2, pan, 0.12); },
  hit(pan = 0, big = false) {
    if (!ok()) return;
    tone('sine', big ? 120 : 160, 45, 0.22, 0.5, pan, 0, false);   // 쿵
    noise(0.12, 0.35, 1800, 0.8, pan, 0, 'lowpass', 300);           // 퍽
    tone('triangle', 520 * jit(), 260, 0.09, 0.12, pan);            // 젤 출렁
    noise(0.05, big ? 0.34 : 0.26, 2600, 1.2, pan);                 // 찰싹(휴대폰 스피커에서도 들리는 가운데 소리)
    tone('triangle', 900 * jit(), 300, 0.07, 0.16, pan);
    glass(620 * jit(), 0.05, 0.5, pan, 0.02);
  },
  pop(pan = 0) { if (!ok()) return; const j = jit(); tone('sine', 300 * j, 1400 * j, 0.07, 0.3, pan); noise(0.1, 0.2, 3000, 1.5, pan, 0.03); glass(1320 * j, 0.09, 0.7, pan, 0.04); },
  split(pan = 0) { if (!ok()) return; noise(0.18, 0.22, 600, 3, pan, 0, 'bandpass', 2400); tone('sawtooth', 220, 110, 0.15, 0.05, pan); tone('sine', 500, 900, 0.1, 0.1, pan - 0.3, 0.05); tone('sine', 500, 900, 0.1, 0.1, pan + 0.3, 0.07); },
  fall(pan = 0) { if (!ok()) return; tone('sine', 700, 90, 0.5, 0.16, pan); noise(0.45, 0.08, 2000, 4, pan, 0, 'bandpass', 200); tone('sine', 70, 40, 0.3, 0.3, pan, 0.42, false); },
  splat(pan = 0) { if (!ok()) return; noise(0.14, 0.3, 800, 1, pan, 0, 'lowpass', 200); tone('sine', 140, 60, 0.15, 0.25, pan, 0, false); },
  merge(pan = 0) { if (!ok()) return; tone('sine', 200, 380, 0.25, 0.18, pan); tone('triangle', 300, 600, 0.3, 0.06, pan, 0.06); [523, 659, 784].forEach((f, i) => glass(f, 0.06, 0.8, pan, 0.12 + i * 0.07)); },
  enemyTurn() { if (!ok()) return; tone('sine', 110, 104, 0.6, 0.18, 0, 0, false); glass(233, 0.05, 1.0, 0); },
  yourTurn() { if (!ok()) return; glass(587, 0.06, 0.6, -0.2); glass(880, 0.05, 0.7, 0.2, 0.08); },
  button() { if (!ok()) return; tone('triangle', 600, 400, 0.05, 0.08, 0, 0, false); },
  deny() { if (!ok()) return; tone('square', 160, 120, 0.1, 0.04, 0, 0, false); },
  win() { if (!ok()) return; [523, 659, 784, 1047].forEach((f, i) => { glass(f, 0.1, 1.4, (i - 1.5) * 0.3, i * 0.11); tone('triangle', f / 2, f / 2, 0.3, 0.05, 0, i * 0.11); }); },
  star(i: number) { if (!ok()) return; const f = [784, 988, 1319][i] ?? 1319; glass(f, 0.12, 0.9, (i - 1) * 0.4); tone('triangle', f / 2, f, 0.12, 0.06, (i - 1) * 0.4); noise(0.08, 0.06, 5000, 2, (i - 1) * 0.4); },
  lose() { if (!ok()) return; [392, 330, 262, 196].forEach((f, i) => glass(f, 0.08, 1.2, 0, i * 0.18)); tone('sine', 80, 40, 1.2, 0.2, 0, 0.5, false); },
};
