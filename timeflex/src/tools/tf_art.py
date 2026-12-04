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
# 빠른 시험: TFART_ONLY=a.jpg,b.jpg 이면 그 원본만 다시 자르고 나머지는 지금 자료(tf_art18_data.js)를 그대로 둠
ONLY = set(x for x in os.environ.get('TFART_ONLY', '').split(',') if x)
QD = int(os.environ.get('TFART_QD', '6'))   # v1.22: 전투곡을 넣느라 적, 탑, 우두머리 그림 품질을 6 낮춤(84→78)
def want(fn): return not ONLY or fn in ONLY
if ONLY:
    t = open(OUT).read(); data = json.loads(t[t.index('var TF_ART = ') + 13:t.rindex(';')])
for fn, names in GROUND.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p) or not want(fn): continue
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
    if fn.startswith('side_') and want(fn):
        im = Image.open(os.path.join(RAW, fn)).convert('RGB'); a = np.asarray(im).copy(); H, W = a.shape[:2]
        unmark(a, int(W * 0.918), int(H * 0.847), int(W * 0.026), int(W * 0.06))
        for (cx, cy, r, dx) in SIDE_PATCH.get(fn, []): unmark(a, cx, cy, r, dx)
        im = Image.fromarray(a); raw = b64(im, 68)
        k = fn.rsplit('.', 1)[0]; data[k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes[k] = len(raw)
# 타이틀(세로 9:16, 768x1376): 반짝이 표식과 시계 위 숫자 "12"를 덮음. 표지용으로 지운 그림을 /tmp/title_clean.jpg에도 남김
TITLE_PATCH = [(648, 1254, 22, 50)]
if os.path.exists(os.path.join(RAW, 'title.jpg')) and want('title.jpg'):
    a = np.asarray(Image.open(os.path.join(RAW, 'title.jpg')).convert('RGB')).copy()
    for (cx, cy, r, dx) in TITLE_PATCH: unmark(a, cx, cy, r, dx)
    im = Image.fromarray(a); from PIL import ImageDraw
    bl = im.crop((340, 548, 406, 608)).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(7)); mk = Image.new('L', bl.size, 0); ImageDraw.Draw(mk).ellipse((4, 4, 62, 56), fill=255); mk = mk.filter(ImageFilter.GaussianBlur(4))
    im.paste(bl, (340, 548), mk); d = ImageDraw.Draw(im)   # 숫자 자리에 다른 눈금과 같은 금빛 막대
    d.rounded_rectangle((367, 562, 380, 594), 6, fill=(232, 182, 60), outline=(40, 26, 30), width=3)
    im.save('/tmp/title_clean.jpg', quality=95); raw = b64(im, 74)
    data['title'] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['title'] = len(raw)
