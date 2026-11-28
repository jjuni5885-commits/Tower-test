# 영어로 화면을 두루 돌며 번역 없는 한글을 모은다: python3 sweep.py <index.html> <out.json> [battles:all|N]
import sys, json, asyncio, time
from playwright.async_api import async_playwright
HTML, OUT = sys.argv[1], sys.argv[2]
NB = sys.argv[3] if len(sys.argv) > 3 else 'all'
HOOK = r"""
(function(){
  var HAN = /[ᄀ-ᇿㄱ-ㆎ가-힣]/;
  try { if (!localStorage.getItem('timeflex.v1')) localStorage.setItem('timeflex.v1', JSON.stringify({ v: 1, plays: 1 })); } catch (e) { }
  window.__cvKo = {}; window.__koSeen = {};
  var P = CanvasRenderingContext2D.prototype, f = P.fillText, s = P.strokeText;
  P.fillText = function (t) { if (typeof t === 'string' && HAN.test(t)) __cvKo[t] = 1; return f.apply(this, arguments); };
  P.strokeText = function (t) { if (typeof t === 'string' && HAN.test(t)) __cvKo[t] = 1; return s.apply(this, arguments); };
})();
"""
SCAN = r"""
(function(){
  var HAN = /[ᄀ-ᇿㄱ-ㆎ가-힣]/, out = {};
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), t;
  while ((t = w.nextNode())) { var p = t.parentNode; if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') continue; if (p.closest && p.closest('[translate="no"]')) continue; if (HAN.test(t.data)) out[t.data.trim().slice(0, 120)] = (p.id || p.className || p.nodeName) + ''; }
  document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(function (el) { ['placeholder','title','aria-label'].forEach(function (a) { var v = el.getAttribute(a); if (v && HAN.test(v)) out['@' + v] = a; }); });
  var cv = Object.keys(window.__cvKo || {}); window.__cvKo = {};
  return { dom: out, cv: cv };
})()
"""
async def main():
    R = {'dom': {}, 'cv': {}, 'miss': [], 'err': [], 'steps': 0}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 400, 'height': 760}, device_scale_factor=1)
        await ctx.add_init_script(HOOK)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: R['err'].append('PAGE ' + str(e)[:200]))
        pg.on('console', lambda m: R['err'].append(m.text[:200]) if m.type == 'error' else None)
        await pg.goto('file://' + HTML + '?lang=en'); await pg.wait_for_timeout(1500)
        async def ev(js, *a): return await pg.evaluate(js, *a)
        async def cap(name):
            d = await ev(SCAN); R['steps'] += 1
            for k, v in d['dom'].items(): R['dom'].setdefault(k, v + ' @' + name)
            for k in d['cv']: R['cv'].setdefault(k, name)
        async def click(sel, ms=250):
            ok = await ev("(s)=>{var e=document.querySelector(s); if(!e) return false; e.click(); return true;}", sel); await pg.wait_for_timeout(ms); return ok
        await cap('title')
        await ev("__td.unlockAll(); __td.ownAll();")
        await click('#sTitle', 1500); await cap('select')
        maps = await ev("__td.MAPS.map(function(M,i){return [i, M.ch||1, M.id];})")
        chs = sorted(set(m[1] for m in maps))
        for ch in chs:
            await ev("(c)=>__tf.enter(c)", ch); await pg.wait_for_timeout(500); await cap('ch%d' % ch)
            for mi, c, mid in maps:
                if c != ch: continue
                await ev("(m)=>__tf.open(m)", mi); await pg.wait_for_timeout(200); await cap('stage %s' % mid)
                if await click('#stLo', 250): await cap('lo %s' % mid); await ev("__td.closeModal()")
                await ev("__td.closeModal()")
        # 도감
        await ev("__ch.codex('tower')"); await pg.wait_for_timeout(300); await cap('codex tower')
        tks = await ev("Object.keys(__tf.towersOf ? __tf.towersOf() : {})")
        for k in tks:
            await ev("(k)=>__ch.codex('tower', k)", k); await pg.wait_for_timeout(40); await cap('codex t ' + k)
        for ech in chs:
            await ev("(e)=>__ch.codex('enemy', null, e)", ech); await pg.wait_for_timeout(150); await cap('codex e%d' % ech)
        eks = await ev("Object.keys(__tf.artOf())")
        for k in eks:
            await ev("(k)=>__ch.codex('enemy', k)", k); await pg.wait_for_timeout(30); await cap('codex e ' + k)
        await ev("__td.closeModal()")
        # 지도 단추들
        await ev("__tf.enter(1)"); await pg.wait_for_timeout(400)
        for sel in ['#bShop', '#bQuest', '#bGacha', '#bRes', '#bSet', '#bCodex']:
            if await click(sel, 400):
                await cap(sel)
                tabs = await ev("Array.prototype.map.call(document.querySelectorAll('#modal .tab, #modal [data-t]'), function(e,i){return i;})")
                for i in tabs[:8]:
                    await ev("(i)=>{var e=document.querySelectorAll('#modal .tab, #modal [data-t]')[i]; if(e) e.click();}", i); await pg.wait_for_timeout(150); await cap(sel + ' tab%d' % i)
                await ev("__td.closeModal()"); await pg.wait_for_timeout(150)
        # 전투
        sel_maps = maps if NB == 'all' else maps[:int(NB)]
        for mi, c, mid in sel_maps:
            await ev("(m)=>{__td.start(m,'normal');}", mi); await pg.wait_for_timeout(250)
            await ev("__td.bot(1); __td.speed(3);"); await cap('battle0 ' + mid)
            for k in range(4):
                await ev("()=>{var g=__td.G(); if(g&&!g.over) __td.step(1500);}"); await pg.wait_for_timeout(260); await cap('battle%d %s' % (k + 1, mid))
                if await ev("!!(__td.G()&&__td.G().over)"): break
            await pg.wait_for_timeout(300); await cap('end ' + mid)
            await ev("__td.closeModal()")
        # 일시 정지, 설정
        await ev("__td.start(0,'normal')"); await pg.wait_for_timeout(300)
        await click('#bPause', 300); await cap('pause'); await click('#pSet', 300); await cap('settings in battle'); await ev("__td.closeModal()")
        # 패배 결과
        await ev("()=>{var g=__td.G(); g.lives=0; g.over=-1; __meta.result && __meta.result();}"); await pg.wait_for_timeout(400); await cap('lose')
        R['miss'] = await ev("(window.__i18nMissing||[]).slice()")
        await b.close()
    json.dump(R, open(OUT, 'w'), ensure_ascii=False, indent=0)
    print('steps', R['steps'], 'miss', len(R['miss']), 'dom', len(R['dom']), 'cv', len(R['cv']), 'err', len(R['err']))
    for e in R['err'][:8]: print(' ERR', e)
asyncio.run(main())
