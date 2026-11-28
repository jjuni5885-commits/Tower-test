# 화면 캡처: python3 shots.py <index.html> <접두어> <WxH> [lang] [fresh]
import sys, asyncio
from playwright.async_api import async_playwright
HTML, PFX, WH = sys.argv[1], sys.argv[2], sys.argv[3]
LANG = sys.argv[4] if len(sys.argv) > 4 else 'en'
FRESH = len(sys.argv) > 5 and sys.argv[5] == 'fresh'
W, H = map(int, WH.split('x'))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file://' + HTML + ('?lang=' + LANG if LANG else '')); await pg.wait_for_timeout(1800)
        D = '/home/claude/work/shots/' + PFX
        await pg.screenshot(path=D + '_1title.png')
        if FRESH:
            await pg.wait_for_timeout(1500); await pg.screenshot(path=D + '_2first.png')
            await pg.wait_for_timeout(4000); await pg.screenshot(path=D + '_3first5s.png')
        else:
            await pg.evaluate("__td.unlockAll(); __td.ownAll();")
            await pg.mouse.click(W / 2, H / 2); await pg.wait_for_timeout(1500); await pg.screenshot(path=D + '_2select.png')
            await pg.evaluate("__tf.enter(1)"); await pg.wait_for_timeout(700); await pg.screenshot(path=D + '_3map.png')
            await pg.evaluate("__tf.open(0)"); await pg.wait_for_timeout(500); await pg.screenshot(path=D + '_4stage.png')
            await pg.evaluate("__td.closeModal(); __td.start(2,'normal')"); await pg.wait_for_timeout(800)
            await pg.evaluate("__td.bot(1); __td.step(2400)"); await pg.wait_for_timeout(700); await pg.screenshot(path=D + '_5battle.png')
        print('errs', errs)
        await b.close()
asyncio.run(main())