# 표지 넓은 그림(16:9): 표식 지움 → /tmp/cover_wide_clean.jpg(표지용), PC 양옆 기본 배경 side_0(1075x600)
if os.path.exists(os.path.join(RAW, 'cover_wide.jpg')) and want('cover_wide.jpg'):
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
def boss_cut(p, names, solo=False, tw=0, nc=0, th=320):
    import scipy.ndimage as nd
    a = np.asarray(Image.open(p).convert('RGB')).astype(np.int32); H, W = a.shape[:2]
    if solo:   # 제미나이 반짝이 표식(오른쪽 아래)을 자홍으로 덮음
        yy, xx = np.ogrid[:H, :W]; mk = (xx - W * 0.918) ** 2 + (yy - H * 0.847) ** 2 < (W * 0.02) ** 2
        near = (a[..., 0] > 200) & (a[..., 2] > 200); a[mk & near] = [255, 0, 255]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    cand = (r > 170) & (b > 170) & (g < 110) & (np.abs(r - b) < 70)
    lab, n = nd.label(cand); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    big = [i for i, c in enumerate(nd.sum(cand, lab, range(1, n + 1)), 1) if c > 40]   # 몸 사이에 갇힌 자홍 구멍도 배경
    bg = np.isin(lab, list(edge | set(big)))
    fg = nd.binary_opening(~bg, iterations=2)
    lab2, n2 = nd.label(fg); cnt = nd.sum(fg, lab2, range(1, n2 + 1)); cen = nd.center_of_mass(fg, lab2, range(1, n2 + 1))
    cells = {}
    if solo and nc < 0:   # 줄마다 가로 빈틈으로 그림을 나눠 차례로 이름을 붙임(아랫줄 개수가 달라도 됨)
        okc = [i + 1 for i in range(n2) if cnt[i] >= W * H * 0.0004]; big = np.isin(lab2, okc)
        ci = 0
        ncol = (len(names) + 1) // 2
        for r0, r1, want in ((0, H // 2, ncol), (H // 2, H, len(names) - ncol)):
            rowc = [j for j in okc if r0 <= cen[j - 1][0] < r1]   # 무게중심이 이 줄에 있는 그림만(키 큰 아랫줄 그림이 윗줄을 잇지 않게)
            if len(rowc) >= want:   # 조각들을 묶어 그림 수에 맞춤: 가장 작은 덩어리를 가장 가까운 덩어리에 붙이기를 되풀이
                bb = nd.find_objects(lab2); cl = [[j] for j in rowc]
                box = lambda c: (min(bb[j - 1][1].start for j in c), max(bb[j - 1][1].stop for j in c), min(bb[j - 1][0].start for j in c), max(bb[j - 1][0].stop for j in c))
                sz = lambda c: sum(cnt[j - 1] for j in c)
                def gapd(p_, q_):
                    A, B = box(p_), box(q_); dx = max(0, B[0] - A[1], A[0] - B[1]); dy = max(0, B[2] - A[3], A[2] - B[3]); return (dx * dx + dy * dy) ** 0.5
                while len(cl) > want:
                    i0 = min(range(len(cl)), key=lambda i: sz(cl[i])); c0 = cl.pop(i0)
                    i1 = min(range(len(cl)), key=lambda i: gapd(c0, cl[i])); cl[i1] = cl[i1] + c0
                cl.sort(key=lambda c: sum(cen[j - 1][1] * cnt[j - 1] for j in c) / sz(c))
                for i, c in enumerate(cl): cells[ci + i] = list(c)
                runs = cl
            else:
                rm = np.isin(lab2, rowc)
                for op in (0, 4, 8):   # 긴 창, 밧줄처럼 가는 것이 옆 그림과 겹치면 가는 부분을 지우고 다시 나눔
                    colx = (nd.binary_opening(rm, iterations=op) if op else rm).any(0)
                    for gap in (18, 10, 6, 3):   # 그림끼리 가까워 한 덩어리로 잡히면 빈틈 기준을 줄여 다시 나눔
                        runs = []; x = 0
                        while x < W:
                            if colx[x]:
                                x0 = x
                                while x < W and (colx[x] or colx[x:x + gap].any()): x += 1
                                runs.append((x0, x))
                            else: x += 1
                        if len(runs) >= want: break
                    if len(runs) >= want: break
                om = nd.binary_opening(rm, iterations=op) if op else rm
                for j in rowc:   # 조각은 굵은 부분이 가장 많이 겹치는 그림에(없으면 가장 가까운 그림)
                    cm = lab2 == j; cols = (cm & om).any(0)
                    if not cols.any(): cols = cm.any(0)
                    xs = np.where(cols)[0]; ov = [((xs >= q0) & (xs < q1)).sum() for q0, q1 in runs]
                    if max(ov) > 0: ri = int(np.argmax(ov))
                    else: cx = cen[j - 1][1]; ri = min(range(len(runs)), key=lambda q: min(abs(cx - runs[q][0]), abs(cx - runs[q][1])))
                    cells.setdefault(ci + ri, []).append(j)
            ci += len(runs)
    for i in range(n2 if not (solo and nc < 0) else 0):
        if cnt[i] < W * H * 0.002: continue
        nc_ = nc or (2 if len(names) == 4 else 3); cy, cx = cen[i]; ci = int(cy // (H / 2)) * nc_ + int(cx // (W / nc_)); cells.setdefault(ci, []).append(i + 1)
    out = {}
    for ci, ids in cells.items():
        if ci >= len(names) or not names[ci]: continue
        if solo: mx = max(cnt[j - 1] for j in ids); ids = [j for j in ids if cnt[j - 1] >= mx * (solo if isinstance(solo, float) else 0.1)]   # 표식 같은 작은 조각 빼기
        m = np.isin(lab2, ids); ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        mm = m[y0:y1, x0:x1]; rgb = a[y0:y1, x0:x1].copy()
        # 가장자리 자홍 번짐 줄이기
        band = mm & ~nd.binary_erosion(mm, iterations=3)
        mn = np.minimum(rgb[..., 0], rgb[..., 2]); sp = np.clip(mn - rgb[..., 1], 0, 255) * band
        rgb[..., 0] -= (sp * 0.8).astype(np.int32); rgb[..., 2] -= (sp * 0.8).astype(np.int32)
        al = np.asarray(Image.fromarray((nd.binary_erosion(mm, iterations=1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)))
        if solo:   # 남은 자홍, 분홍 번짐(물보라, 배 밑 구멍)을 투명하게
            rr, gg, bb2 = rgb[..., 0], rgb[..., 1], rgb[..., 2]; pk = (rr > 120) & (bb2 > 110) & (gg < np.minimum(rr, bb2) - 45)
            al = np.where(nd.binary_dilation(pk, iterations=1), 0, al).astype(np.uint8)
        im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8), 'RGBA')
        if names[ci] in BOSS_FLIP: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        if tw: k = tw / im.width; im = im.resize((tw, max(1, round(im.height * k))), Image.LANCZOS)
        else: k = th / im.height; im = im.resize((max(1, round(im.width * k)), th), Image.LANCZOS)
        out[names[ci]] = im
    return out
for fn, names in BOSS_SHEETS.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p) or not want(fn): continue
    for k, im in boss_cut(p, names).items():
        raw = b64(im, 86 - QD); data['boss_' + k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['boss_' + k] = len(raw)
        im.save('/tmp/boss_' + k + '.png')
# 일반 적(자홍 배경 4x2, 오른쪽을 봄, 걷는 모습): 높이 220px webp → en_<키>. 장마다 한 장(enemies_<장>.jpg)
EN_SHEETS = {
  'enemies_1.jpg': ['caveman', 'cshaman', 'hunter', 'mammoth', 'sabertooth', 'rhino', 'ptero', 'raft'],
  'enemies_2.jpg': ['eg_spear', 'eg_scorp', 'eg_vulture', 'eg_sphinx', 'eg_ghost', 'eg_priest', 'eg_mummy', 'eg_boat'],
  'enemies_3.jpg': ['ro_legion', 'ro_horse', 'ro_eagle', 'ro_glad', 'ro_spy', 'ro_medic', 'ro_eleph', 'ro_galley'],
  'enemies_4.jpg': ['tk_spear', 'tk_cav', 'tk_kite', 'tk_shield', 'tk_ninja', 'tk_drum', 'tk_tower', 'tk_junk'],
  'enemies_5.jpg': ['nr_raider', 'nr_wolf', 'nr_raven', 'nr_shield', 'nr_pelt', 'nr_horn', 'nr_troll', 'nr_ship', 'nr_wisp'],
  'enemies_6.jpg': ['ca_foot', 'ca_rider', 'ca_gargoyle', 'ca_knight', 'ca_thief', 'ca_monk', 'ca_ram', 'ca_boat', 'ca_tower'],
  'enemies_7.jpg': ['sa_pirate', 'sa_parrot', 'sa_runner', 'sa_cart', 'sa_brute', 'sa_ghost', 'sa_cook', 'sa_ship', 'sa_ghostship', 'sa_shark'],
  'enemies_8.jpg': ['jo_raider', 'jo_fox', 'jo_crow', 'jo_bulga', 'jo_egg', 'jo_tal', 'jo_tiger', 'jo_ship'],
  'enemies_9.jpg': ['tr_rifle', 'tr_horse', 'tr_plane', 'tr_mk1', 'tr_gas', 'tr_medic', 'tr_tractor', 'tr_boat', 'tr_zep'],
  'enemies_10.jpg': ['st_rifle', 'st_jeep', 'st_fighter', 'st_tank', 'st_sniper', 'st_supply', 'st_ht', 'st_landing', 'st_bomber', 'st_sub'],
  'enemies_11.jpg': ['wi_rifle', 'wi_bike', 'wi_heli', 'wi_apc', 'wi_ghost', 'wi_truck', 'wi_tank', 'wi_boat'],
  'enemies_12.jpg': ['ju_rifle', 'ju_bike', 'ju_heli', 'ju_croc', 'ju_tunnel', 'ju_truck', 'ju_apc', 'ju_boat'],
  'enemies_13.jpg': ['du_rifle', 'du_jeep', 'du_drone', 'du_tank', 'du_missile', 'du_truck', 'du_mech', 'du_boat'],
  'enemies_14.jpg': ['cy_drone', 'cy_bike', 'cy_swarm', 'cy_mech', 'cy_cloak', 'cy_fixer', 'cy_boat', 'cy_tank'],
  'enemies_15.jpg': ['sp_grunt', 'sp_hopper', 'sp_saucer', 'sp_walker', 'sp_cloak', 'sp_blob', 'sp_crusher', 'sp_cruiser', 'sp_ray'],
}
EN_FLIP = {'enemies_11.jpg'}   # 제미나이가 왼쪽을 보게 그린 시트는 좌우를 뒤집는다
for fn, names in EN_SHEETS.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p) or not want(fn): continue
    for k, im in boss_cut(p, names, True, 0, -1, 220).items():
        if fn in EN_FLIP: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        raw = b64(im, 84 - QD); data['en_' + k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['en_' + k] = len(raw)
        im.save('/tmp/en_' + k + '.png')
# 탑 본체(자홍 배경 3x2, 사람 없음): 1~3단계, 갈래 A, 갈래 B 순. 폭 300px → tw_<탑><0|1|2>. 사람(사수)은 TW_CREW 시트
TW_SHEETS = {
  'towers_1a.jpg': ['sling0', 'sling1', 'sling2', 'spear0', 'spear1', 'spear2'],
  'towers_1b.jpg': ['bonfire0', 'bonfire1', 'bonfire2', 'totem0', 'totem1', 'totem2'],
  'towers_2.jpg': ['chariot0', 'chariot1', 'chariot2', 'obelisk0', 'obelisk1', 'obelisk2'],
  'towers_3a.jpg': ['scorpio0', 'scorpio1', 'scorpio2', 'onager0', 'onager1', 'onager2'],
  'towers_3b.jpg': ['barracks0', 'barracks1', 'barracks2', 'repeater0', 'repeater1', 'repeater2'],
  'towers_4.jpg': ['firecart0', 'firecart1', 'firecart2', 'runestone0', 'runestone1', 'runestone2'],
  'towers_5.jpg': ['winterhorn0', 'winterhorn1', 'winterhorn2', 'crossbow0', 'crossbow1', 'crossbow2'],
  'towers_6.jpg': ['trebuchet0', 'trebuchet1', 'trebuchet2', 'fort0', 'fort1', 'fort2'],
  'towers_7.jpg': ['galleon0', 'galleon1', 'galleon2', 'mortar0', 'mortar1', 'mortar2'],
  'towers_8a.jpg': ['singi0', 'singi1', 'singi2', 'jang0', 'jang1', 'jang2'],
  'towers_8b.jpg': ['turtle0', 'turtle1', 'turtle2', 'shrine0', 'shrine1', 'shrine2'],
  'towers_9.jpg': ['brazier0', 'brazier1', 'brazier2', 'hourglass0', 'hourglass1', 'hourglass2'],   # v1.15 새 탑: 2장 불씨 화로, 6장 모래시계
  'towers_10.jpg': ['railgun0', 'railgun1', 'railgun2', '_r0', '_r1', '_r2'],   # v1.19 새 탑: 14장 자석 레일포(아랫줄은 비움)
}
TW_FLIP = {'turtle0', 'turtle1', 'turtle2'}
TW_SMALL = {'towers_9.jpg': (200, 70), 'towers_10.jpg': (200, 70)}   # v1.15: 지인판이 20MB 턱밑이라 새 탑은 폭 200px, 품질 70   # 왼쪽을 보게 그려진 배는 뒤집음
for fn, names in TW_SHEETS.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p) or not want(fn): continue
    tw_w, tw_q = TW_SMALL.get(fn, (300, 84 - QD))
    for k, im in boss_cut(p, names, True, tw_w).items():
        if k.startswith('_'): continue
        if k in TW_FLIP: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        raw = b64(im, tw_q); data['tw_' + k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['tw_' + k] = len(raw)
        im.save('/tmp/tw_' + k + '.png')
# 한 장에 하나만 다시 받은 탑 그림(tower_<키>.jpg): 시트 것을 덮어씀. 정령 토템은 글자 같은 룬 대신 소용돌이 무늬로 다시 받음
for fn in sorted(os.listdir(RAW)):
    if not (fn.startswith('tower_') and fn.endswith('.jpg')) or not want(fn): continue
    k = fn[6:-4]
    for _, im in boss_cut(os.path.join(RAW, fn), [k, k], True, 300, 1).items():
        raw = b64(im, 84 - QD); data['tw_' + k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['tw_' + k] = len(raw); im.save('/tmp/tw_' + k + '.png')
# 탑 사수(자홍 배경 3x2, 같은 사람 준비/던짐 두 자세): 높이 200px, 발 가운데가 그림 가운데에 오게 좌우를 채움 → cr_<사수><0|1>
CREW_SHEETS = {
  'crew_1.jpg': ['sling0', 'sling1', 'spear0', 'spear1', 'drum0', 'drum1'],
  'crew_2.jpg': ['egarcher0', 'egarcher1', 'legion0', 'legion1', 'cone0', 'cone1'],
  'crew_3.jpg': ['torch0', 'torch1', 'kettle0', 'kettle1'],   # 2 x 2
}
def feet_center(im):
    a = np.asarray(im)[..., 3] > 80; H = a.shape[0]; ys = np.where(a.any(1))[0]; band = a[max(0, ys.max() - int(H * 0.1)):ys.max() + 1]
    xs = np.where(band.any(0))[0]; return (xs.min() + xs.max()) / 2
for fn, names in CREW_SHEETS.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p) or not want(fn): continue
    for k, im in boss_cut(p, names, 0.25, 0, 2 if len(names) == 4 else 3, 200).items():
        fx = feet_center(im); half = int(max(fx, im.width - fx)) + 2; c = Image.new('RGBA', (half * 2, im.height), (0, 0, 0, 0)); c.paste(im, (int(half - fx), 0)); im = c
        raw = b64(im, 86); data['cr_' + k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['cr_' + k] = len(raw)
        im.save('/tmp/cr_' + k + '.png')
# 탑 받침(자홍 배경 3x2): 돌, 사암, 대리석 / 통나무, 강철, 미래 금속. 폭 256px webp → ped_<키>
PEDS = ['stone', 'sand', 'marble', 'log', 'steel', 'scifi']
if os.path.exists(os.path.join(RAW, 'pedestals.jpg')) and want('pedestals.jpg'):
    for k, im in boss_cut(os.path.join(RAW, 'pedestals.jpg'), PEDS, True, 256).items():
        raw = b64(im, 84); data['ped_' + k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['ped_' + k] = len(raw)
        im.save('/tmp/ped_' + k + '.png')
# 현대 포탑 받침(자홍 배경 3x2, 윗면 빈 원판): 1, 2, 3단계, 갈래 A(4~5), 갈래 B(4~5), 6단계 → t2b_<0~5>
if os.path.exists(os.path.join(RAW, 't2bases.jpg')) and want('t2bases.jpg'):
    for k, im in boss_cut(os.path.join(RAW, 't2bases.jpg'), ['0', '1', '2', '3', '4', '5'], True, 300).items():
        raw = b64(im, 84); data['t2b_' + k] = 'data:image/webp;base64,' + base64.b64encode(raw).decode(); sizes['t2b_' + k] = len(raw)
        im.save('/tmp/t2b_' + k + '.png')
with open(OUT, 'w') as f:
    f.write('// ===== tf_art18_data.js : v1.8 제미나이 그림 자료(자동 생성: tools/tf_art.py, 원본 ../art_raw) =====\n')
    f.write('var TF_ART = ' + json.dumps(data, separators=(',', ':')) + ';\n')
tot = sum(sizes.values()); print(len(data), '개', round(tot / 1024), 'KB'); [print(' ', k, round(v / 1024), 'KB') for k, v in sizes.items()]
