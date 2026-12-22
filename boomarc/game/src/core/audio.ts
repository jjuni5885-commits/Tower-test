// Web Audio 절차적 사운드: 묵직한 타격음, 탄종별 발사음, UI 소리, 상황별 배경음(평상시, 위기, 보스, 서든데스)
type Mood = 'menu' | 'calm' | 'tense' | 'boss' | 'sudden' | 'win' | 'none';

export class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musBus!: GainNode;
  comp!: DynamicsCompressorNode;
  noiseBuf!: AudioBuffer;
  vol = { master: 0.8, sfx: 0.9, music: 0.55 };
  private mood: Mood = 'none';
  private nextBeat = 0;
  private beat = 0;
  private key = 0;
  private timer: number | null = null;
  private last: Record<string, number> = {};

  unlock() {
    try {
      if (!this.ctx) {
        const AC = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
        if (!AC) return;
        this.ctx = new AC();
        this.comp = this.ctx.createDynamicsCompressor();
        this.comp.threshold.value = -14; this.comp.ratio.value = 5; this.comp.attack.value = 0.003; this.comp.release.value = 0.18;
        this.master = this.ctx.createGain();
        this.sfxBus = this.ctx.createGain(); this.musBus = this.ctx.createGain();
        // 압축기 뒤에서 살짝 낮추고 부드럽게 눌러, 큰 폭발이 겹쳐도 찢어지는 소리(클리핑)가 나지 않게
        const trim = this.ctx.createGain(); trim.gain.value = 0.56;
        const soft = this.ctx.createWaveShaper();
        const cv = new Float32Array(1025);
        for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 1.2; cv[i] = Math.tanh(x) / Math.tanh(1.2) * 0.9; }
        soft.curve = cv; soft.oversample = '2x';
        this.sfxBus.connect(this.comp); this.musBus.connect(this.master); this.comp.connect(trim); trim.connect(this.master); this.master.connect(soft); soft.connect(this.ctx.destination);
        const n = this.ctx.sampleRate * 1.5;
        this.noiseBuf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.applyVol();
        this.timer = window.setInterval(() => this.schedule(), 60);
      }
      if (this.ctx.state !== 'running') void this.ctx.resume();
    } catch { /* 소리 없이 진행 */ }
  }

  applyVol() {
    if (!this.ctx) return;
    this.master.gain.value = this.vol.master;
    this.sfxBus.gain.value = this.vol.sfx;
    this.musBus.gain.value = this.vol.music * 0.85;
  }

  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  private osc(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, bus: AudioNode, t = 0, attack = 0.005) {
    const c = this.ctx!; const now = c.currentTime + t;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    this.env(g, now, attack, vol, dur);
    o.connect(g); g.connect(bus); o.start(now); o.stop(now + attack + dur + 0.05);
  }
  private noise(dur: number, vol: number, f: number, q: number, type: BiquadFilterType, bus: AudioNode, t = 0, f1?: number) {
    const c = this.ctx!; const now = c.currentTime + t;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, now); fl.Q.value = q;
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, now + dur);
    const g = c.createGain(); this.env(g, now, 0.004, vol, dur);
    s.connect(fl); fl.connect(g); g.connect(bus); s.start(now, Math.random() * 0.5); s.stop(now + dur + 0.05);
  }

  sfx(id: string, v = 1, p = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.last[id] && now - this.last[id] < 0.03) return;
    this.last[id] = now;
    const B = this.sfxBus;
    const r = 0.94 + Math.random() * 0.12;
    switch (id) {
      case 'click': this.osc('triangle', 900 * r, 600, 0.06, 0.25, B); this.osc('sine', 1800, 1400, 0.03, 0.08, B); break;
      case 'hover': this.osc('sine', 1300, 1250, 0.03, 0.05, B); break;
      case 'back': this.osc('triangle', 600, 380, 0.08, 0.2, B); break;
      case 'buy': [0, 0.07, 0.14].forEach((t, i) => this.osc('square', [880, 1175, 1568][i], [880, 1175, 1568][i], 0.09, 0.08, B, t)); break;
      case 'charge': this.osc('sawtooth', 120, 420, 0.16, 0.12 * v, B); break;
      case 'fire_shell': case 'fire_bomb': case 'fire_drill':
        this.noise(0.25, 0.7 * v, 900, 0.7, 'lowpass', B, 0, 200); this.osc('sine', 140 * r, 45, 0.3, 0.9 * v, B); this.osc('square', 300, 80, 0.07, 0.15 * v, B); break;
      case 'fire_missile': this.noise(0.35, 0.35 * v, 2500, 1, 'bandpass', B, 0, 700); this.osc('sawtooth', 300 * r, 900, 0.25, 0.08 * v, B); break;
      case 'fire_fire': this.noise(0.4, 0.5 * v, 700, 0.8, 'lowpass', B, 0, 300); this.osc('sine', 110, 50, 0.3, 0.6 * v, B); break;
      case 'fire_laser': case 'fire_tele': this.osc('sawtooth', 1800 * r, 220, 0.35, 0.22 * v, B); this.osc('square', 900, 120, 0.25, 0.1 * v, B); break;
      case 'fire_ice': this.osc('triangle', 2200 * r, 900, 0.25, 0.2 * v, B); this.noise(0.2, 0.25, 6000, 2, 'highpass', B); break;
      case 'fire_rail': this.osc('sawtooth', 2600, 300, 0.18, 0.25 * v, B); this.noise(0.15, 0.5, 3000, 1, 'bandpass', B); this.osc('sine', 90, 40, 0.25, 0.7, B); break;
      case 'fire_smoke': case 'fire_dirt': this.noise(0.3, 0.4, 600, 0.6, 'lowpass', B); this.osc('sine', 180, 90, 0.2, 0.4, B); break;
      case 'fire_meteor': this.noise(0.6, 0.4, 500, 0.5, 'lowpass', B, 0, 150); break;
      case 'boom': this.osc('sine', 95 * r, 30, 0.55, 1.0 * v, B); this.noise(0.6, 0.9 * v, 1600, 0.5, 'lowpass', B, 0, 120); this.noise(0.12, 0.5 * v, 4000, 0.7, 'highpass', B); break;
      case 'boom_big': this.osc('sine', 70 * r, 22, 1.0, 1.2, B); this.osc('triangle', 140, 30, 0.6, 0.5, B); this.noise(1.1, 1.0, 1300, 0.4, 'lowpass', B, 0, 70); this.noise(0.2, 0.6, 5000, 0.5, 'highpass', B); break;
      case 'hit': this.osc('square', 220 * r, 70, 0.12, 0.35 * v, B); this.noise(0.08, 0.5 * v, 2500, 1, 'bandpass', B); this.osc('sine', 60, 40, 0.18, 0.6 * v, B); break;
      case 'kill': this.osc('sine', 60, 25, 1.2, 1.1, B); this.noise(1.2, 0.9, 900, 0.4, 'lowpass', B, 0, 60); [0, 0.1].forEach((t) => this.osc('square', 520, 260, 0.12, 0.1, B, t)); break;
      case 'boss_die': this.sfx('boom_big'); this.sfx('kill'); [0.3, 0.6, 0.9].forEach((t) => this.osc('sine', 80, 30, 0.6, 0.9, B, t)); break;
      case 'bounce': this.osc('sine', 520 * r, 900, 0.1, 0.25, B); this.osc('triangle', 300, 200, 0.08, 0.15, B); break;
      case 'split': this.osc('square', 700, 1400, 0.08, 0.12, B); this.noise(0.1, 0.3, 3000, 2, 'bandpass', B); break;
      case 'drill': this.osc('sawtooth', 90, 140, 0.4, 0.25, B); this.noise(0.4, 0.3, 1200, 3, 'bandpass', B); break;
      case 'stick': this.osc('square', 400, 300, 0.06, 0.2, B); [0.25, 0.5, 0.75, 1.0].forEach((t) => this.osc('square', 1400, 1400, 0.04, 0.08, B, t)); break;
      case 'fire': this.noise(0.8, 0.35, 900, 0.7, 'lowpass', B, 0, 400); break;
      case 'meteor': this.noise(1.2, 0.4, 400, 0.5, 'lowpass', B, 0, 120); this.osc('sawtooth', 300, 60, 1.0, 0.08, B); break;
      case 'ion': this.osc('sawtooth', 1600, 80, 0.9, 0.3, B); this.osc('sine', 60, 30, 1.2, 1.0, B); this.noise(1.0, 0.6, 2000, 0.4, 'lowpass', B, 0, 100); break;
      case 'cut': this.osc('sawtooth', 200, 40, 0.8, 0.4, B); this.noise(0.9, 0.7, 700, 0.4, 'lowpass', B, 0, 80); break;
      case 'collapse': this.noise(1.2, 0.7, 500, 0.5, 'lowpass', B, 0, 90); this.osc('sine', 70, 30, 1.0, 0.8, B); break;
      case 'land': this.osc('sine', 110 * r, 50, 0.15, 0.5 * v, B); this.noise(0.1, 0.3 * v, 800, 0.8, 'lowpass', B); break;
      case 'tele': this.osc('sine', 300, 1600, 0.25, 0.25, B); this.osc('sine', 1600, 300, 0.25, 0.15, B, 0.2); break;
      case 'emp': this.osc('square', 80, 1200, 0.12, 0.12, B); break;
      case 'item': this.osc('triangle', 660, 1320, 0.12, 0.2, B); this.osc('sine', 990, 1980, 0.1, 0.1, B, 0.06); break;
      case 'crate': [0, 0.08, 0.16].forEach((t, i) => this.osc('triangle', [784, 988, 1319][i], [784, 988, 1319][i], 0.12, 0.2, B, t)); break;
      case 'turn': this.osc('triangle', 520, 520, 0.07, 0.15, B); this.osc('triangle', 780, 780, 0.09, 0.15, B, 0.08); break;
      case 'timeout': this.osc('square', 300, 150, 0.3, 0.15, B); break;
      case 'tick': this.osc('sine', 1500, 1500, 0.03, 0.08, B); break;
      case 'flag': this.osc('triangle', 660, 990, 0.18, 0.18, B); break;
      case 'banner': this.osc('square', 523, 523, 0.08, 0.12, B); this.osc('square', 784, 784, 0.12, 0.12, B, 0.08); this.noise(0.2, 0.25, 5000, 1, 'highpass', B); break;
      case 'bungee': [0, 0.1, 0.2, 0.32].forEach((t, i) => this.osc('square', [523, 659, 784, 1047][i], [523, 659, 784, 1047][i], 0.16, 0.14, B, t)); this.osc('sine', 1000, 200, 0.9, 0.2, B); break;
      case 'ult': this.osc('sawtooth', 200, 800, 0.4, 0.2, B); this.noise(0.5, 0.4, 3000, 0.6, 'highpass', B); break;
      case 'rage': this.osc('sawtooth', 70, 50, 1.2, 0.5, B); this.osc('square', 140, 100, 1.2, 0.15, B); break;
      case 'sudden': [0, 0.35, 0.7].forEach((t) => this.osc('square', 440, 330, 0.3, 0.18, B, t)); break;
      case 'win': [0, 0.12, 0.24, 0.4].forEach((t, i) => this.osc('square', [523, 659, 784, 1047][i], [523, 659, 784, 1047][i], i === 3 ? 0.5 : 0.14, 0.15, B, t)); break;
      case 'lose': [0, 0.2, 0.4].forEach((t, i) => this.osc('triangle', [392, 330, 262][i], [392, 330, 262][i], 0.3, 0.2, B, t)); break;
      case 'reward': this.osc('sine', 1046, 2093, 0.2, 0.15, B); break;
      case 'levelup': [0, 0.09, 0.18, 0.27, 0.36].forEach((t, i) => this.osc('square', [523, 659, 784, 1047, 1319][i], [523, 659, 784, 1047, 1319][i], 0.12, 0.12, B, t)); break;
      default: this.osc('sine', 600, 400, 0.05, 0.1, B);
    }
  }

  // ---------- 배경음: 간단한 4성부 시퀀서 ----------
  setMood(m: Mood, key = this.key) {
    if (m === this.mood && key === this.key) return;
    this.mood = m; this.key = key;
    if (this.ctx) this.nextBeat = Math.max(this.nextBeat, this.ctx.currentTime + 0.05);
  }

  private schedule() {
    if (!this.ctx || this.ctx.state !== 'running' || this.mood === 'none') return;
    const bpm = this.mood === 'sudden' ? 150 : this.mood === 'boss' ? 140 : this.mood === 'tense' ? 128 : this.mood === 'menu' ? 104 : 112;
    const step = 60 / bpm / 2;
    while (this.nextBeat < this.ctx.currentTime + 0.25) {
      this.playStep(this.beat, this.nextBeat, step);
      this.nextBeat += step;
      this.beat = (this.beat + 1) % 64;
    }
  }

  private note(n: number) { return 220 * Math.pow(2, (n + this.key) / 12); }

  private playStep(b: number, t: number, step: number) {
    const c = this.ctx!, M = this.musBus;
    const minor = this.mood === 'boss' || this.mood === 'sudden' || this.mood === 'tense';
    const prog = minor ? [0, -4, -2, -5] : [0, 5, -3, 7];
    const chord = prog[Math.floor(b / 16) % 4];
    const third = minor ? 3 : 4;
    const play = (type: OscillatorType, f: number, dur: number, vol: number, at = t) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g); g.connect(M); o.start(at); o.stop(at + dur + 0.02);
    };
    const kick = (at: number) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(40, at + 0.12); g.gain.setValueAtTime(0.9, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.18); o.connect(g); g.connect(M); o.start(at); o.stop(at + 0.2); };
    const hat = (at: number, v: number) => { const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const g = c.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.04); s.connect(f); f.connect(g); g.connect(M); s.start(at, Math.random()); s.stop(at + 0.05); };
    const snare = (at: number) => { const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; const g = c.createGain(); g.gain.setValueAtTime(0.5, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.14); s.connect(f); f.connect(g); g.connect(M); s.start(at, Math.random()); s.stop(at + 0.15); };
    const s8 = b % 8;
    if (this.mood !== 'win') {
      if (s8 === 0 || (this.mood !== 'menu' && s8 === 5) || ((this.mood === 'boss' || this.mood === 'sudden') && s8 === 3)) kick(t);
      if (s8 === 4) snare(t);
      hat(t, s8 % 2 ? 0.06 : 0.12);
      // 베이스
      const bassPat = minor ? [0, 0, 12, 0, 0, 7, 0, 10] : [0, 0, 7, 0, 12, 0, 7, 0];
      play('triangle', this.note(chord + bassPat[s8] - 24), step * 0.9, 0.32);
      // 화음 패드(마디마다)
      if (b % 16 === 0) for (const iv of [0, third, 7]) play('sine', this.note(chord + iv), step * 15, 0.05);
      // 멜로디(4마디 주기)
      const mel = minor ? [12, -1, 10, 7, -1, 8, 7, 3, 5, -1, 7, -1, 3, 2, 0, -1] : [7, -1, 9, 12, -1, 9, 7, 4, 5, 7, -1, 4, 2, -1, 0, -1];
      const mi = (b + (Math.floor(b / 32) % 2) * 3) % 16;
      if (b % 2 === 0 && mel[mi] >= 0 && Math.floor(b / 16) % 4 !== 3) play(this.mood === 'menu' ? 'triangle' : 'square', this.note(chord + mel[mi]), step * 1.6, this.mood === 'menu' ? 0.09 : 0.05);
      if (this.mood === 'sudden' && b % 4 === 2) play('sawtooth', this.note(chord + 24), step * 0.5, 0.03);
    }
  }
}

export const audio = new Audio();
