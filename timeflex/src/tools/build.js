// index.html 만들기: node tools/build.js          → out/index.html (지인용: 카카오 전환, 홈 화면 추가, 관리자 모드)
//                   node tools/build.js portal   → out_portal/index.html (CrazyGames 포털판: template_portal.html, 관리자 모드 뺌)
const fs = require('fs'), path = require('path');
const PORTAL = process.argv.includes('portal');
// 저장소(Tower-test)에서는 tools가 src 안에 있음: src 위치와 out 위치를 둘 다 지원
const SRC = fs.existsSync(path.join(__dirname, '..', 'src', 'util.js')) ? path.join(__dirname, '..', 'src') : path.join(__dirname, '..');
const OUT = SRC === path.join(__dirname, '..') ? path.join(SRC, '..', PORTAL ? 'out_portal' : 'out') : path.join(__dirname, '..', PORTAL ? 'out_portal' : 'out');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
const S0 = p => fs.readFileSync(path.join(SRC, p), 'utf8');
// v1.17.1 용량: 사전 파일의 줄 [한국어, en, zh, ja, ...]에서 한국어와 영어 칸만 남김(고를 수 있는 언어가 ko, en뿐, I18N_LANGS). 약 1MB 줄어듦
const I18N_STRIP = /^i18n_(data|v13_ui|v13_maps|v20)\.js$/;
const S = p => {
  const t = S0(p); if (!I18N_STRIP.test(p)) return t;
  return t.split('\n').map(l => {
    const m = l.match(/^(\s*)(\[.*\])(,?)\s*$/); if (!m) return l;
    try { const a = JSON.parse(m[2]); if (!Array.isArray(a) || a.length <= 2 || a.some(v => typeof v !== 'string')) return l; return m[1] + JSON.stringify(a.slice(0, 2)) + m[3]; } catch (e) { return l; }
  }).join('\n');
};
// 타이틀 버전 검사: util.js VERSION이 git 기록의 마지막 "타임플렉스 vX" 커밋보다 낮으면 멈춤(v1.8에 멈춰 있던 일, 12/3).
// 같은데 src를 고친 상태면 올리라고 알림. git이 없는 곳(PC 사본 등)에서는 건너뜀
(function () {
  const m = /var VERSION = 'v([\d.]+)'/.exec(S('util.js')); if (!m) return;
  const num = v => v.split('.').map(Number), cmp = (a, b) => { a = num(a); b = num(b); for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
  let log = '', dirty = false; const cp = require('child_process'), o = { cwd: SRC, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] };
  try { log = cp.execSync('git log -200 --format=%s', o); dirty = !!cp.execSync('git status --porcelain -- .', o).trim(); } catch (e) { return; }
  const last = /^타임플렉스 v([\d.]+)/m.exec(log); if (!last) return;
  if (cmp(m[1], last[1]) < 0) { console.error('타이틀 버전 v' + m[1] + '이 마지막 커밋 v' + last[1] + '보다 낮음 → src/util.js VERSION을 올리고 다시 빌드'); process.exit(1); }
  if (cmp(m[1], last[1]) === 0 && dirty) console.warn('알림: src를 고쳤는데 VERSION이 마지막 커밋과 같은 v' + m[1] + '. 새 판이면 src/util.js VERSION을 올리세요');
  console.log('타이틀 버전 v' + m[1]);
})();
// '?'로 시작하면 없어도 되는 파일 (v2.0: 갈래별 새 파일을 미리 등록해 둠, 순서 바꾸지 말 것)
const planned = ['util.js', 'data.js', '?data_towers2.js', '?data_enemies2.js', 'tf_data.js', 'tf_eras.js', '?tf_boss.js', '?stages_t1.js', '?stages_t2.js', '?stages_t3.js', '?stages_t4.js', '?stages_t5.js', '?stages_t6.js', '?stages_t7.js', '?stages_t8.js', '?stages_t9.js', '?stages_t10.js', '?stages_t11.js', '?stages_t12.js', '?stages_t13.js', '?stages_t14.js', '?stages_t15.js', '?tf_bonus.js',
  'path.js', 'logic.js', '?logic_towers2.js', '?logic_enemies2.js', '?logic_rules.js', '?logic_v22.js', 'bot.js', '?tf_alias.js', '?tf_skills.js',
  'art_core.js', 'art_map.js', '?art_map2.js', '?art_map3.js', 'art_tower.js', '?art_tower2.js', '?art_tower3.js', '?art_tower4.js',
  'art_enemy.js', '?art_enemy_ch2.js', '?art_enemy_ch3.js', '?art_enemy_ch4.js', '?tf_art_enemy.js', '?tf_art_enemy2.js', '?tf_art_v3.js', '?tf_art_v3_cfg.js', '?tf_spr.js', '?tf_art_tower.js', '?tf_art_tower2.js', '?tf_art_map.js', 'art_fx.js', '?art_fx2.js', 'render.js', '?render_tw.js', '?render_units.js',
  'audio.js', '?audio2.js', 'ui_art.js', '?ui_art2.js', 'ui.js', 'meta.js', 'gacha.js', '?chapters.js', '?loadout.js', '?admin.js', '?bonus.js', '?ui_v22.js', '?tf_audio.js', '?tf_music.js', '?tf_sfx2.js', '?tf_bgm_data.js', '?tf_bgm.js', '?tf_ui.js', '?tf_v17.js', '?tf_art18_data.js', '?tf_v18.js', '?tf_wheel.js', '?tf_deco_data.js', '?tf_deco.js', '?tf_walk_data.js', '?tf_walk.js', '?tf_map_data.js', '?tf_map.js', '?tf_feel.js', '?tf_wpn.js', '?tf_lm_data.js', '?tf_lm.js', '?tf_punch.js', '?tf_ult.js', '?tf_ultart_data.js', '?tf_ult2.js', '?tf_soldier.js', '?tf_trait.js', '?tf_chal.js', '?tf_daily.js', '?tf_newtw.js', '?tf_syn.js', '?tf_sky.js', '?tf_twread.js', '?tf_polish.js', '?tf_story.js',
  'i18n_data.js', 'i18n_v13_ui.js', 'i18n_v13_maps.js', '?i18n_v20.js', '?i18n_tf_en.js', 'i18n.js', 'main.js', '?portal.js', '?tf_side.js', '?tf_v130.js', '?tf_obmark.js', '?tf_v131.js'];
