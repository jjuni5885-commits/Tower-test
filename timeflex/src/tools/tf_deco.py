# tf_deco.py : 땅 장식 그림(제미나이 4x4, 자홍 바탕) → src/tf_deco_data.js (TF_DECO)
# 쓰는 법: cd timeflex/src && python3 tools/tf_deco.py
# 원본: ../art_raw/deco/deco_<묶음>.jpg (1024x1024, 4x4 칸, 칸마다 장식 하나)
# 칸마다 자홍을 빼고(가장자리 자홍 물듦도 덜어 냄) 그림만 잘라 S x S 칸 한 줄로 이어 붙임. 발 자리는 칸 아래 가운데
# 15번 칸(오른쪽 아래)은 제미나이 표시가 겹쳐서 쓰지 않음
import os, io, json, base64
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, '..', '..', 'art_raw', 'deco')
OUT = os.path.join(HERE, '..', 'tf_deco_data.js')
S = 112
SKIP = {'green': [15], 'dry': [15], 'snow': [15], 'tech': [15]}

def key(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g                      # 자홍일수록 큼
    alpha = np.clip((150 - m) / 90.0, 0, 1)       # m 150 이상 투명, 60 이하 불투명
    # 자홍 물듦 덜기: 남은 픽셀에서 r, b가 g보다 넘치는 만큼 깎음
    spill = np.clip(m - 20, 0, None) * 0.8
    r2 = np.clip(r - spill, 0, 255); b2 = np.clip(b - spill, 0, 255)
    out = np.dstack([r2, g, b2, alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

data = {}
for f in sorted(os.listdir(RAW)):
    if not (f.startswith('deco_') and f.endswith('.jpg')): continue
    name = f[5:-4]
    src = Image.open(os.path.join(RAW, f)).convert('RGB')
    W, H = src.size; cw, ch = W // 4, H // 4
    tiles = []
    for i in range(16):
        if i in SKIP.get(name, []): continue
        cx, cy = (i % 4) * cw, (i // 4) * ch
        t = key(src.crop((cx + 6, cy + 6, cx + cw - 6, cy + ch - 6)))
        al = np.asarray(t)[..., 3]
        ys, xs = np.where(al > 40)
        if len(xs) < 50: continue
        bb = (max(0, xs.min() - 2), max(0, ys.min() - 2), min(t.width, xs.max() + 3), min(t.height, ys.max() + 3))
        t = t.crop(bb)
        k = (S - 4) / max(t.width, t.height)
        t = t.resize((max(1, round(t.width * k)), max(1, round(t.height * k))), Image.LANCZOS)
        cell = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        cell.paste(t, ((S - t.width) // 2, S - 2 - t.height), t)
        tiles.append((cell, t.width / S, t.height / S))
    strip = Image.new('RGBA', (S * len(tiles), S), (0, 0, 0, 0))
    for j, (c, _, _) in enumerate(tiles): strip.paste(c, (j * S, 0))
    strip.save('/tmp/deco_%s.png' % name)
    bio = io.BytesIO(); strip.save(bio, 'WEBP', quality=72, alpha_quality=70, method=6)
    raw = bio.getvalue()
    data[name] = {'src': 'data:image/webp;base64,' + base64.b64encode(raw).decode(), 'n': len(tiles), 's': S,
                  'wh': [[round(w, 2), round(h, 2)] for _, w, h in tiles]}
    print(name, len(tiles), '종', len(raw) // 1024, 'KB')

with open(OUT, 'w') as fo:
    fo.write('// 만든 곳: tools/tf_deco.py (원본 ../art_raw/deco). 손으로 고치지 말 것\nvar TF_DECO = ' + json.dumps(data, ensure_ascii=False) + ';\n')
print('tf_deco_data.js', os.path.getsize(OUT) // 1024, 'KB')
