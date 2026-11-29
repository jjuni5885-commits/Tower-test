// 언어: 브라우저가 한국어면 한국어, 나머지는 영어
import type { T2 } from '../data/types';

export let LANG: 'ko' | 'en' = typeof navigator !== 'undefined' && /^ko/i.test(navigator.language || '') ? 'ko' : 'en';
export function setLang(l: 'ko' | 'en') { LANG = l; }
export function L(t: T2 | undefined): string { if (!t) return ''; return LANG === 'ko' ? t.ko : t.en; }
export function tr(ko: string, en: string): string { return LANG === 'ko' ? ko : en; }
