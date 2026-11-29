// 타임플렉스 포털 미리보기 영상 2개: NODE_PATH=$(npm root -g) node timeflex/portal/tools/video.js [작업 폴더]   (저장소 맨 위에서. 먼저 cd timeflex/src && node tools/build.js portal)
// CrazyGames 요건: 가로 1080p 16:9, 세로 1080p 2:3, 15~20초, 무음, 빨리 감기 금지, 첫 장면은 표지, 마우스 커서와 홍보 글자 금지
// 방법: 포털판을 가상 시계로 한 칸씩 돌리며(초당 30칸, 게임 속도 1배) 찍는다. 3-2 코끼리 다리에서 시간 기술 3종(역행, 가속, 시간 균열)과 우두머리 등장을 보여 줌
// 세로는 540x810 화면을 2배로 찍어 1080x1620, 가로는 그 칸을 가운데 두고 양옆을 흐린 같은 화면으로 채움(landFromPort)
// 필요: playwright(전역), ffmpeg, python3 PIL(표지 크기 맞춤)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const HERE = __dirname, PORTAL = path.dirname(HERE), TF = path.dirname(PORTAL);
const WORK = process.argv[2] || '/tmp/tf_video';
const HTML = path.join(TF, 'out_portal', 'index.html');
const FPS = 30, SEC = 18, COVER_SEC = 0.7, N = FPS * SEC, NC = Math.round(FPS * COVER_SEC);
const MI = 15;   // 3-2 코끼리 다리(밝은 초록 판)
const VT = `(function(){var now=0,cbs=[];window.__vt={step:function(ms){now+=ms;var c=cbs;cbs=[];c.forEach(function(f){try{f(now)}catch(e){console.error(e)}});}};
window.requestAnimationFrame=function(f){cbs.push(f);return cbs.length;};performance.now=function(){return now;};
var s=12345;Math.random=function(){s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
localStorage.setItem('timeflex.v1',JSON.stringify({v:1,plays:5,tut:{done:1,sk_rain:1,sk_wall:1,sk_last:1},rec:{c1s01:{normal:3},c1s02:{normal:3},c1s03:{normal:3}},story:{},set:{sfx:false,music:false,vib:false,shake:true,dmgNum:true,autoWave:false}}));})();`;

// 화면 좌표: 적 무리 가운데(게임 칸 좌표 → 페이지 px)
const CLUSTER = `(function(r){var g=__td.G(),RD=__td.rd(),v=RD.view,b=RD.cv.getBoundingClientRect(),best=null,bn=0;
g.enemies.forEach(function(e){if(e.dead)return;var n=0;g.enemies.forEach(function(o){if(!o.dead&&(o.x-e.x)*(o.x-e.x)+(o.y-e.y)*(o.y-e.y)<r*r)n+=o.boss?4:1;});if(n>bn){bn=n;best=e;}});
if(!best)return null;return{x:b.left+(v.ox+best.x*v.S)/v.dpr,y:b.top+(v.oy+best.y*v.S)/v.dpr,n:bn};})`;

