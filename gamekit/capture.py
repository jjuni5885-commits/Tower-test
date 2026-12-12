#!/usr/bin/env python3
"""게임 화면을 '정확한 시간 간격'으로 찍어 움직임, 속도, 소리를 눈으로 확인한다.

브라우저 시계를 가짜 시계로 바꿔(Playwright clock) 헤드리스가 느려도 프레임 간격이 정확하다.
결과: 프레임 PNG, 한 장 모음(contact.png), mp4(ffmpeg), 콘솔 오류(console.txt).

예)
  python3 gamekit/capture.py brickshot/index.html --out /tmp/cap --frames 24 --every 50
  python3 gamekit/capture.py index.html --hz 144 --out /tmp/cap144   # 144Hz 화면 흉내(속도 비교)
  python3 gamekit/capture.py knockalley/index.html --steps "click 640 360; wait 500; key ArrowRight 800; key KeyJ"
  python3 gamekit/capture.py timeflex/index.html --audio 6000 --out /tmp/snd   # 소리 녹음 -> audio.wav
  --lang en  : 영어 브라우저로 열기(영어 화면에 한글이 남았는지 확인, --hangul 로 글자 검사)
  --map "three.min.js=../mongle-farm/app/vendor/three.min.js" : CDN 파일을 로컬 파일로(클라우드는 CDN이 막힘)
  --eval "JS": 시작 전에 실행할 JS(시험용 손잡이 예: window.__bs.newGame())

steps 문법(세미콜론으로 구분, 가짜 시계 기준 ms):
  wait MS | click X Y | tap X Y | key CODE [HOLDMS] | down CODE | up CODE | drag X1 Y1 X2 Y2 [MS] | eval JS | shot NAME
"""
import argparse, os, subprocess, sys, base64, json, http.server, threading, functools, socket
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HZ_SHIM = """(() => { const HZ = %s; const q = []; let t0 = null;
  window.requestAnimationFrame = cb => { q.push(cb); if (q.length === 1) setTimeout(() => {
    const cbs = q.splice(0); const now = performance.now(); cbs.forEach(f => { try { f(now) } catch (e) { console.error(e) } }); }, 1000 / HZ); return q.length; };
  window.cancelAnimationFrame = () => {}; })();"""

AUDIO_TAP = """(() => { const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const taps = new WeakMap(); window.__gkRec = [];
  const tapFor = ctx => { if (taps.has(ctx)) return taps.get(ctx);
    const d = ctx.createMediaStreamDestination(); const r = new MediaRecorder(d.stream); const chunks = [];
    r.ondataavailable = e => chunks.push(e.data); r.start(); window.__gkRec.push({ r, chunks }); taps.set(ctx, d); return d; };
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, ...a) { const out = orig.call(this, dst, ...a);
    if (dst && dst === this.context.destination) { try { orig.call(this, tapFor(this.context), ...a) } catch (e) {} } return out; };
  window.__gkStop = () => Promise.all(window.__gkRec.map(({ r, chunks }) => new Promise(res => { r.onstop = async () => {
    const b = new Blob(chunks); const buf = new Uint8Array(await b.arrayBuffer()); let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); res(btoa(s)); }; r.stop(); })));
})();"""


def serve(root):
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=root)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return port


