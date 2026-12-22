# 고철 거인 포털판(한 파일) 만들기: python3 colossus/portal/build.py <출력 폴더>   (저장소 맨 위에서)
# 원본 colossus/index.html에서 빌드만 한다. 결과 <출력 폴더>/index.html 은 커밋하지 않는다.
# 빼는 것: 카카오/앱 안 브라우저 넘기기, 시험용 손잡이 window.__jc. 그림과 음악은 원본에 이미 data URL로 들어 있다.
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)
out = sys.argv[1] if len(sys.argv) > 1 else 'out_colossus'
s = open(os.path.join(GAME, 'index.html'), encoding='utf-8').read()

def cut(pat, n=1, flags=0):
    global s
    s2, k = re.subn(pat, '', s, flags=flags)
    if k != n: sys.exit('빌드 중단: 원본에서 찾을 줄이 바뀜 -> ' + pat + ' (%d개)' % k)
    s = s2

cut(r'<script>\(function\(\)\{var u=navigator\.userAgent.*?</script>')
cut(r'// 시험용 손잡이\(포털판에서 뺀다\)\nwindow\.__jc=\{.*?\};\n', flags=re.S)
code = re.sub(r"data:[a-z]+/[a-z0-9]+;base64,[A-Za-z0-9+/=]+", '', s)
left = sorted(set(re.findall(r'''["'(](?:https?:)?//[^"')\s]+|sw\.js|manifest\.webmanifest|window\.__jc=|ontouchstart|maxTouchPoints|requestFullscreen|kakaotalk''', code)))
if left: sys.exit('빌드 중단: 남은 외부 주소/금지 코드 %s' % left)
os.makedirs(out, exist_ok=True)
f = os.path.join(out, 'index.html')
open(f, 'w', encoding='utf-8').write(s)
print('포털판:', f, '%.2f MB' % (os.path.getsize(f) / 1e6))
