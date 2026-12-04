# 타임플렉스 시대 지형물(v1.10.2): art_raw/landmarks_N.jpg(제미나이, 자홍 배경 4x2) → src/tf_lm_data.js (TF_LM[키] = WebP data URL)
# 사용: cd timeflex/src && python3 tools/tf_lm.py
# 칸 순서와 키는 SHEETS. 키는 'lm' + 장 + 번호(장마다 둘). 그림 폭 W_OUT px
import os, io, base64, sys
import numpy as np
from PIL import Image
import scipy.ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', '..', 'art_raw')
SHEETS = {
  'landmarks_1.jpg': ['lm1a', 'lm1b', 'lm2a', 'lm2b', 'lm3a', 'lm3b', 'lm4a', 'lm4b'],
  'landmarks_2.jpg': ['lm5a', 'lm5b', 'lm6a', 'lm6b', 'lm7a', 'lm7b', 'lm8a', 'lm8b'],
  'landmarks_3.jpg': ['lm9a', 'lm9b', 'lm10a', 'lm10b', 'lm11a', 'lm11b', 'lm12a', 'lm12b'],
  'landmarks_4.jpg': ['lm13a', 'lm13b', 'lm14a', 'lm14b', 'lm15a', 'lm15b', None, None],
}
W_OUT = 200
def cut(p, names):
    a = np.asarray(Image.open(p).convert('RGB')).astype(np.int32); H, W = a.shape[:2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = ((r - g > 60) & (b - g > 60) | (r - g > 40) & (b - g > 28) & (g < 60)) & (np.abs(r - b) < 90)   # 자홍과 그 위 그림자(어두운 자홍)
    fg = nd.binary_opening(~bg, iterations=2)
    lab, n = nd.label(fg); cnt = nd.sum(fg, lab, range(1, n + 1)); cen = nd.center_of_mass(fg, lab, range(1, n + 1))
    cells = {}
    for i in range(n):
        if cnt[i] < 200: continue
        cy, cx = cen[i]; ci = int(cy // (H / 2)) * 4 + int(cx // (W / 4)); cells.setdefault(ci, []).append(i + 1)
    out = {}
    for ci, ids in cells.items():
        if ci >= len(names) or not names[ci]: continue
        mx = max(cnt[j - 1] for j in ids); ids = [j for j in ids if cnt[j - 1] >= mx * 0.08]
        m = np.isin(lab, ids); ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        mm = m[y0:y1, x0:x1]; rgb = a[y0:y1, x0:x1].copy()
        # 가장자리 자홍 번짐 빼기: 자홍 쪽으로 기운 색은 초록을 올려 중성으로
        mag = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, 255)
        edge = mm & ~nd.binary_erosion(mm, iterations=2)
        k = np.where(edge, np.clip(mag / 160.0, 0, 1), 0)
        rgb[..., 0] = rgb[..., 0] - (mag * k * 0.6).astype(np.int32); rgb[..., 2] = rgb[..., 2] - (mag * k * 0.6).astype(np.int32)
        al = nd.gaussian_filter(mm.astype(float), 0.7); al = np.where(mm, np.maximum(al, 0.5), al * 0.6)
        im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), (al * 255).clip(0, 255)]).astype(np.uint8), 'RGBA')
        h = round(im.height * W_OUT / im.width); out[names[ci]] = im.resize((W_OUT, h), Image.LANCZOS)
    return out
data = {}
for fn, names in SHEETS.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p): continue
    for k, im in cut(p, names).items():
        bio = io.BytesIO(); im.save(bio, 'WEBP', quality=80, method=6); data[k] = bio.getvalue()
        if os.environ.get('LMDBG'): im.save('/tmp/' + k + '.png')
js = '// ===== tf_lm_data.js : 시대 지형물 그림(tools/tf_lm.py가 art_raw/landmarks_*.jpg에서 만듦, 직접 고치지 말 것) =====\nvar TF_LM = {\n'
js += ',\n'.join("  %s: 'data:image/webp;base64,%s'" % (k, base64.b64encode(v).decode()) for k, v in sorted(data.items()))
js += '\n};\n'
open(os.path.join(HERE, '..', 'tf_lm_data.js'), 'w').write(js)
print('tf_lm_data.js', len(data), '개', round(len(js) / 1024), 'KB', sorted(data))
