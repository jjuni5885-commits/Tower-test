# v1.8 제미나이 그림 → 게임용 자료(src/tf_art18_data.js)
# 사용: python3 tools/tf_art.py   (timeflex/src에서. 원본은 ../art_raw/)
#  - ground_N.jpg: 2x2 바닥 질감 시트(흰 틈). 칸마다 잘라 이음매 없이 이어지게(가운데와 반 칸 민 그림을 섞음) 512px webp
#  - side_<장>.jpg: PC 양옆 배경(16:9). 1280폭 webp
#  - boss_<키>.png 등은 아래 BOSS 처리(자홍 배경 지우기)
import os, io, base64, json, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.dirname(HERE); RAW = os.path.join(os.path.dirname(SRC), 'art_raw')
OUT = os.path.join(SRC, 'tf_art18_data.js')
# 바닥 시트 칸 이름(왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래)
GROUND = {
  'ground_1.jpg': ['meadow', 'forest', 'canyon', 'snow'],
  'ground_2.jpg': ['ash', 'sand', 'nile', 'arena'],
  'ground_3.jpg': ['bamboo', 'tundra', 'farm', 'beach'],
  'ground_4.jpg': ['yard', 'mud', 'jungle', 'hardpan'],
  'ground_5.jpg': ['concrete', 'moon', 'dock', 'marble'],
}
def unmark(a, cx, cy, r=30, dx=70):
    # 제미나이 반짝이 표식을 옆 조각으로 부드럽게 덮음
    h, w = a.shape[:2]; x0, y0 = max(0, cx - r), max(0, cy - r); x1, y1 = min(w, cx + r), min(h, cy + r)
    sx = x0 - dx if 0 <= x0 - dx <= w - (x1 - x0) else x0 + dx
    src = a[y0:y1, sx:sx + (x1 - x0)].copy()
    m = np.zeros((y1 - y0, x1 - x0), np.float32); m[6:-6, 6:-6] = 1
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(np.float32)[..., None] / 255
    a[y0:y1, x0:x1] = (a[y0:y1, x0:x1] * (1 - m) + src * m).astype(np.uint8)
