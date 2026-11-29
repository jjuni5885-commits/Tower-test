// 포털(CrazyGames)판: boomarc/index.html(지인 판 빌드 결과)에서 카카오 전환, manifest, 서비스 워커를 빼고
// art/ 그림을 data URI로 넣어 한 파일로 만든다. 결과: game/out_portal/index.html (커밋하지 않음)
// 먼저 `npm run build`를 돌린 뒤 실행한다.
import fs from 'node:fs';
import path from 'node:path';

const GAME = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(GAME, '..', 'index.html');
const ART = path.join(GAME, '..', 'art');
const OUT = path.join(GAME, 'out_portal');
let html = fs.readFileSync(SRC, 'utf8');

const cut = (re, what) => { if (!re.test(html)) throw new Error('포털 빌드: 못 찾음 ' + what); html = html.replace(re, ''); };
cut(/<script>\(function\(\)\{var u=navigator\.userAgent[\s\S]*?<\/script>/, '카카오 전환 스크립트');
cut(/<link rel="manifest"[^>]*>\s*/, 'manifest');
cut(/<link rel="icon"[^>]*>\s*/, 'icon');
cut(/<script>if\('serviceWorker' in navigator[\s\S]*?<\/script>/, '서비스 워커 등록');

const man = JSON.parse(fs.readFileSync(path.join(ART, 'manifest.json'), 'utf8'));
const uri = (f) => `data:${f.endsWith('.png') ? 'image/png' : 'image/jpeg'};base64,` + fs.readFileSync(path.join(ART, f)).toString('base64');
const inline = { bg: {}, title: man.title ? uri(man.title) : undefined, sprites: {} };
for (const [k, f] of Object.entries(man.bg ?? {})) inline.bg[k] = uri(f);
for (const [k, s] of Object.entries(man.sprites ?? {})) inline.sprites[k] = { ...s, file: uri(s.file) };
html = html.replace('<body>', `<body>\n<script>window.__BOOMARC_ART=${JSON.stringify(inline)};</script>`);

if (/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/xmlns="[^"]*"/g, ''))) console.warn('경고: 외부 주소가 남아 있음');
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log('out_portal/index.html', (fs.statSync(path.join(OUT, 'index.html')).size / 1024 / 1024).toFixed(2) + 'MB');
