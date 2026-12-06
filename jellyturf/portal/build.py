# 젤리 땅따먹기 포털판(한 파일) 만들기: python3 jellyturf/portal/build.py <출력 폴더>   (저장소 맨 위에서)
# 원본 jellyturf/index.html에서 빌드만 한다. 결과 <출력 폴더>/index.html 은 커밋하지 않는다.
# 빼는 것: 카카오/앱 안 브라우저 넘기기, manifest/아이콘 링크, 서비스 워커 등록, 시험용 손잡이 window.__jt
# 넣는 것: art/jellies.webp, snd/bgm.mp3 를 data URL로(외부 파일 0개)
import os, re, sys, base64
HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)
out = sys.argv[1] if len(sys.argv) > 1 else 'out_jellyturf'
s = open(os.path.join(GAME, 'index.html'), encoding='utf-8').read()

def cut(pat, n=1, flags=0):
    global s
    s2, k = re.subn(pat, '', s, flags=flags)
    if k != n: sys.exit('빌드 중단: 원본에서 찾을 줄이 바뀜 -> ' + pat + ' (%d개)' % k)
    s = s2

def data(path, mime):
    return 'data:%s;base64,%s' % (mime, base64.b64encode(open(os.path.join(GAME, path), 'rb').read()).decode())

def swap(a, b):
    global s
    if s.count(a) != 1: sys.exit('빌드 중단: ' + a + ' (%d개)' % s.count(a))
    s = s.replace(a, b)

cut(r'<script>\(function\(\)\{var u=navigator\.userAgent.*?</script>')
cut(r'<link rel="manifest"[^>]*>\n?')
cut(r'<link rel="icon"[^>]*>\n?')
cut(r'<link rel="apple-touch-icon"[^>]*>\n?')
cut(r"if\('serviceWorker' in navigator\)navigator\.serviceWorker\.register\('sw\.js'\)\.catch\(\(\)=>\{\}\);\n")
cut(r'// 시험용 손잡이\nwindow\.__jt=\{.*?\};\n', flags=re.S)
swap("JIMG.src='art/jellies.webp'", "JIMG.src='" + data('art/jellies.webp', 'image/webp') + "'")
swap("JSHK.src='art/jellies_shock.webp'", "JSHK.src='" + data('art/jellies_shock.webp', 'image/webp') + "'")
swap("JHAP.src='art/jellies_happy.webp'", "JHAP.src='" + data('art/jellies_happy.webp', 'image/webp') + "'")
swap("fetch('snd/bgm.mp3')", "fetch('" + data('snd/bgm.mp3', 'audio/mpeg') + "')")

left = sorted(set(re.findall(r'''["'(](?:https?:)?//[^"')\s]+|["'](?:art|snd)/[^"']+|sw\.js|manifest\.webmanifest|window\.__jt=|ontouchstart|maxTouchPoints|requestFullscreen''', s)))
if left: sys.exit('빌드 중단: 남은 외부 주소/금지 코드 %s' % left)
os.makedirs(out, exist_ok=True)
f = os.path.join(out, 'index.html')
open(f, 'w', encoding='utf-8').write(s)
print(f, '%.2fMB' % (os.path.getsize(f) / 1e6), '남은 주소 []')
