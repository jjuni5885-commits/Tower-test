# KNOCK ALLEY 포털 표지 3장 만들기: python3 knockalley/portal/cover.py   (저장소 맨 위에서, 크롬 필요)
# 결과: knockalley/portal/covers/knockalley_cover_{1920x1080,800x1200,800x800}.png
import os, sys, time, subprocess
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)
out = os.path.join(HERE, 'covers'); os.makedirs(out, exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8791', '--bind', '127.0.0.1'], cwd=GAME, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for w, h in [(1920, 1080), (800, 1200), (800, 800)]:
            pg = b.new_page(viewport={'width': w, 'height': h})
            pg.goto('http://127.0.0.1:8791/portal/cover.html?w=%d&h=%d' % (w, h))
            pg.wait_for_function("document.title==='ready'", timeout=15000)
            pg.wait_for_timeout(300)
            f = os.path.join(out, 'knockalley_cover_%dx%d.png' % (w, h))
            pg.locator('#c').screenshot(path=f)
            print(f, os.path.getsize(f))
            pg.close()
        b.close()
finally:
    srv.terminate()
