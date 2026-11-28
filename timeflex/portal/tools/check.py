# 한글 문자열이 영어 사전에 있는지 실제 게임 번역 함수로 확인: python3 check.py <index.html> <lits.json> <out.json>
import sys, json, asyncio
from playwright.async_api import async_playwright
html, lits, outp = sys.argv[1], sys.argv[2], sys.argv[3]
L = json.load(open(lits))
uniq = sorted(set(x['s'] for x in L))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 400, 'height': 720})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + html + '?lang=en')
        await pg.wait_for_timeout(1500)
        res = await pg.evaluate("""(a) => a.map(s => { var v = window.__i18n.tr(s); return v == null ? null : v; })""", uniq)
        miss = [s for s, v in zip(uniq, res) if v is None]
        refs = {}
        for x in L:
            if x['s'] in miss: refs.setdefault(x['s'], []).append('%s:%d' % (x['f'], x['l']))
        json.dump({'total': len(uniq), 'miss': [{'s': s, 'at': refs.get(s, [])} for s in miss], 'errs': errs, 'lang': await pg.evaluate("window.__i18n.lang()")}, open(outp, 'w'), ensure_ascii=False, indent=0)
        print('lang', await pg.evaluate("window.__i18n.lang()"), 'total', len(uniq), 'missing', len(miss), 'errs', errs[:3])
        await b.close()
asyncio.run(main())
