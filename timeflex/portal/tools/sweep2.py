import sys, json, asyncio
from playwright.async_api import async_playwright
exec(open('/home/claude/work/scan/sweep.py').read().split('async def main')[0].split("HTML, OUT = ")[0])
HOOK2 = HOOK if 'HOOK' in dir() else ''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 400, 'height': 760})
        await ctx.add_init_script("try{localStorage.setItem('timeflex.v1', JSON.stringify({v:1,plays:1}))}catch(e){}")
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file:///home/claude/work/tfp/out/index.html?lang=en'); await pg.wait_for_timeout(1500)
        await pg.evaluate("__td.unlockAll()"); await pg.mouse.click(200, 380); await pg.wait_for_timeout(1200)
        await pg.evaluate("__tf.enter(1)"); await pg.wait_for_timeout(800)
        for i in range(10):
            if await pg.evaluate("!document.getElementById('story').classList.contains('hide')"): await pg.mouse.click(200, 380); await pg.wait_for_timeout(300)
        await pg.evaluate("__gc.open()"); await pg.wait_for_timeout(400)
        await pg.evaluate("__gc.pull(1, 'free')"); await pg.wait_for_timeout(1500)
        await pg.evaluate("__gc.skip && __gc.skip()"); await pg.wait_for_timeout(800)
        await pg.evaluate("__gc.res(10)"); await pg.wait_for_timeout(800); await pg.evaluate("__gc.skip()"); await pg.wait_for_timeout(600)
        await pg.evaluate("__gc.prob()"); await pg.wait_for_timeout(400); await pg.evaluate("__td.closeModal()")
        nodes = await pg.evaluate("__bn.nodes().map(function(n){return n.id})")
        await pg.evaluate("__bn.list()"); await pg.wait_for_timeout(500)
        for n in nodes:
            await pg.evaluate("(i)=>__bn.open(i)", n); await pg.wait_for_timeout(600)
            await pg.evaluate("()=>{var b=document.getElementById('bnGo'); if(b) b.click();}"); await pg.wait_for_timeout(1500)
            await pg.evaluate("__bn.left(0)"); await pg.wait_for_timeout(1500)
            await pg.evaluate("__bn.close()"); await pg.wait_for_timeout(300)
        await pg.evaluate("__td.start(1,'normal')"); await pg.wait_for_timeout(500)
        await pg.evaluate("__gc.fakePick(true, true)"); await pg.wait_for_timeout(800)
        await pg.evaluate("()=>{var g=__td.G(); g.over=-1; g.lives=0; __meta.result();}"); await pg.wait_for_timeout(800)
        await pg.evaluate("()=>{var b=document.getElementById('rCont'); if(b) b.click();}"); await pg.wait_for_timeout(800)
        miss = await pg.evaluate("(window.__i18nMissing||[]).slice()")
        print('miss', json.dumps(miss, ensure_ascii=False)); print('errs', errs)
        print('continued', await pg.evaluate("__td.G() && __td.G().over"), await pg.evaluate("__td.G() && __td.G().lives"))
        await b.close()
asyncio.run(main())
