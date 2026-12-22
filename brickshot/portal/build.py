# 네뷸라 브릭샷 포털판(한 파일) 만들기: python3 brickshot/portal/build.py <출력 폴더>   (저장소 맨 위에서)
# 원본 brickshot/index.html에서 빌드만 한다. 결과 <출력 폴더>/index.html 은 커밋하지 않는다.
# 빼는 것: 카카오/앱 안 브라우저 넘기기, manifest/아이콘 링크, 서비스 워커 등록, 시험용 손잡이 window.__bs, 설정의 홈 화면 추가 안내
# 그림, 소리 파일이 없는 게임이라 넣을 것은 없다(외부 파일 0개)
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)
out = sys.argv[1] if len(sys.argv) > 1 else 'out_brickshot'
s = open(os.path.join(GAME, 'index.html'), encoding='utf-8').read()

def cut(pat, n=1, flags=0):
    global s
    s2, k = re.subn(pat, '', s, flags=flags)
    if k != n: sys.exit('빌드 중단: 원본에서 찾을 줄이 바뀜 -> ' + pat + ' (%d개)' % k)
    s = s2

cut(r'<script>\(function\(\)\{var u=navigator\.userAgent.*?</script>')
cut(r'<link rel="manifest"[^>]*>\n?')
cut(r'<link rel="icon"[^>]*>\n?')
cut(r'<link rel="apple-touch-icon"[^>]*>\n?')
cut(r"if\('serviceWorker' in navigator\)navigator\.serviceWorker\.register\('sw\.js'\)\.catch\(\(\)=>\{\}\);\n")
cut(r'// 시험용 손잡이\(자동 점검에 씀\)\nwindow\.__bs=\{.*?\};\n', flags=re.S)
cut(r'  <p style="font-size:13px;margin-top:12px">\$\{T\(\'홈 화면에 추가:.*?</p>\n')

left = sorted(set(re.findall(r'''["'(](?:https?:)?//[^"')\s]+|sw\.js|manifest\.webmanifest|window\.__bs=|ontouchstart|maxTouchPoints|requestFullscreen|kakaotalk''', s)))
if left: sys.exit('빌드 중단: 남은 외부 주소/금지 코드 %s' % left)
os.makedirs(out, exist_ok=True)
f = os.path.join(out, 'index.html')
open(f, 'w', encoding='utf-8').write(s)
print(f, '%.2fMB' % (os.path.getsize(f) / 1e6), '남은 주소 []')