async function shoot(kind) {
  const land = kind === 'land', dir = path.join(WORK, kind);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext(land ? { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: 'en-US' } : { viewport: { width: 540, height: 810 }, deviceScaleFactor: 2, locale: 'en-US' });
  await ctx.addInitScript(VT);
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + HTML + '?lang=en');
  for (let i = 0; i < 60; i++) { await pg.evaluate(() => __vt.step(1000 / 60)); if (i % 10 === 9) await pg.waitForTimeout(100); }
  // 처음 보는 적 카드는 우두머리만 나오게(나머지는 본 것으로)
  const boss = await pg.evaluate((mi) => {
    var S = __td.save(); Object.keys(__td.EN).forEach(function (k) { S.seen[k] = 1; });
    __td.start(mi); return mi;
  }, MI);
  for (let i = 0; i < 40; i++) { await pg.evaluate(() => __vt.step(1000 / 60)); if (i % 10 === 9) await pg.waitForTimeout(60); }
  await pg.waitForFunction(() => __td.G() && __td.ui().scr === 'battle', null, { timeout: 20000 });
  // 판 꾸미기: 탑 11개를 길 가까이(3~4단계), 금화 넉넉히, 첫 웨이브와 적 무리
  const bk = await pg.evaluate(() => {
    __td.autoPick(); var g = __td.G(); g.gold = 60000;
    var ks = g.towersOk.slice(), p = g.paths[0], n = 0, D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (var s = Math.floor(p.n * 0.1); s < p.n && n < 12; s += Math.max(1, Math.floor(p.n / 13))) { var c0 = Math.floor(p.xs[s]), r0 = Math.floor(p.ys[s]), ok = false; D.forEach(function (d) { if (!ok && __td.build(ks[n % ks.length], c0 + d[0], r0 + d[1])) { ok = true; n++; } }); }
    g.towers.forEach(function (t, i) { for (var l = 0; l < (i % 3 === 0 ? 3 : 2); l++) __td.upgrade(t, 0); });
    __td.closeModal(); __td.ui().paused = false;
    var bossK = Object.keys(__td.EN).filter(function (k) { return __td.EN[k].boss && /^ro_/.test(k); })[0] || Object.keys(__td.EN).filter(function (k) { return __td.EN[k].boss; })[0];
    __td.save().seen[bossK] = 0; g.seenEnemies[bossK] = 0; delete g.seenEnemies[bossK]; delete __td.save().seen[bossK];
    return bossK;
  });
  await pg.addStyleTag({ content: '#toast{display:none!important}' });   // 겨누기 안내 글자는 영상에서 숨김
  for (let i = 0; i < 150; i++) await pg.evaluate(() => __vt.step(1000 / 60));   // 탑 이름 띠가 지나가게
  await pg.click('#bWave');
  const crowd = (d0) => pg.evaluate((d0) => { var g = __td.G(), ks = [];
    g.waves.forEach(function (w) { (w.groups || []).forEach(function (q) { var E = __td.EN[q.type]; if (E && !E.boss && !E.fly && ks.indexOf(q.type) < 0) ks.push(q.type); }); });
    var L = g.paths[0].len; for (var i = 0; i < 10; i++) __td.spawn(ks[i % ks.length], 0, L * d0 + (i % 5) * 0.3); g.enemies.forEach(function (e) { if (!e.vid) { e.vid = 1; e.hp = e.mhp = e.mhp * 3; } }); }, d0);
  await crowd(0.3);
  const at = {};   // 프레임 번호 → 할 일
  const plan = [
    [Math.round(2.2 * FPS), 'aimQ'], [Math.round(2.8 * FPS), 'castQ'],
    [Math.round(4.8 * FPS), 'W'],
    [Math.round(7.4 * FPS), 'aimE'], [Math.round(8.0 * FPS), 'castE'],
    [Math.round(10.6 * FPS), 'boss'], [Math.round(12.0 * FPS), 'okBoss'],
    [Math.round(13.6 * FPS), 'crowd'], [Math.round(14.6 * FPS), 'aimQ'], [Math.round(15.1 * FPS), 'castQ']
  ];
  plan.forEach(p => { at[p[0]] = p[1]; });
  let aimP = null;
  for (let i = 0; i < N; i++) {
    const f = path.join(dir, String(i).padStart(4, '0') + '.jpg');
    if (i < NC) continue;   // 표지 칸은 나중에
    const a = at[i];
    if (a === 'aimQ' || a === 'aimE') { aimP = await pg.evaluate(CLUSTER + '(1.6)'); if (aimP) { await pg.mouse.move(aimP.x, aimP.y); await pg.keyboard.press(a === 'aimQ' ? 'q' : 'e'); await pg.mouse.move(aimP.x + 1, aimP.y); } }
    else if (a === 'castQ' || a === 'castE') { const p2 = await pg.evaluate(CLUSTER + '(1.6)'); const p = p2 || aimP; if (p) await pg.mouse.click(p.x, p.y); await pg.mouse.move(2, 2); }
    else if (a === 'W') await pg.keyboard.press('w');
    else if (a === 'boss') await pg.evaluate((k) => { __td.spawn(k, 0, __td.G().paths[0].len * 0.28); }, bk);
    else if (a === 'okBoss') { if (await pg.$('#bOk')) await pg.click('#bOk'); await pg.mouse.move(2, 2); }
    else if (a === 'crowd') await crowd(0.42);
    if (await pg.evaluate(() => __td.ui().modalOpen && __td.ui().modalKind === 'pick')) await pg.evaluate(() => __td.autoPick());
    await pg.evaluate(() => { __vt.step(1000 / 60); __vt.step(1000 / 60); });
    await pg.screenshot({ path: f, type: 'jpeg', quality: 92 });
  }
  const st = await pg.evaluate(() => ({ lives: __td.G().lives, wave: __td.G().wave, en: __td.G().enemies.length }));
  console.log(kind, 'boss', bk, '끝 상태', JSON.stringify(st), '오류', errs.slice(0, 3).join(' / '));
  await b.close();
  // 표지 칸
  const cover = path.join(PORTAL, 'covers', land ? 'timeflex_cover_1920x1080.png' : 'timeflex_cover_800x1200.png');
  execFileSync('python3', ['-c', `from PIL import Image
im=Image.open(${JSON.stringify(cover)}).convert('RGB').resize((${land ? '1920,1080' : '1080,1620'}),Image.LANCZOS)
for i in range(${NC}): im.save(${JSON.stringify(dir)}+'/%04d.jpg'%i,quality=93)`]);
  return dir;
}
function enc(dir, out) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-b:v', '1800k', '-maxrate', '1800k', '-bufsize', '4M', '-movflags', '+faststart', out]);
  console.log(out, (fs.statSync(out).size / 1e6).toFixed(2), 'MB');
}
// 가로 16:9: 세로로 찍은 칸을 가운데 720x1080으로, 양옆은 같은 칸을 크게 흐리게 깔아 빈 배경을 채움(PC에서 보이는 세로 기둥 그대로, 더 크게). 표지 구간은 가로 표지
function landFromPort(pdir) {
  const dir = path.join(WORK, 'land'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cover = path.join(PORTAL, 'covers', 'timeflex_cover_1920x1080.png');
  execFileSync('python3', ['-c', `from PIL import Image, ImageFilter, ImageEnhance
import os
P=${JSON.stringify(pdir)}; D=${JSON.stringify(dir)}; N=${N}; NC=${NC}
cv=Image.open(${JSON.stringify(cover)}).convert('RGB').resize((1920,1080),Image.LANCZOS)
sh=Image.new('L',(760,1120),0)
from PIL import ImageDraw
ImageDraw.Draw(sh).rectangle((20,20,740,1100),fill=150); sh=sh.filter(ImageFilter.GaussianBlur(16))
for i in range(N):
    o=os.path.join(D,'%04d.jpg'%i)
    if i<NC: cv.save(o,quality=93); continue
    im=Image.open(os.path.join(P,'%04d.jpg'%i)).convert('RGB')
    bg=im.resize((1920,2880),Image.BILINEAR).crop((0,900,1920,1980)).filter(ImageFilter.GaussianBlur(28))
    bg=ImageEnhance.Brightness(bg).enhance(0.55)
    bg.paste((10,8,30),(580,0),sh) if False else None
    bg.paste(Image.new('RGB',(760,1120),(8,6,24)),(580,-20),sh)
    bg.paste(im.resize((720,1080),Image.LANCZOS),(600,0))
    bg.save(o,quality=92)`]);
  return dir;
}
(async () => {
  if (!fs.existsSync(HTML)) { console.error('포털판이 없음: cd timeflex/src && node tools/build.js portal'); process.exit(1); }
  fs.mkdirSync(WORK, { recursive: true });
  const pd = await shoot('port');
  enc(pd, path.join(WORK, 'timeflex_portrait_1080x1620.mp4'));
  enc(landFromPort(pd), path.join(WORK, 'timeflex_landscape_1920x1080.mp4'));
})();
