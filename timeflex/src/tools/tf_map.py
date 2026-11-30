# 장 지도 그림(제미나이) → src/tf_map_data.js
# 원본: art_raw/maps/m01.jpg .. m15.jpg (layout_guide.png 배치 그대로 그린 세로 그림)
# 판 단추 자리: LAY(그림 안 0~1 좌표). 그림마다 길이 조금 어긋나면 art_raw/maps/maps.json {"3": {"pts": [[x,y],...7개]}} 로 고침
import os, json, base64, io
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.dirname(HERE); RAW = os.path.join(SRC, '..', 'art_raw', 'maps')
LAY = {'nodes': [[0.27, 0.80], [0.73, 0.71], [0.27, 0.61], [0.73, 0.51], [0.27, 0.41], [0.73, 0.31], [0.50, 0.17]],
       'bonus': {'2': [0.86, 0.615], '4': [0.14, 0.31]}}
OW, Q = 540, 62
fix = json.load(open(os.path.join(RAW, 'maps.json'))) if os.path.exists(os.path.join(RAW, 'maps.json')) else {}
out = {}; tot = 0
for ch in range(1, 16):
    p = os.path.join(RAW, 'm%02d.jpg' % ch)
    if not os.path.exists(p): continue
    im = Image.open(p).convert('RGB'); w, h = im.size
    # 제미나이 반짝이 표시(오른쪽 아래에서 (128,120) 자리) → 왼쪽 옆 조각을 부드럽게 덮음
    from PIL import ImageDraw, ImageFilter
    cx, cy, R = w - 128, h - 120, 30
    patch = im.crop((cx - R - 66, cy - R, cx + R - 66, cy + R)); mk = Image.new('L', (2 * R, 2 * R), 0); ImageDraw.Draw(mk).ellipse((6, 6, 2 * R - 6, 2 * R - 6), fill=255); mk = mk.filter(ImageFilter.GaussianBlur(5))
    im.paste(patch, (cx - R, cy - R), mk)
    fx = fix.get(str(ch), {}); P = [list(q) for q in fx.get('pts', LAY['nodes'])]; Bn = dict(fx.get('bon', LAY['bonus']))
    # 그림 가장자리 종이 테두리 등은 crop [왼, 위, 오른, 아래] 비율로 잘라 냄(단추 자리도 같이 옮김)
    if 'crop' in fx:
        l, t, r, b = fx['crop']; im = im.crop((round(w * l), round(h * t), round(w * (1 - r)), round(h * (1 - b)))); w, h = im.size
        mv = lambda q: [round((q[0] - l) / (1 - l - r), 4), round((q[1] - t) / (1 - t - b), 4)]
        P = [mv(q) for q in P]; Bn = {k: mv(v) for k, v in Bn.items()}
    # 9:16보다 넓으면 가운데를 9:16으로 자름(배치 안내 그림과 같은 비율)
    if w / h > 0.5625 + 0.01:
        nw = round(h * 0.5625); o = (w - nw) // 2; im = im.crop((o, 0, o + nw, h))
        P = [[round((q[0] * w - o) / nw, 4), q[1]] for q in P]; Bn = {k: [round((v[0] * w - o) / nw, 4), v[1]] for k, v in Bn.items()}; w = nw; fx = dict(fx, pts=P)
    oh = round(OW * h / w); im = im.resize((OW, oh), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=Q, method=6); d = b.getvalue(); tot += len(d)
    e = {'src': 'data:image/webp;base64,' + base64.b64encode(d).decode(), 'w': OW, 'h': oh}
    if 'pts' in fx or 'crop' in fx: e['pts'] = P
    if 'bon' in fx or 'crop' in fx: e['bon'] = Bn
    out[ch] = e
js = '// ===== tf_map_data.js : 장 지도 그림(자동 생성: tools/tf_map.py, 원본 ../art_raw/maps) =====\nvar TF_MAPLAY = ' + json.dumps(LAY) + ';\nvar TF_MAPBG = ' + json.dumps(out) + ';\n'
open(os.path.join(SRC, 'tf_map_data.js'), 'w').write(js)
print(len(out), '장', tot // 1024, 'KB')
