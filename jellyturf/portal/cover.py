# 젤리 땅따먹기 포털 표지 3장: python3 jellyturf/portal/cover.py   (저장소 맨 위에서)
# 게임 첫 화면 데모(봇끼리 땅따먹기)를 찍고 제목 로고만 남긴 뒤, 젤리 그림을 앞에 크게 얹는다.
# 결과: jellyturf/portal/covers/jellyturf_cover_{1920x1080,800x1200,800x800}.png
import os, sys, time, subprocess
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)
out = os.path.join(HERE, 'covers'); os.makedirs(out, exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8793', '--bind', '127.0.0.1'], cwd=GAME, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
JS = open(os.path.join(HERE, 'cover.js'), encoding='utf-8').read()
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h in [(1920, 1080), (800, 1200), (800, 800)]:
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='en-US')
            ctx.add_init_script("localStorage.setItem('jellyturf.v1',JSON.stringify({sound:0,music:0,day:'x'}))")
            pg = ctx.new_page()
            pg.goto('http://127.0.0.1:8793/index.html')
            pg.wait_for_timeout(9000)  # 데모 땅이 자라게
            pg.evaluate(JS, [w, h])
            pg.wait_for_timeout(600)
            f = os.path.join(out, 'jellyturf_cover_%dx%d.png' % (w, h))
            pg.screenshot(path=f)
            print(f, os.path.getsize(f))
            ctx.close()
        b.close()
finally:
    srv.terminate()