def seamless(im, N=512):
    a = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(np.float32)
    b = np.roll(np.roll(a, N // 2, 0), N // 2, 1)
    t = np.minimum(np.arange(N), N - 1 - np.arange(N)).astype(np.float32) / (N / 2)
    rng = np.random.RandomState(7)
    nz = np.asarray(Image.fromarray((rng.rand(N // 16, N // 16) * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC)).astype(np.float32) / 255
    w = np.minimum(t[None, :], t[:, None]) * 1.0 + (nz - 0.5) * 0.35
    w = np.clip((w - 0.12) / 0.38, 0, 1); w = w * w * (3 - 2 * w)
    o = a * w[..., None] + b * (1 - w[..., None])
    return Image.fromarray(np.clip(o, 0, 255).astype(np.uint8))
# 질감별 색 손보기: 색상(도, HSV 0~255 기준 환산), 채도 배율, 밝기 배율
ADJ = {'canyon': (0, 0.82, 1.03), 'tundra': (-16, 0.8, 1.04), 'farm': (0, 0.85, 1.0), 'meadow': (0, 1.08, 1.06)}
def adjust(im, nm):
    if nm not in ADJ: return im
    dh, ks, kv = ADJ[nm]; a = np.asarray(im.convert('HSV')).astype(np.int32)
    a[..., 0] = (a[..., 0] + int(dh * 255 / 360)) % 256; a[..., 1] = np.clip(a[..., 1] * ks, 0, 255); a[..., 2] = np.clip(a[..., 2] * kv, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'HSV').convert('RGB')
def b64(im, q=80, fmt='WEBP'):
    bio = io.BytesIO(); im.save(bio, fmt, quality=q, method=6); return bio.getvalue()
data, sizes = {}, {}
for fn, names in GROUND.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p): continue
    a = np.asarray(Image.open(p).convert('RGB')).copy(); H, W = a.shape[:2]
    unmark(a, int(W * 0.883), int(H * 0.883))
    im = Image.fromarray(a); hw, hh = W // 2, H // 2; g = 10
    boxes = [(g // 2, g // 2, hw - g, hh - g), (hw + g, g // 2, W - g // 2, hh - g), (g // 2, hh + g, hw - g, H - g // 2), (hw + g, hh + g, W - g // 2, H - g // 2)]
    for nm, bx in zip(names, boxes):
        if not nm: continue
        t = adjust(seamless(im.crop(bx)), nm); raw = b64(t, 86)
        data['tex_' + nm] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['tex_' + nm] = len(raw)
        t.save(os.path.join('/tmp', 'tex_' + nm + '.png'))
# 풍경 그림에서 지울 곳(1075x600 기준): 실제 나라 깃발처럼 보이는 것 등. dx<0이면 오른쪽 조각으로 덮음
SIDE_PATCH = {'side_2.jpg': [(240, 336, 36, -90)], 'side_10.jpg': [(150, 240, 18, 50)]}
for fn in sorted(os.listdir(RAW)):
    if fn.startswith('side_'):
        im = Image.open(os.path.join(RAW, fn)).convert('RGB'); a = np.asarray(im).copy(); H, W = a.shape[:2]
        unmark(a, int(W * 0.918), int(H * 0.847), int(W * 0.026), int(W * 0.06))
        for (cx, cy, r, dx) in SIDE_PATCH.get(fn, []): unmark(a, cx, cy, r, dx)
        im = Image.fromarray(a); raw = b64(im, 68)
        k = fn.rsplit('.', 1)[0]; data[k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes[k] = len(raw)
# 타이틀(세로 9:16, 768x1376): 반짝이 표식과 시계 위 숫자 "12"를 덮음. 표지용으로 지운 그림을 /tmp/title_clean.jpg에도 남김
TITLE_PATCH = [(648, 1254, 22, 50)]
if os.path.exists(os.path.join(RAW, 'title.jpg')):
    a = np.asarray(Image.open(os.path.join(RAW, 'title.jpg')).convert('RGB')).copy()
    for (cx, cy, r, dx) in TITLE_PATCH: unmark(a, cx, cy, r, dx)
    im = Image.fromarray(a); from PIL import ImageDraw
    bl = im.crop((340, 548, 406, 608)).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(7)); mk = Image.new('L', bl.size, 0); ImageDraw.Draw(mk).ellipse((4, 4, 62, 56), fill=255); mk = mk.filter(ImageFilter.GaussianBlur(4))
    im.paste(bl, (340, 548), mk); d = ImageDraw.Draw(im)   # 숫자 자리에 다른 눈금과 같은 금빛 막대
    d.rounded_rectangle((367, 562, 380, 594), 6, fill=(232, 182, 60), outline=(40, 26, 30), width=3)
    im.save('/tmp/title_clean.jpg', quality=95); raw = b64(im, 74)
    data['title'] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['title'] = len(raw)
# 표지 넓은 그림(16:9): 표식 지움 → /tmp/cover_wide_clean.jpg(표지용), PC 양옆 기본 배경 side_0(1075x600)
if os.path.exists(os.path.join(RAW, 'cover_wide.jpg')):
    a = np.asarray(Image.open(os.path.join(RAW, 'cover_wide.jpg')).convert('RGB')).copy(); H, W = a.shape[:2]
    unmark(a, int(W * 0.918), int(H * 0.847), int(W * 0.026), int(W * 0.06))
    im = Image.fromarray(a); im.save('/tmp/cover_wide_clean.jpg', quality=95); raw = b64(im.resize((1075, 600), Image.LANCZOS), 68)
    data['side_0'] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['side_0'] = len(raw)
# 우두머리 시트(자홍 #FF00FF 배경, 3열 2줄, 오른쪽을 봄): 배경 지우기, 칸마다 자르기, 높이 320px webp(투명)
BOSS_SHEETS = {
  'bosses_1.jpg': ['mammothKing', 'eg_pharaoh', 'ro_tyrant', 'tk_general', 'nr_giant', 'ca_giant'],
  'bosses_2.jpg': ['sa_kraken', 'jo_imugi', 'jo_yong', 'tr_landship', 'st_super', 'wi_fortress'],
  'bosses_3.jpg': ['ju_gunship', 'du_king', 'cy_titan', 'sp_mother'],
}
BOSS_FLIP = {'du_king'}   # 왼쪽을 보고 나온 그림
def boss_cut(p, names, solo=False, tw=0):
    import scipy.ndimage as nd
    a = np.asarray(Image.open(p).convert('RGB')).astype(np.int32); H, W = a.shape[:2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    cand = (r > 170) & (b > 170) & (g < 110) & (np.abs(r - b) < 70)
    lab, n = nd.label(cand); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    big = [i for i, c in enumerate(nd.sum(cand, lab, range(1, n + 1)), 1) if c > 40]   # 몸 사이에 갇힌 자홍 구멍도 배경
    bg = np.isin(lab, list(edge | set(big)))
    fg = nd.binary_opening(~bg, iterations=2)
    lab2, n2 = nd.label(fg); cnt = nd.sum(fg, lab2, range(1, n2 + 1)); cen = nd.center_of_mass(fg, lab2, range(1, n2 + 1))
    cells = {}
    for i in range(n2):
        if cnt[i] < W * H * 0.002: continue
        nc = 2 if len(names) == 4 else 3; cy, cx = cen[i]; ci = int(cy // (H / 2)) * nc + int(cx // (W / nc)); cells.setdefault(ci, []).append(i + 1)
    out = {}
    for ci, ids in cells.items():
        if ci >= len(names) or not names[ci]: continue
        if solo: mx = max(cnt[j - 1] for j in ids); ids = [j for j in ids if cnt[j - 1] >= mx * 0.1]   # 표식 같은 작은 조각 빼기
        m = np.isin(lab2, ids); ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        mm = m[y0:y1, x0:x1]; rgb = a[y0:y1, x0:x1].copy()
        # 가장자리 자홍 번짐 줄이기
        band = mm & ~nd.binary_erosion(mm, iterations=3)
        mn = np.minimum(rgb[..., 0], rgb[..., 2]); sp = np.clip(mn - rgb[..., 1], 0, 255) * band
        rgb[..., 0] -= (sp * 0.8).astype(np.int32); rgb[..., 2] -= (sp * 0.8).astype(np.int32)
        al = np.asarray(Image.fromarray((nd.binary_erosion(mm, iterations=1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)))
        im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8), 'RGBA')
        if names[ci] in BOSS_FLIP: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        if tw: k = tw / im.width; im = im.resize((tw, max(1, round(im.height * k))), Image.LANCZOS)
        else: k = 320 / im.height; im = im.resize((max(1, round(im.width * k)), 320), Image.LANCZOS)
        out[names[ci]] = im
    return out
for fn, names in BOSS_SHEETS.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p): continue
    for k, im in boss_cut(p, names).items():
        raw = b64(im, 86); data['boss_' + k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['boss_' + k] = len(raw)
        im.save('/tmp/boss_' + k + '.png')
# 탑 받침(자홍 배경 3x2): 돌, 사암, 대리석 / 통나무, 강철, 미래 금속. 폭 256px webp → ped_<키>
PEDS = ['stone', 'sand', 'marble', 'log', 'steel', 'scifi']
if os.path.exists(os.path.join(RAW, 'pedestals.jpg')):
    for k, im in boss_cut(os.path.join(RAW, 'pedestals.jpg'), PEDS, True, 256).items():
        raw = b64(im, 84); data['ped_' + k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['ped_' + k] = len(raw)
        im.save('/tmp/ped_' + k + '.png')
with open(OUT, 'w') as f:
    f.write('// ===== tf_art18_data.js : v1.8 제미나이 그림 자료(자동 생성: tools/tf_art.py, 원본 ../art_raw) =====\n')
    f.write('var TF_ART = ' + json.dumps(data, separators=(',', ':')) + ';\n')
tot = sum(sizes.values()); print(len(data), '개', round(tot / 1024), 'KB'); [print(' ', k, round(v / 1024), 'KB') for k, v in sizes.items()]
