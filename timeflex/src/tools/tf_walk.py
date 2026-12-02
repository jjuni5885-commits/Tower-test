# v1.9 적 걷기, 날갯짓 프레임(제미나이 시트) → src/tf_walk_data.js (TF_WALK)
# 사용: python3 tools/tf_walk.py   (timeflex/src에서. 원본 ../art_raw/walk/*.jpg)
#  시트: 자홍 배경, 줄마다 한 동작의 프레임 n장(왼쪽 → 오른쪽). WALK_SHEETS[파일] = [(적키, 모습, 뒤집기), ...] 줄 순서대로
#   모습 f = 앞쪽 3/4(아래 오른쪽으로 걸어옴), b = 뒤쪽 3/4(위 오른쪽으로 걸어감), s = 옆(날짐승 날갯짓)
#   뒤집기 1 = 제미나이가 왼쪽을 보게 그린 줄
#  한 적의 모든 줄은 같은 배율(가장 큰 프레임 높이 → H)로 줄이고, 프레임은 발밑(맨 아래)과 몸통 가운데로 맞춰 흔들리지 않게 한다
#  결과: TF_WALK[적키] = { f: { src: webp 띠(프레임 가로로 이어 붙임), n, w, h, ax }, b: ..., s: ... }  ax = 발 가운데 x(프레임 안)
import os, io, base64, json, sys
import numpy as np
from PIL import Image, ImageFilter
import scipy.ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.dirname(HERE); RAW = os.path.join(os.path.dirname(SRC), 'art_raw', 'walk')
OUT = os.path.join(SRC, 'tf_walk_data.js')
DBG = os.environ.get('TFWALK_DBG', '/tmp/wk')
WALK_SHEETS = json.load(open(os.path.join(RAW, 'sheets.json')))
SHRINK = 0.9
H_OUT = {'walk': 150, 'heavy': 190, 'fly': 150, 'crawl': 150}

