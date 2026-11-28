# 표지 3장: 게임 타이틀 그림 + 게임 안 적/탑 그림 + 제목. python3 cover.py
import asyncio
from playwright.async_api import async_playwright
# [종류, 키, 가운데 x(비율), 발 y(비율), 높이(화면 높이 비율), z]
LAND = [
  ['e','sp_mother',0.80,0.31,0.22,1],
  ['e','mammothKing',0.13,0.91,0.52,2], ['e','eg_pharaoh',0.285,0.95,0.36,3], ['e','caveman',0.045,0.99,0.30,4],
  ['e','cy_titan',0.87,0.91,0.50,2], ['e','nr_giant',0.715,0.95,0.36,3], ['e','du_mech',0.955,0.99,0.30,4],
  ['t','sling',0.395,0.985,0.25,5], ['t','obelisk',0.455,1.0,0.22,6], ['t','tesla',0.605,0.985,0.25,5], ['t','orbital',0.545,1.0,0.22,6]]
PORT = [
  ['e','sp_mother',0.80,0.36,0.12,1],
  ['e','mammothKing',0.22,0.80,0.25,2], ['e','cy_titan',0.80,0.80,0.24,2],
  ['e','eg_pharaoh',0.10,0.93,0.19,3], ['e','nr_giant',0.90,0.93,0.19,3],
  ['t','sling',0.30,0.995,0.17,5], ['t','obelisk',0.43,1.0,0.15,6], ['t','tesla',0.70,0.995,0.17,5], ['t','orbital',0.57,1.0,0.15,6]]
SQ = [
  ['e','sp_mother',0.84,0.33,0.15,1],
  ['e','mammothKing',0.15,0.88,0.36,2], ['e','cy_titan',0.85,0.88,0.35,2],
  ['t','sling',0.33,0.995,0.22,5], ['t','obelisk',0.44,1.0,0.19,6], ['t','tesla',0.67,0.995,0.22,5], ['t','orbital',0.56,1.0,0.19,6]]
JS = r"""
(cfg) => {
  var W = innerWidth, H = innerHeight, T = document.getElementById('sTitle');
  ['.tap','.ver','.tgem','.logo .l0','.logo .l2'].forEach(function(s){ document.querySelectorAll(s).forEach(function(e){ e.style.display='none'; }); });
  var lg = document.querySelector('.logo'); lg.style.transformOrigin = '50% 0'; lg.style.transform = 'scale(' + cfg.logo + ')'; lg.style.top = cfg.logoTop + '%'; lg.style.zIndex = 20;
  var tc = document.getElementById('titleCv'); tc.style.filter = 'brightness(1.2) saturate(1.2)';
  var u = Math.min(W / 400, H / 700), by = Math.min(H * 0.8, H * 0.87 - 60), gy = by - 150 * u, R = Math.min(W * 0.36, 150 * u);
  var gl = document.createElement('div'); gl.style.cssText = 'position:absolute;left:' + (W / 2 - R * 2.4) + 'px;top:' + (gy - R * 2.4) + 'px;width:' + (R * 4.8) + 'px;height:' + (R * 4.8) + 'px;border-radius:50%;background:radial-gradient(circle, rgba(120,210,255,0.42) 0%, rgba(90,150,255,0.18) 38%, rgba(60,90,200,0) 70%);z-index:1;pointer-events:none'; T.appendChild(gl);
  var layer = document.createElement('div'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:10'; T.appendChild(layer);
  cfg.items.forEach(function (it) {
    var h = Math.round(it[4] * H), url = it[0] === 'e' ? __cv.en(it[1], h) : __cv.tw(it[1], 5, 0, h);
    var im = new Image(); im.src = url; im.style.cssText = 'position:absolute;width:' + h + 'px;height:' + h + 'px;left:' + Math.round(it[2] * W - h / 2) + 'px;top:' + Math.round(it[3] * H - h) + 'px;z-index:' + it[5] + ';filter:drop-shadow(0 ' + Math.round(h * 0.03) + 'px ' + Math.round(h * 0.05) + 'px rgba(0,0,0,0.55))';
    if (it[0] === 'e' && it[3] > 0.6) { var sh = document.createElement('div'); sh.style.cssText = 'position:absolute;left:' + Math.round(it[2] * W - h * 0.32) + 'px;top:' + Math.round(it[3] * H - h * 0.07) + 'px;width:' + Math.round(h * 0.64) + 'px;height:' + Math.round(h * 0.1) + 'px;border-radius:50%;background:rgba(10,6,20,0.45);z-index:' + (it[5] - 0.5); layer.appendChild(sh); }
    layer.appendChild(im);
  });
  return [W, H];
}
"""
async def shot(b, name, W, H, items, logo, logoTop):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
    await ctx.add_init_script("try{localStorage.setItem('timeflex.v1', JSON.stringify({v:1,plays:1}))}catch(e){}")
    pg = await ctx.new_page()
    await pg.goto('file:///home/claude/work/cov/out/index.html?lang=en'); await pg.wait_for_timeout(2200)
    await pg.evaluate(JS, {'items': items, 'logo': logo, 'logoTop': logoTop})
    await pg.wait_for_timeout(1500)
    await pg.screenshot(path='/home/claude/work/cov/covers/' + name)
    await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        await shot(b, 'timeflex_cover_1920x1080.png', 1920, 1080, LAND, 1.55, 4)
        await shot(b, 'timeflex_cover_800x1200.png', 800, 1200, PORT, 1.25, 5)
        await shot(b, 'timeflex_cover_800x800.png', 800, 800, SQ, 1.1, 3)
        await b.close()
asyncio.run(main())
