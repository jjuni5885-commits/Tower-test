// 배경음: tools/bgm_make.py로 합성한 곡 하나를 이음매 없이 반복. 소리 끄기(M)와 함께 꺼진다
// 파일은 한 바퀴(40초) + 앞 1초라서 LOOP0~LOOP0+LOOP 구간만 돌리면 mp3 앞뒤 빈칸과 무관하게 이어진다
import { audio } from './sfx';
const SRC = 'snd/bgm.mp3', LOOP0 = 0.1, LOOP = 40, VOL = 0.42;
let buf: AudioBuffer | null = null, node: AudioBufferSourceNode | null = null, loading = false, want = false, tries = 0;

function start() {
  const a = audio();
  if (!a || !buf || node) return;
  const g = a.ac.createGain(); g.gain.setValueAtTime(0.0001, a.ac.currentTime); g.gain.exponentialRampToValueAtTime(VOL, a.ac.currentTime + 1.2);
  node = a.ac.createBufferSource(); node.buffer = buf; node.loop = true; node.loopStart = LOOP0; node.loopEnd = LOOP0 + LOOP;
  node.connect(g); g.connect(a.master); node.start(0, LOOP0);
}
function stop() { if (node) { try { node.stop(); } catch { /* 이미 멈춤 */ } node.disconnect(); node = null; } }

export function bgmPlay(muted: boolean) {
  want = !muted;
  const a = audio();
  if (!a) return;
  if (!want) { stop(); return; }
  if (buf) { start(); return; }
  if (loading || tries >= 3) return; // 못 받으면 세 번까지만 다시 해 본다
  loading = true; tries++;
  fetch(SRC).then((r) => r.arrayBuffer())
    .then((b) => new Promise<AudioBuffer>((ok, no) => a.ac.decodeAudioData(b, ok, no)))
    .then((d) => { buf = d; if (want) start(); })
    .catch(() => { loading = false; /* 못 받으면 배경음 없이 */ });
}
