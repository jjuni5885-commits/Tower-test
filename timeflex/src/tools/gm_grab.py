# 제미나이 그림을 브라우저 화면 캡처 조각(800x600, 그림 1:1)으로 받아 한 장으로 붙인다
# 사용: python3 tools/gm_grab.py <출력.jpg> <폭> <높이> <조각.jpg>:<x>:<y> ...
# 조각은 그림의 (x, y)부터 800x600을 찍은 것. 겹치는 곳은 나중 조각이 덮음
import sys
from PIL import Image
out, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
im = Image.new('RGB', (W, H))
for a in sys.argv[4:]:
    p, x, y = a.rsplit(':', 2); x, y = int(x), int(y)
    t = Image.open(p).convert('RGB')
    if t.size != (800, 600): raise SystemExit('조각 크기 이상: %s %s' % (p, t.size))
    im.paste(t.crop((0, 0, min(800, W - x), min(600, H - y))), (x, y))
im.save(out, quality=95); print(out, im.size)