def key_out(p):
    a = np.asarray(Image.open(p).convert('RGB')).astype(np.int32); H, W = a.shape[:2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    cand = (r > 160) & (b > 160) & (g < 120) & (np.abs(r - b) < 80)
    lab, n = nd.label(cand); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = cand.copy()   # 몸 사이에 갇힌 작은 자홍 구멍도 배경(자홍은 몸 색에 없음)
    # 제미나이 반짝이 표식(오른쪽 아래 모서리): 흰빛 작은 별을 배경으로
    yy, xx = np.ogrid[:H, :W]; mk = (xx > W * 0.86) & (yy > H * 0.86) & (r > 200) & (b > 200)
    bg |= mk
    fg = ~bg
    # 제미나이가 그린 칸 나눔 줄(어두운 가는 줄이 끝까지 이어짐): 어두운 점이 거의 끝까지 이어진 세로줄, 가로줄의 어두운 점만 지움
    dk = (a.sum(2) < 260) & fg
    for ax_ in (0, 1):
        idx = np.where(dk.mean(ax_) > 0.6)[0]
        if not len(idx): continue
        grp = []; 
        for i in idx:
            if grp and i - grp[-1][-1] <= 2: grp[-1].append(i)
            else: grp.append([i])
        for g_ in grp:
            i0, i1 = max(0, g_[0] - 1), min((W if ax_ == 0 else H) - 1, g_[-1] + 1); lo, hi = max(0, i0 - 3), min((W if ax_ == 0 else H) - 1, i1 + 3)
            if ax_ == 0:   # 세로줄: 좌우가 몸이면 좌우 평균으로 메움, 아니면 배경
                both = fg[:, lo] & fg[:, hi]
                for i in range(i0, i1 + 1):
                    t = (i - lo) / max(1, hi - lo); line = dk[:, i]
                    a[line & both, i] = (a[line & both, lo] * (1 - t) + a[line & both, hi] * t).astype(np.int32); fg[line & ~both, i] = False
            else:
                both = fg[lo] & fg[hi]
                for i in range(i0, i1 + 1):
                    t = (i - lo) / max(1, hi - lo); line = dk[i]
                    a[i, line & both] = (a[lo, line & both] * (1 - t) + a[hi, line & both] * t).astype(np.int32); fg[i, line & ~both] = False
    fg = nd.binary_opening(fg, iterations=1)
    return a, fg

def bands(m, want, axis):
    # m의 axis 방향 투영에서 빈 틈으로 덩어리 want개를 찾음(틈이 작으면 기준을 낮춤)
    pr = m.sum(axis)
    for th in (0, 2, 5, 10, 20):
        on = pr > th; runs = []; i = 0; L = len(on)
        while i < L:
            if on[i]:
                j = i
                while j < L and on[j]: j += 1
                runs.append([i, j]); i = j
            else: i += 1
        # 작은 조각은 가까운 덩어리에 붙임
        while len(runs) > want:
            k = min(range(len(runs)), key=lambda q: pr[runs[q][0]:runs[q][1]].sum())
            if k == 0: runs[1][0] = runs[0][0]
            elif k == len(runs) - 1: runs[-2][1] = runs[-1][1]
            else:
                if runs[k][0] - runs[k - 1][1] < runs[k + 1][0] - runs[k][1]: runs[k - 1][1] = runs[k][1]
                else: runs[k + 1][0] = runs[k][0]
            runs.pop(k)
        if len(runs) == want: return runs
    # 틈을 못 찾으면(옷자락, 날개가 이웃 칸에 닿음) 제미나이 격자대로 똑같이 나눔
    L = len(pr); return [[round(L * i / want), round(L * (i + 1) / want)] for i in range(want)]

def anchor_x(mm):
    # 몸통 가운데: 가는 것(창, 곤봉 자루, 꼬리)을 지운 뒤 위 15~70% 띠의 무게중심
    h = mm.shape[0]; o = nd.binary_opening(mm, iterations=max(2, h // 40))
    if o.sum() < mm.sum() * 0.2: o = mm
    band = o[int(h * 0.15):int(h * 0.7)]
    xs = np.where(band)[1]
    return float(np.median(xs)) if len(xs) else mm.shape[1] / 2

def cut(fn, rows, nfr):
    a, fg = key_out(os.path.join(RAW, fn)); H, W = fg.shape
    rb = bands(fg, len(rows), 1)
    if rb is None: raise SystemExit('줄 나누기 실패 ' + fn)
    res = {}
    MX, MY = W - 124, H - 117   # 제미나이 반짝이 표식 자리(오른쪽 아래에서 일정한 거리)
    for row, (y0, y1) in zip(rows, rb):
        key, view, flip, mo = row[:4]; use = row[4] if len(row) > 4 else None; rn = row[5] if len(row) > 5 else nfr   # 6째 칸 = 이 줄 프레임 수
        m = fg[y0:y1]; cb = bands(m, rn, 0)
        if cb is None: raise SystemExit('프레임 나누기 실패 %s %s' % (fn, key))
        frs = []
        for x0, x1 in cb:
            mm = m[:, x0:x1]
            lab, n = nd.label(mm); cnt = nd.sum(mm, lab, range(1, n + 1))
            if n: mm = np.isin(lab, [i + 1 for i in range(n) if cnt[i] >= cnt.max() * 0.04])
            ys, xs = np.where(mm); by0, by1, bx0, bx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            mm = mm[by0:by1, bx0:bx1]; rgb = a[y0 + by0:y0 + by1, x0 + bx0:x0 + bx1].copy()
            band = mm & ~nd.binary_erosion(mm, iterations=3)
            mn = np.minimum(rgb[..., 0], rgb[..., 2]); sp = np.clip(mn - rgb[..., 1], 0, 255) * band
            rgb[..., 0] -= (sp * 0.8).astype(np.int32); rgb[..., 2] -= (sp * 0.8).astype(np.int32)
            al = np.asarray(Image.fromarray((nd.binary_erosion(mm, iterations=1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)))
            im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8), 'RGBA')
            if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT); mm = mm[:, ::-1]
            axx = anchor_x(mm); mk = None
            if x0 + bx0 - 10 < MX < x0 + bx1 + 10 and y0 + by0 - 10 < MY < y0 + by1 + 10:
                lx = MX - (x0 + bx0); lx = (bx1 - bx0 - lx) if flip else lx
                mk = (lx - axx, MY - (y0 + by1))   # 몸통 가운데, 발밑 기준
            frs.append((im, axx, mk))
        if use: frs = [frs[i] for i in use]
        if view == 'x': continue   # 못 쓰는 줄(제미나이가 다른 방향으로 그림)
        res.setdefault(key, {})[view] = (frs, mo)
    return res

def pack(key, views):
    mo = list(views.values())[0][1]
    hmax = max(f[0].height for frs, _ in views.values() for f in frs)
    k = H_OUT.get(mo, 150) / hmax; out = {}
    for v, (frs, _) in views.items():
        # 같은 배율, 발밑 맞춤, 몸통 가운데 맞춤
        L = max(f[1] for f in frs); R = max(f[0].width - f[1] for f in frs); hh = max(f[0].height for f in frs)
        fw = int(np.ceil((L + R) * k)) + 4; fh = int(np.ceil(hh * k)) + 2; ax = L * k + 2
        strip = Image.new('RGBA', (fw * len(frs), fh), (0, 0, 0, 0))
        for i, (im, a, _) in enumerate(frs):
            t = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
            strip.alpha_composite(t, (int(round(i * fw + ax - a * k)), fh - 1 - t.height))
        # 표식이 덮인 프레임은 그 둘레를 옆 프레임의 같은 자리로 바꿈(프레임은 몸통과 발밑으로 맞춰져 있음)
        for i, f in enumerate(frs):
            if not f[2] or len(frs) < 2: continue
            j = i - 1 if i > 0 else i + 1; cx_, cy_ = ax + f[2][0] * k, fh - 1 + f[2][1] * k; r = 26 * k
            box = (int(max(0, cx_ - r)), int(max(0, cy_ - r)), int(min(fw, cx_ + r)), int(min(fh, cy_ + r)))
            if box[2] <= box[0] or box[3] <= box[1]: continue
            src = strip.crop((j * fw + box[0], box[1], j * fw + box[2], box[3]))
            msk = Image.new('L', src.size, 0); from PIL import ImageDraw; ImageDraw.Draw(msk).ellipse((0, 0, src.size[0] - 1, src.size[1] - 1), fill=255); msk = msk.filter(ImageFilter.GaussianBlur(2))
            dst = strip.crop((i * fw + box[0], box[1], i * fw + box[2], box[3])); dst = Image.composite(src, dst, msk)
            strip.paste(dst, (i * fw + box[0], box[1]))
        strip.save(os.path.join(DBG, 'w_%s_%s.png' % (key, v)))
        # v1.9.3 크기 줄임(지인 판 20MB 안): 0.9배로 줄이고 webp 62, 투명도 60. 화면 크기는 게임이 H / h 로 맞추므로 그대로
        fw2 = max(1, round(fw * SHRINK)); fh2 = max(1, round(fh * SHRINK)); ax = ax * fw2 / fw
        strip = strip.resize((fw2 * len(frs), fh2), Image.LANCZOS); fw, fh = fw2, fh2
        bio = io.BytesIO(); strip.save(bio, 'WEBP', quality=62, alpha_quality=60, method=6); raw = bio.getvalue()
        out[v] = {'src': 'data:image/webp;base64,' + base64.b64encode(raw).decode(), 'n': len(frs), 'w': fw, 'h': fh, 'ax': round(ax, 1)}
        out[v]['_kb'] = len(raw)
    return out

os.makedirs(DBG, exist_ok=True)
data = {}
# ONLY=a.jpg,b.jpg 이면 그 그림만 다시 자르고 나머지는 지금 자료를 그대로 씀
ONLY = [x for x in os.environ.get('ONLY', '').split(',') if x]
if ONLY and os.path.exists(OUT):
    t = open(OUT).read(); data = json.loads(t[t.index('var TF_WALK = ') + 14:t.rindex(';')])
    for k in data:
        for v in data[k]: data[k][v]['_kb'] = len(data[k][v]['src']) * 3 // 4
for fn, spec in WALK_SHEETS.items():
    if ONLY and fn not in ONLY: continue
    if not os.path.exists(os.path.join(RAW, fn)): print('없음', fn); continue
    rows = [tuple(r) for r in spec['rows']]
    for key, views in cut(fn, rows, spec.get('n', 4)).items():
        data[key] = dict(data.get(key, {}), **pack(key, views))   # 다른 시트의 모습(정면, 뒷모습 등)과 합침
for k, d in data.items():   # v1.9.3 곧은 뒷모습(u)이 있으면 3/4 뒷모습(b)은 안 씀(크기 줄임)
    if 'u' in d and 'b' in d: d.pop('b')
tot = 0
for k, d in data.items():
    for v, o in d.items(): tot += o.pop('_kb')
with open(OUT, 'w') as f:
    f.write('// ===== tf_walk_data.js : v1.9 적 걷기, 날갯짓 프레임(자동 생성: tools/tf_walk.py, 원본 ../art_raw/walk) =====\n')
    f.write('var TF_WALK = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print(len(data), '종', round(tot / 1024), 'KB')
