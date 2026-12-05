# Gemini 슬라임 시트(마젠타 배경, 위: 아군 1~4, 아래: 적 1~4) → 배경 빼고 잘라 src/render/sprites_data.ts
# 쓰는 법: python3 tools/sprites.py art_raw/slimes_top.png art_raw/slimes_bottom.png
import sys, base64, io
from PIL import Image
import numpy as np

OUT = 128  # 크기 4 몸 지름 기준 픽셀

def key(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # 마젠타에 가까울수록 투명: r,b 높고 g 낮음
    mag = np.clip((np.minimum(r, b) - g - 60) / 120, 0, 1)
    alpha = 1 - mag
    # 가장자리 마젠타 번짐 빼기
    rgb = a.copy()
    m = mag[..., None]
    rgb = np.where(alpha[..., None] > 0.02, (rgb - m * np.array([255, 0, 255])) / np.maximum(alpha[..., None], 0.02), 0)
    rgb = np.clip(rgb, 0, 255)
    out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def blobs(im):
    al = np.asarray(im)[..., 3] > 40
    cols = al.any(axis=0)
    runs, inside, s = [], False, 0
    for x, v in enumerate(cols):
        if v and not inside: inside, s = True, x
        if not v and inside:
            inside = False
            if x - s > 20: runs.append((s, x))
    if inside: runs.append((s, len(cols)))
    res = []
    for (x0, x1) in runs:
        rows = al[:, x0:x1].any(axis=1)
        ys = np.where(rows)[0]
        res.append((x0, ys[0], x1, ys[-1] + 1))
    return res

sprites = []
widths = []
for side, path in enumerate(sys.argv[1:3]):
    im = key(Image.open(path))
    bs = blobs(im)
    assert len(bs) == 4, (path, bs)
    for (x0, y0, x1, y1) in bs:
        widths.append(x1 - x0)
        sprites.append(im.crop((x0, y0, x1, y1)))
big = max(widths)
lines = ['// tools/sprites.py가 만든 파일. 손으로 고치지 않는다', 'export const SPRITES: { src: string; w: number; h: number }[] = [']
total = 0
for i, sp in enumerate(sprites):
    # 크기 4의 너비를 OUT으로 맞추고 나머지는 같은 비율
    k = OUT / big * 1.0
    w, h = max(8, round(sp.width * k * 1.25)), max(8, round(sp.height * k * 1.25))
    sp = sp.resize((w, h), Image.LANCZOS)
    buf = io.BytesIO(); sp.save(buf, 'WEBP', quality=88, method=6)
    total += buf.tell()
    lines.append(f"  {{ src: 'data:image/webp;base64,{base64.b64encode(buf.getvalue()).decode()}', w: {w}, h: {h} }},")
lines.append('];')
open('src/render/sprites_data.ts', 'w').write('\n'.join(lines) + '\n')
print('bytes', total, [s.size for s in sprites])
