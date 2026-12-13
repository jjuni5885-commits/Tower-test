# 실제 화투 사진(Wikimedia Commons File:Hvatu kép.jpg)과 달별로 대조해 고친 패를 다시 만드는 순서 (12/13)
# 준비: 작업 폴더에 원본 SVG(Category:SVG Hwatu, 띄어쓰기는 _로)와 svg_render.js, fix_leaf.py, fix_aug.py, fix_feb.py를 두고 그 폴더에서 돌린다
#   python3 fix_real.py <저장소 gostop/cards 폴더>      (node playwright, opencv, scikit-image 필요)
import subprocess, sys, shutil, os
import numpy as np
from PIL import Image, ImageOps
out = sys.argv[1]
Y, V = '#fadc14', '#7a4fd2'   # 실제 패처럼: 동물은 노랑, 5월 창포꽃은 보라
def sub(f, a, b):
    s = open(f).read(); assert a in s, (f, a); open(f, 'w').write(s.replace(a, b))
os.makedirs('orig_may', exist_ok=True); shutil.copy('Hwatu_May_Tane.svg', 'orig_may/')
for f in ['April_Tane', 'July_Tane', 'August_Tane', 'October_Tane', 'December_Hikari']: sub(f'Hwatu_{f}.svg', '#f79e33', Y)
for f in ['May_Tane', 'May_Tanzaku', 'May_Kasu_1', 'May_Kasu_2']: sub(f'Hwatu_{f}.svg', '#1ca4da', V)
sub('Hwatu_November_Hikari.svg', '#1ca4da', '#000')   # 11월 광 꽃도 피와 같이 검정(팀장 패 사진)
subprocess.run(['node', 'svg_render.js'], check=True)
shutil.copy('svg_render.js', 'orig_may/'); subprocess.run(['node', 'svg_render.js'], cwd='orig_may', check=True)
a = np.array(Image.open('Hwatu_May_Tane.png').convert('RGBA')); o = np.array(Image.open('orig_may/Hwatu_May_Tane.png').convert('RGBA'))
c = int(a.shape[0] * 0.56); a[c:] = o[c:]; Image.fromarray(a).save('Hwatu_May_Tane.png')   # 물은 파랑 그대로
for s in ('fix_leaf.py', 'fix_aug.py', 'fix_feb.py'): subprocess.run([sys.executable, s], check=True)
src = {6: 'n6', 7: 'n7', 12: 'n12', 13: 'n13', 14: 'n14', 15: 'n15', 16: 'Hwatu_May_Tane', 17: 'Hwatu_May_Tanzaku', 18: 'Hwatu_May_Kasu_1', 19: 'Hwatu_May_Kasu_2',
       20: 'Hwatu_June_Tane', 24: 'n24', 25: 'n25', 26: 'n26', 27: 'n27', 29: 'n29', 30: 'n30', 31: 'n31', 36: 'Hwatu_October_Tane', 40: 'Hwatu_November_Hikari', 44: 'Hwatu_December_Hikari'}
MIRROR = {13, 14, 15, 20}   # 실제 패는 좌우가 반대(4월 띠/피, 6월 열끗)
for i, f in src.items():
    old = Image.open(f'{out}/{i}.webp').convert('RGBA'); n = Image.open(f + '.png').convert('RGBA')
    if i in MIRROR: n = ImageOps.mirror(n)
    n = n.resize(old.size, Image.LANCZOS); n.putalpha(old.getchannel('A')); n.save(f'{out}/{i}.webp', quality=92, method=6)
