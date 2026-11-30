# v1.8 표지 3장: 제미나이 표지 그림(글자 없음) + 게임 제목 글자(투명 PNG). python3 cover18.py <logo.png>
# 그림: ../../art_raw/cover_wide.jpg(16:9) → 1920x1080, 800x800 / ../../art_raw/title.jpg(9:16) → 800x1200
# 제목 글자 PNG는 게임 타이틀 화면의 .logo를 투명 배경으로 찍은 것(영어판, ?lang=en)
import sys, os
from PIL import Image, ImageFilter, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', '..', 'art_raw'); OUT = os.path.join(HERE, '..', 'covers')
logo = Image.open(sys.argv[1]).convert('RGBA')

def fit(im, W, H, fy=0.5):   # 가득 채워 자르기(fy: 세로로 어디를 남길지)
    k = max(W / im.width, H / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x0 = (im.width - W) // 2; y0 = round((im.height - H) * fy); return im.crop((x0, y0, x0 + W, y0 + H))

def finish(bg, lw, ly, name):
    bg = bg.filter(ImageFilter.UnsharpMask(radius=1.6, percent=60, threshold=2)); bg = ImageEnhance.Color(bg).enhance(1.06)
    c = bg.convert('RGBA'); k = lw / logo.width; L = logo.resize((lw, round(logo.height * k)), Image.LANCZOS)
    c.alpha_composite(L, ((c.width - L.width) // 2, ly)); c.convert('RGB').save(os.path.join(OUT, name), optimize=True); print(name, c.size)

# tf_art.py가 표식과 숫자를 지운 판(/tmp/*_clean.jpg)을 먼저 씀. 먼저 src/tools/tf_art.py를 돌릴 것
pick = lambda c, r: c if os.path.exists(c) else os.path.join(RAW, r)
wide = Image.open(pick('/tmp/cover_wide_clean.jpg', 'cover_wide.jpg')).convert('RGB')
tall = Image.open(pick('/tmp/title_clean.jpg', 'title.jpg')).convert('RGB')
finish(fit(wide, 1920, 1080, 0.5), 860, 24, 'timeflex_cover_1920x1080.png')
finish(fit(wide, 800, 800, 0.5), 560, 14, 'timeflex_cover_800x800.png')
finish(fit(tall, 800, 1200, 0.35), 620, 40, 'timeflex_cover_800x1200.png')
