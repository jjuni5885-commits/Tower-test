# 글꼴 자르기: 게임 파일에 쓰인 한글만 남김. 새 글자를 넣었으면 다시 돌림
# 원본: Pretendard 1.3.9 (github.com/orioncactus/pretendard, OFL), Noto Serif KR 변수 글꼴 (github.com/google/fonts ofl/notoserifkr, OFL)
# 쓰는 법: python3 make.py <Pretendard static otf 폴더> <NotoSerifKR[wght].ttf>   (pip install fonttools brotli)
import glob, os, sys, subprocess
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
t = ''.join(open(f, encoding='utf8').read() for f in glob.glob(root + '/*.html') + glob.glob(root + '/*.js'))
ch = sorted(set(c for c in t if '가' <= c <= '힣' or '㄰' <= c <= '㆏'))
txt = ''.join(ch) + ''.join(chr(i) for i in range(32, 127)) + '·…→←↑↓✓★☆●○◆◇■□▶◀×÷±%'
open('/tmp/chars.txt', 'w').write(txt)
pre, noto = sys.argv[1], sys.argv[2]
for w, n in [(700, 'Bold'), (800, 'ExtraBold'), (900, 'Black')]:
    subprocess.run(['pyftsubset', f'{pre}/Pretendard-{n}.otf', '--text-file=/tmp/chars.txt', '--flavor=woff2', f'--output-file={here}/pretendard-{w}.woff2', '--layout-features=*'], check=True)
subprocess.run([sys.executable, '-m', 'fontTools.varLib.instancer', noto, 'wght=900', '-o', '/tmp/noto900.ttf', '-q'], check=True)
subprocess.run(['pyftsubset', '/tmp/noto900.ttf', '--text-file=/tmp/chars.txt', '--flavor=woff2', f'--output-file={here}/notoserifkr-900.woff2', '--layout-features=*'], check=True)
print(len(ch), 'glyphs')
