// 배경음: Gemini가 만든 곡 하나를 반복. 소리 끄기(M)와 함께 꺼진다
import { BGM } from './bgm_data';
let el: HTMLAudioElement | null = null;
export function bgmPlay(muted: boolean) {
  if (!BGM) return;
  if (!el) { el = new Audio(BGM); el.loop = true; el.volume = 0.32; }
  if (muted) el.pause(); else if (el.paused) el.play().catch(() => { /* 사용자 동작 전 */ });
}
