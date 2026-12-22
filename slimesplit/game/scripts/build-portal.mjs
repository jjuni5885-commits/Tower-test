// 포털(CrazyGames)판 한 파일 만들기: npm run portal → game/out_portal/index.html (커밋하지 않음)
// 원본에서 빌드만 한다. 빼는 것: 카카오/앱 안 브라우저 넘기기, manifest, 아이콘 링크, 서비스 워커 등록, 시험용 손잡이 window.__ss(portal 모드에서 안 넣음)
// 넣는 것: 배경음 snd/bgm.mp3 를 data URL로(외부 파일 0개)
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const GAME = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(GAME, 'out_portal');
execSync('npx tsc --noEmit && npx vite build --mode portal --outDir out_portal --emptyOutDir', { cwd: GAME, stdio: 'inherit' });
let html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
const cut = (re, what) => { if (!re.test(html)) throw new Error('포털 빌드 중단: 원본에서 찾을 줄이 바뀜 -> ' + what); html = html.replace(re, ''); };
cut(/<script>\(function\(\)\{var u=navigator\.userAgent[\s\S]*?<\/script>/, '카카오 전환 스크립트');
cut(/<link rel="manifest"[^>]*>\s*/, 'manifest');
cut(/<link rel="icon"[^>]*>\s*/, 'icon');
cut(/<script>if\('serviceWorker' in navigator[\s\S]*?<\/script>/, '서비스 워커 등록');
const bgm = 'data:audio/mpeg;base64,' + fs.readFileSync(path.join(GAME, 'public', 'snd', 'bgm.mp3')).toString('base64');
if (html.split('snd/bgm.mp3').length !== 2) throw new Error('포털 빌드 중단: snd/bgm.mp3 가 한 번 나와야 함');
html = html.replace('snd/bgm.mp3', bgm);
const left = [...new Set(html.match(/["'(](?:https?:)?\/\/[^"')\s]+|snd\/[\w.]+|sw\.js|manifest\.webmanifest|__ss|ontouchstart|maxTouchPoints|requestFullscreen/g) || [])].filter((u) => !/w3\.org/.test(u));
if (left.length) throw new Error('포털 빌드 중단: 남은 외부 주소/금지 코드 ' + JSON.stringify(left));
for (const f of fs.readdirSync(OUT)) if (f !== 'index.html') fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log('out_portal/index.html', (fs.statSync(path.join(OUT, 'index.html')).size / 1024 / 1024).toFixed(2) + 'MB', '남은 주소 []');