def contact(paths, labels, out, cols=6, w=320):
    ims = [Image.open(p).convert('RGB') for p in paths]
    h = int(ims[0].height * w / ims[0].width)
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * w, rows * (h + 16)), (20, 20, 20))
    d = ImageDraw.Draw(sheet)
    for i, (im, lb) in enumerate(zip(ims, labels)):
        x, y = (i % cols) * w, (i // cols) * (h + 16)
        sheet.paste(im.resize((w, h)), (x, y + 16)); d.text((x + 4, y + 2), lb, fill=(255, 220, 80))
    sheet.save(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('page', help='html 파일 경로(저장소 기준) 또는 http URL')
    ap.add_argument('--out', default='/tmp/gamekit_cap')
    ap.add_argument('--size', default='1280x720', help='창 크기 WxH (휴대폰 세로 예: 390x844)')
    ap.add_argument('--mobile', action='store_true', help='터치 기기로 열기')
    ap.add_argument('--frames', type=int, default=18, help='찍을 장 수')
    ap.add_argument('--every', type=int, default=100, help='장 사이 간격 ms(가짜 시계)')
    ap.add_argument('--warmup', type=int, default=1500, help='첫 장 전 기다림 ms')
    ap.add_argument('--hz', type=float, default=0, help='화면 주사율 흉내(예 144). 0이면 브라우저 기본')
    ap.add_argument('--steps', default='', help='입력 순서(위 문법)')
    ap.add_argument('--eval', dest='ev', default='', help='시작 직후 실행할 JS')
    ap.add_argument('--lang', default='', help='브라우저 언어 예: en, ko')
    ap.add_argument('--hangul', action='store_true', help='화면 글자(DOM)에 한글이 남았는지 검사')
    ap.add_argument('--audio', type=int, default=0, help='소리 녹음 ms(실제 시간으로 돈다, 가짜 시계 안 씀)')
    ap.add_argument('--map', action='append', default=[], help='외부 주소를 로컬 파일로: 주소일부=파일 (예: three.min.js=../mongle-farm/app/vendor/three.min.js)')
    ap.add_argument('--realtime', action='store_true', help='가짜 시계 끄기(무거운 3D는 소프트웨어 렌더라 가짜 시계가 너무 느림, 간격은 대략)')
    ap.add_argument('--root', default='.', help='html 파일을 띄울 웹 루트(기본: 현재 폴더)')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    W, H = map(int, a.size.split('x'))
    url = a.page if a.page.startswith('http') else f'http://127.0.0.1:{serve(os.path.abspath(a.root))}/{a.page}'
    log = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=a.mobile, is_mobile=a.mobile,
                            locale=a.lang or None, extra_http_headers={'Accept-Language': a.lang} if a.lang else None)
        if a.lang:
            ctx.add_init_script(f"Object.defineProperty(navigator,'language',{{get:()=>'{a.lang}'}});Object.defineProperty(navigator,'languages',{{get:()=>['{a.lang}']}});")
        if a.audio:
            ctx.add_init_script(AUDIO_TAP)
        for m in a.map:
            pat, fp = m.split('=', 1)
            ctx.route(f'**/*{pat}*', lambda r, *_, fp=fp: r.fulfill(path=fp))
        pg = ctx.new_page()
        pg.on('console', lambda m: log.append(f'[{m.type}] {m.text}') if m.type in ('error', 'warning') and 'GL Driver Message' not in m.text else None)
        pg.on('pageerror', lambda e: log.append(f'[pageerror] {e}'))
        fake = not (a.audio or a.realtime)
        if fake:
            pg.clock.install()
        if a.hz:  # 시계 다음에 넣어야 덮어써지지 않는다
            pg.add_init_script(HZ_SHIM % a.hz)
        pg.goto(url, wait_until='load')
        if fake:  # install만 하면 가짜 시계도 실제 시간대로 흘러 찍는 동안 게임이 더 간다. 멈춰 두고 run_for로만 넘긴다
            pg.clock.pause_at(pg.evaluate('Date.now()') + 10)
        adv = (lambda ms: pg.clock.run_for(int(ms))) if fake else (lambda ms: pg.wait_for_timeout(int(ms)))
        adv(a.warmup)
        if a.ev:
            pg.evaluate(a.ev)
        shots = []
        for st in [s.strip() for s in a.steps.split(';') if s.strip()]:
            c, *r = st.split(' ', 1)
            r = r[0] if r else ''
            v = r.split()
            if c == 'wait': adv(float(v[0]))
            elif c == 'click': pg.mouse.click(float(v[0]), float(v[1])); adv(50)
            elif c == 'tap': pg.touchscreen.tap(float(v[0]), float(v[1])); adv(50)
            elif c == 'key':
                pg.keyboard.down(v[0]); adv(float(v[1]) if len(v) > 1 else 80); pg.keyboard.up(v[0])
            elif c == 'down': pg.keyboard.down(v[0])
            elif c == 'up': pg.keyboard.up(v[0])
            elif c == 'drag':
                pg.mouse.move(float(v[0]), float(v[1])); pg.mouse.down(); ms = float(v[4]) if len(v) > 4 else 300
                for i in range(1, 11):
                    pg.mouse.move(float(v[0]) + (float(v[2]) - float(v[0])) * i / 10, float(v[1]) + (float(v[3]) - float(v[1])) * i / 10); adv(ms / 10)
                pg.mouse.up()
            elif c == 'eval': pg.evaluate(r)
            elif c == 'shot':
                f = os.path.join(a.out, f'step_{r}.png'); pg.screenshot(path=f); shots.append(f)
            else: sys.exit(f'모르는 step: {st}')
        paths, labels = [], []
        if not a.audio:
            import time; t0 = time.time()
            for i in range(a.frames):
                f = os.path.join(a.out, f'f{i:03d}.png'); pg.screenshot(path=f); paths.append(f); labels.append(f'+{i * a.every}ms' if fake else f'+{int((time.time() - t0) * 1000)}ms real')
                adv(a.every)
        else:
            pg.wait_for_timeout(a.audio)
            pg.screenshot(path=os.path.join(a.out, 'end.png'))
            data = pg.evaluate('window.__gkStop ? window.__gkStop() : []')
            if not data:
                log.append('[gamekit] 녹음된 소리 없음(AudioContext가 destination에 연결되지 않음)')
            for i, d64 in enumerate(data):
                raw = os.path.join(a.out, f'audio{i}.webm'); open(raw, 'wb').write(base64.b64decode(d64))
                wav = os.path.join(a.out, 'audio.wav' if i == 0 else f'audio{i}.wav')
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-ac', '2', '-ar', '44100', wav], check=False)
                print('소리:', wav, '(확인: python3 gamekit/audio_check.py', wav + ')')
        if a.hangul:
            txt = pg.evaluate("document.body.innerText + ' ' + document.title")
            ko = sorted(set(ch for ch in txt if '가' <= ch <= '힣'))
            log.append('[gamekit] 화면 글자 속 한글: ' + (''.join(ko[:60]) if ko else '없음') + ' (캔버스 그림 속 글자는 contact.png로 눈 확인)')
        b.close()
    if paths:
        contact(paths, labels, os.path.join(a.out, 'contact.png'))
        fps = max(1, round(1000 / a.every))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(fps), '-i', os.path.join(a.out, 'f%03d.png'),
                        '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', os.path.join(a.out, 'clip.mp4')], check=False)
        print('모음:', os.path.join(a.out, 'contact.png'), ' 영상:', os.path.join(a.out, 'clip.mp4'))
    open(os.path.join(a.out, 'console.txt'), 'w').write('\n'.join(log))
    print('콘솔 오류/경고', len(log), '줄 ->', os.path.join(a.out, 'console.txt'))
    for l in log[:8]: print('  ', l)


if __name__ == '__main__':
    main()
