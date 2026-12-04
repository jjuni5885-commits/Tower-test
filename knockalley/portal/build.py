# KNOCK ALLEY 포털판(CrazyGames) 만들기
# 사용: python3 knockalley/portal/build.py <출력 폴더>   (저장소 맨 위에서)
# 원본 knockalley/index.html과 art/는 고치지 않는다. 결과는 그림까지 들어간 한 파일 index.html(커밋하지 않음)
import sys, re, os, base64, json

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)                      # knockalley/
outd = sys.argv[1] if len(sys.argv) > 1 else os.path.join(GAME, 'out_portal')
s = open(os.path.join(GAME, 'index.html'), encoding='utf8').read()

def sub(pat, new, cnt=1, flags=0):
    global s
    s2, n = re.subn(pat, new, s, flags=flags)
    if n != cnt:
        raise SystemExit('바꿀 곳 %d개 (기대 %d): %r' % (n, cnt, pat[:90]))
    s = s2

# 1. 카카오톡, 앱 안 브라우저에서 크롬으로 넘기는 스크립트 빼기(포털 안에서는 필요 없고 다른 곳으로 보내면 안 됨)
sub(r'<head><script>\(function\(\)\{var u=navigator\.userAgent.*?\}\)\(\);</script>', '<head>', flags=re.S)
# 2. 홈 화면 설치(manifest, 아이콘), 서비스 워커 빼기
sub(r'<link rel="manifest"[^>]*>\n', '')
sub(r'<link rel="icon"[^>]*>\n', '')
sub(r"if\('serviceWorker' in navigator[^\n]*\n", '')
# 3. 시험용 내부 손잡이(window.__ka) 빼기
sub(r'window\.__ka=\{.*?\};\n(?=\}\)\(\);)', '', flags=re.S)
# 4. 터치 기능 유무로 시작 안내 바꾸지 않기(CrazyGames 기술 요건: ontouchstart로 모바일 조작을 판단하지 말 것). 실제로 화면을 눌렀거나 손가락 포인터일 때만 터치 안내
if "touchUI||('ontouchstart' in window)" in s:  # v2.4 타이틀에서는 이 줄이 없어짐
    sub(r"touchUI\|\|\('ontouchstart' in window\)", 'touchUI', cnt=s.count("touchUI||('ontouchstart' in window)"))
# 5. 언어 표시
sub(r'<html lang="ko">', '<html lang="en">')
# 6. 그림을 파일 안에 넣기(포털 업로드를 한 파일로)
art = {}
for fn in sorted(os.listdir(os.path.join(GAME, 'art'))):
    ext = fn.rsplit('.', 1)[-1].lower()
    mime = {'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'webp': 'image/webp'}.get(ext)
    if not mime:
        continue
    art['art/' + fn] = 'data:%s;base64,%s' % (mime, base64.b64encode(open(os.path.join(GAME, 'art', fn), 'rb').read()).decode())
used = set(re.findall(r"art/[A-Za-z0-9_]+\.(?:png|jpg|jpeg|webp)", s))
dyn = set(re.findall(r"'art/'\+", s))
sub(r'im\.src=src;', 'im.src=KA_ART[src]||src;')
sub(r'<canvas id="c"></canvas>\n', '<canvas id="c"></canvas>\n<script>var KA_ART=' + json.dumps(art) + ';</script>\n')

os.makedirs(outd, exist_ok=True)
out = os.path.join(outd, 'index.html')
open(out, 'w', encoding='utf8').write(s)

left = sorted(set(re.findall(r'https?://[^\s"\'<>)]+', s)))
ver = re.search(r"var VERSION='([^']+)'", s)
print('판', ver.group(1) if ver else '?', '/ 그림', len(art), '개 / 크기', round(len(s.encode('utf8')) / 1e6, 2), 'MB')
print('남은 주소', left)
for k in ('kakaotalk', 'serviceWorker', '__ka', 'manifest', 'ontouchstart'):
    if k in s:
        raise SystemExit('남음: ' + k)
missing = [u for u in used if u not in art]
if missing:
    raise SystemExit('그림 없음: %r' % missing)
print('결과', out)
