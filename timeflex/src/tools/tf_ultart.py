# tf_ultart.py : v1.24.1 필살기 그림(제미나이) → tf_ultart_data.js
# 원본: ../art_raw/ult_push.jpg (1376x768, 자홍 배경 2x2: 매머드 달리기 두 자세, 눈덩이, 얼음 바위)
# 처리: 칸마다 자홍을 빼고(테두리 번짐 정리), 작은 조각(반짝이 표식 등)은 버림, 높이 H px WebP
import os, base64, io, json
import numpy as np, scipy.ndimage as nd
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', '..', 'art_raw'); OUT = os.path.join(HERE, '..', 'tf_ultart_data.js')
SHEETS = {'ult_push.jpg': [['mam0', 'mam1'], ['snow', 'iceb']]}
H = 170
out = {}
for fn, rows in SHEETS.items():
    im = Image.open(os.path.join(RAW, fn)).convert('RGB'); W0, H0 = im.size
    for ri, row in enumerate(rows):
        for ci, nm in enumerate(row):
            c = np.asarray(im.crop((ci * W0 // 2, ri * H0 // 2, (ci + 1) * W0 // 2, (ri + 1) * H0 // 2))).astype(np.int32)
            r, g, b = c[..., 0], c[..., 1], c[..., 2]
            mag = (r > 150) & (b > 150) & (g < 120) & (np.abs(r - b) < 80)
            fg = nd.binary_opening(~mag, iterations=1)
            lab, n = nd.label(fg); cnt = nd.sum(fg, lab, range(1, n + 1))
            keep = [i + 1 for i in range(n) if cnt[i] >= max(cnt) * 0.004]
            fg = np.isin(lab, keep) & ~((c[..., 0] > 230) & (c[..., 1] > 230) & (c[..., 2] > 230) & np.isin(lab, [i + 1 for i in range(n) if cnt[i] < max(cnt) * 0.02]))
            # 자홍 번짐: 테두리 1px 안쪽 색에서 자홍 빼기
            a = (nd.gaussian_filter(fg.astype(np.float32), 0.7) * 255).clip(0, 255).astype(np.uint8)
            rgb = c.copy(); edge = fg & ~nd.binary_erosion(fg, iterations=2)
            m = (edge if nm.startswith('mam') else fg) & (r > g + 40) & (b > g + 40); rgb[m, 0] = np.minimum(rgb[m, 0], rgb[m, 1] + 30); rgb[m, 2] = np.minimum(rgb[m, 2], rgb[m, 1] + 30)
            ys, xs = np.where(a > 8); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            img = Image.fromarray(np.dstack([rgb, a]).astype(np.uint8)[y0:y1, x0:x1], 'RGBA')
            img = img.resize((round(img.width * H / img.height), H), Image.LANCZOS)
            bio = io.BytesIO(); img.save(bio, 'WEBP', quality=74, method=6); out['ul_' + nm] = 'data:image/webp;base64,' + base64.b64encode(bio.getvalue()).decode()
            img.save('/tmp/claude-0/-home-user/dc7be412-a8ac-5d55-ac0c-9f3458cc09b0/scratchpad/sh/ul_' + nm + '.png')
            print(nm, img.size, len(bio.getvalue()), 'B')
with open(OUT, 'w') as f:
    f.write('// ===== tf_ultart_data.js : v1.24.1 필살기 그림(자동 생성: tools/tf_ultart.py, 원본 ../art_raw/ult_push.jpg) =====\n')
    f.write('var TF_ULTART = ' + json.dumps(out, separators=(',', ':')) + ';\n')