const order = planned.filter(f => f[0] !== '?' || fs.existsSync(path.join(SRC, f.slice(1)))).map(f => f.replace(/^\?/, '')).filter(f => !(PORTAL && f === 'admin.js'));
// 최상위 이름 겹침 검사 (한 함수 안에 이어 붙이면 뒤의 것이 앞의 것을 덮어씀)
const seen = {}; let dup = 0;
order.forEach(f => { const src = S(f); const re = /^(?:function\s+([A-Za-z_$][\w$]*)|var\s+([A-Za-z_$][\w$]*))/gm; let m; while ((m = re.exec(src))) { const n = m[1] || m[2]; if (seen[n] && seen[n] !== f) { console.error('겹친 이름', n, seen[n], f); dup++; } else if (seen[n] === f && m[1]) { console.error('같은 파일 안 겹친 함수', n, f); dup++; } seen[n] = f; } });
if (dup) { console.error('이름 겹침', dup, '건 → 빌드 중단'); process.exit(1); }
for (const f of order) { try { new (require('vm').Script)(S(f), { filename: f }); } catch (e) { console.error('문법 오류', f, e.message); process.exit(1); } }
// v1.31 용량: 줄 전체가 주석(//)인 줄은 빌드본에서 뺀다(약 320KB. 포털 한도 20MB까지 남은 자리가 20KB대였음). 줄 끝 주석과 코드는 그대로.
// 원본에 백틱 문자열이나 여러 줄 문자열이 없어 안전하고(2026-12-22 acorn으로 115개 파일의 구문 나무가 같음을 확인), 뺀 뒤 문법 검사를 한 번 더 한다. 주석을 남기려면 KEEP_COMMENTS=1
const KEEP = !!process.env.KEEP_COMMENTS;
const strip = (f, t) => { if (KEEP) return t; const o = t.replace(/^[ \t]*\/\/[^\n]*\n/gm, ''); try { new (require('vm').Script)(o, { filename: f }); } catch (e) { console.error('주석을 뺀 뒤 문법 오류', f, e.message); process.exit(1); } return o; };
let js = '(function(){"use strict";\n' + order.map(f => '// ---- ' + f + ' ----\n' + strip(f, S(f))).join('\n') + '\n})();';
js = js.replace(/<\/script/gi, '<\\/script');
let html = S(PORTAL ? 'template_portal.html' : 'template.html');
const fp = fs.existsSync(path.join(OUT, 'font.css')) ? path.join(OUT, 'font.css') : path.join(SRC, 'font.css');   // 저장소에는 src/font.css(글꼴 잘라 둔 것)
const font = fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : '';
html = html.replace('/*FONTS*/', () => font).replace('/*STYLE*/', () => S('style.css') + fs.readdirSync(SRC).filter(f => /^style_.*\.css$/.test(f)).sort().map(f => '\n/* ---- ' + f + ' ---- */\n' + S(f)).join('')).replace('/*SCRIPT*/', () => js);
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log('index.html', Math.round(html.length / 1024) + 'KB (글꼴 ' + Math.round(font.length / 1024) + 'KB)');
