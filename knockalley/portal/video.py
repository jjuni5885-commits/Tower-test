# KNOCK ALLEY 포털 미리보기 영상 2개 만들기: python3 knockalley/portal/video.py <작업 폴더>   (저장소 맨 위에서, 크롬과 ffmpeg 필요)
# CrazyGames 요건: 가로 1080p 16:9, 세로 1080p 2:3, 15~20초, 무음, 빨리 감기 금지, 첫 장면은 표지, 마우스 커서와 홍보 글자 금지
# 방법: 원본 게임을 가상 시계로 한 칸씩 돌리며(초당 30칸, 게임 속도 그대로) 자동 플레이를 캡처. 세로는 같은 장면에서 주인공을 따라 잘라 키움
import os, sys, json, time, subprocess, shutil
from playwright.sync_api import sync_playwright
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
work = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ka_video'
FPS, SEC, COVER_SEC = 30, 18, 0.7
N = FPS * SEC
fr_dir = os.path.join(work, 'land'); pt_dir = os.path.join(work, 'port')
for d in (fr_dir, pt_dir):
    shutil.rmtree(d, ignore_errors=True); os.makedirs(d)

VT = """(function(){var now=0,cbs=[];window.__vt={step:function(ms){now+=ms;var c=cbs;cbs=[];c.forEach(function(f){try{f(now)}catch(e){console.error(e)}});}};
window.requestAnimationFrame=function(f){cbs.push(f);return cbs.length;};performance.now=function(){return now;};})();"""
# 자동 플레이: 가장 가까운 적에게 줄을 맞추고 연타, 가끔 잡아 던지기와 점프킥, 게이지가 차면 필살
BOT = """(function(){var A=window.__ka,P=A.P,G=A.G,K=A.K;if(!P||A.state!=='play')return;
K.l=K.r=K.u=K.d=false;var E=G.enemies.filter(function(e){return !e.dead&&e.hp>0&&e.st!=='fly'&&e.st!=='down';});
window.__bt=(window.__bt||0)+1;var t=window.__bt;
if(P.gauge>=100&&E.length>=2){A.press('sp');return;}
if(!E.length){K.r=true;return;}
E.sort(function(a,b){return Math.abs(a.x-P.x)+Math.abs(a.z-P.z)*2-(Math.abs(b.x-P.x)+Math.abs(b.z-P.z)*2);});var e=E[0],dx=e.x-P.x,dz=e.z-P.z;
if(Math.abs(dz)>5){if(dz>0)K.d=true;else K.u=true;}
if(Math.abs(dx)>34){if(dx>0)K.r=true;else K.l=true;}
else{ if(dx>0&&P.face<0)K.r=true; if(dx<0&&P.face>0)K.l=true;
  if(Math.abs(dz)<=8){ if(t%37===0)A.press('grab'); else if(t%37===3)A.press('grab'); else if(t%53===0)A.press('jump'); else if(t%53===4)A.press('atk'); else if(t%3===0)A.press('atk'); } }
})();"""

srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8792', '--bind', '127.0.0.1'], cwd=REPO, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
xs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = b.new_context(viewport={'width': 1920, 'height': 1080}, locale='en-US')
        ctx.add_init_script(VT)
        pg = ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:8792/knockalley/index.html')
        pg.wait_for_timeout(2500)
        for _ in range(10): pg.evaluate('__vt.step(1000/60)')
        pg.evaluate("Math.random=(function(){var s=12345;return function(){s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};})();")
        # 6판(뒷골목 배경, 적 7명 이상, 4종 섞임). 영상 중 손맛이 보이도록 강화 2개를 고른 상태(공격력, 날려 보내기)로 시작
        pg.evaluate('__ka.newRun();__ka.startRound(6);__ka.G.S.dmg=1.8;__ka.G.S.knock=1.3;__ka.P.gauge=60;')
        cover = Image.open(os.path.join(HERE, 'covers', 'knockalley_cover_1920x1080.png')).convert('RGB')
        nc = int(FPS * COVER_SEC)
        for i in range(N):
            if i < nc:
                cover.save(os.path.join(fr_dir, '%04d.jpg' % i), quality=93); xs.append(None); continue
            for _ in range(2):
                pg.evaluate(BOT)
                pg.evaluate('__vt.step(1000/60)')
            pg.screenshot(path=os.path.join(fr_dir, '%04d.jpg' % i), type='jpeg', quality=93)
            xs.append(pg.evaluate("(function(){var A=__ka;return {x:A.P.x-A.G.camX,st:A.state,r:A.G.round,hp:Math.round(A.P.hp)}})()"))
        print('끝 상태', xs[-1], '오류', errs[:3])
        b.close()
finally:
    srv.terminate()

# 세로 2:3: 가로 화면(1920x1080)에서 주인공을 따라 720x1080을 잘라 1080x1620으로 키움. 표지 구간은 세로 표지를 그대로
pc = Image.open(os.path.join(HERE, 'covers', 'knockalley_cover_800x1200.png')).convert('RGB').resize((1080, 1620), Image.LANCZOS)
cxs = None
for i in range(N):
    if xs[i] is None:
        pc.save(os.path.join(pt_dir, '%04d.jpg' % i), quality=93); continue
    im = Image.open(os.path.join(fr_dir, '%04d.jpg' % i))
    tx = xs[i]['x'] * 3 + 120   # 게임 좌표(640 폭) → 화면 1920 폭(3배), 주인공보다 조금 앞쪽을 보게
    cxs = tx if cxs is None else cxs + (tx - cxs) * 0.08    # 부드럽게 따라감
    x0 = int(max(0, min(1920 - 720, cxs - 360)))
    im.crop((x0, 0, x0 + 720, 1080)).resize((1080, 1620), Image.NEAREST).save(os.path.join(pt_dir, '%04d.jpg' % i), quality=93)

def enc(src, out, br):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', os.path.join(src, '%04d.jpg'), '-an',
                    '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-b:v', br, '-maxrate', br, '-bufsize', '4M',
                    '-movflags', '+faststart', out], check=True)
    print(out, round(os.path.getsize(out) / 1e6, 2), 'MB')
enc(fr_dir, os.path.join(work, 'knockalley_landscape_1920x1080.mp4'), '1500k')
enc(pt_dir, os.path.join(work, 'knockalley_portrait_1080x1620.mp4'), '1500k')
