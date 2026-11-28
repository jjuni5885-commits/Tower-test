# 처음 사용자 흐름: 자동 1-1 → 봇으로 승리 → 결과 → 지도 → 다음 판 창. 오류, 화면 캡처
import sys, asyncio
from playwright.async_api import async_playwright
HTML = sys.argv[1]; LANG = sys.argv[2]; W, H = map(int, sys.argv[3].split('x'))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, locale=('ko-KR' if LANG == 'ko' else 'en-US'), has_touch=True)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
        await pg.goto('file://' + HTML); await pg.wait_for_timeout(1500)
        st = await pg.evaluate("__td.st()"); lang = await pg.evaluate("__i18n.lang()")
        print('lang', lang, 'scr', st['scr'], 'tut', await pg.evaluate("(document.getElementById('tut')||{}).innerText"))
        await pg.screenshot(path='/home/claude/work/shots/f_%s_1.png' % LANG)
        await pg.wait_for_timeout(500)
        await pg.evaluate("()=>{__td.closeModal(); var g=__td.G(); g.over=1; g.wave=g.N; g.lives=g.maxLives; __meta.result();}")
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path='/home/claude/work/shots/f_%s_2result.png' % LANG)
        print('over', await pg.evaluate("__td.G()&&__td.G().over"), 'modal', await pg.evaluate("__td.st().kind"))
        await pg.evaluate("()=>{var b=document.getElementById('rMap'); if(b) b.click();}"); await pg.wait_for_timeout(1800)
        await pg.screenshot(path='/home/claude/work/shots/f_%s_3map.png' % LANG)
        # 이야기가 떠 있으면 넘김
        for i in range(12):
            if await pg.evaluate("!document.getElementById('story').classList.contains('hide')"):
                await pg.mouse.click(W / 2, H / 2); await pg.wait_for_timeout(350)
        await pg.wait_for_timeout(600); await pg.screenshot(path='/home/claude/work/shots/f_%s_4after.png' % LANG)
        print('scr', await pg.evaluate("__td.st().scr"), 'plays', await pg.evaluate("__td.SAVE().plays"), 'errs', errs)
        await b.close()
asyncio.run(main())
