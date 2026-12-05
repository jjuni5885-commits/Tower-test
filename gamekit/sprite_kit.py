#!/usr/bin/env python3
"""Gemini 그림(동작 시트)을 게임용 스프라이트로: 배경 빼기 -> 프레임 자르기 -> 발밑 맞춰 묶기 -> 움직임 미리보기.

  cut   시트 한 장을 프레임으로.  --grid 4x2 (칸 나누기) 또는 생략(덩어리 자동 찾기)
        --key auto|magenta|green|white|rembg|none  (auto = 네 귀퉁이 색을 배경으로)
        rembg = AI 배경 지우기(배경이 복잡할 때, 처음 한 번 모델 176MB 내려받음, pip install "rembg[cpu]")
  pack  프레임 폴더를 아틀라스로: atlas.png + atlas.json(칸 크기, 발밑 기준점) + preview.gif + strip.png
        strip.png 에는 발밑 선과 겹쳐 보기(onion)가 있어 프레임마다 흔들림, 크기 튐을 바로 본다

예)  python3 gamekit/sprite_kit.py cut sheet.png --grid 4x2 --names idle1,idle2,walk1,walk2,walk3,walk4,hit,down --out /tmp/kai
     python3 gamekit/sprite_kit.py pack /tmp/kai --order walk1,walk2,walk3,walk4 --fps 10 --out /tmp/kai_walk
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage


def keyed(im, key, tol=60, choke=1):
    im = im.convert('RGBA')
    if key == 'none': return im
    if key == 'rembg':
        from rembg import remove, new_session
        return remove(im, session=new_session('isnet-anime'))
    a = np.asarray(im).astype(int); rgb = a[..., :3]
    if key == 'magenta': bg = np.array([255, 0, 255])
    elif key == 'green': bg = np.array([0, 255, 0])
    elif key == 'white': bg = np.array([255, 255, 255])
    else:
        c = np.array([rgb[0, 0], rgb[0, -1], rgb[-1, 0], rgb[-1, -1]]); bg = np.median(c, 0)
    dist = np.sqrt(((rgb - bg) ** 2).sum(-1))
    al = np.clip((dist - tol * 0.5) / (tol * 0.5), 0, 1)
    # 가장자리 색 번짐 줄이기: 반투명 부분에서 배경색 빼기
    out = rgb.astype(float)
    m = (al > 0) & (al < 1)
    out[m] = np.clip((rgb[m] - bg * (1 - al[m, None])) / np.maximum(al[m, None], 1e-3), 0, 255)
    al = al * (a[..., 3] / 255)
    if choke:  # 가장자리 1~2px 깎아 배경색 테두리(분홍 띠 등) 없애기
        al = np.minimum(al, ndimage.grey_erosion(al, size=(2 * choke + 1,) * 2))
    return Image.fromarray(np.dstack([out, al * 255]).astype(np.uint8), 'RGBA')


def biggest(im, keep_near=3):
    a = np.asarray(im).copy(); m = a[..., 3] > 100
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=keep_near))
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1)); a[lab != np.argmax(sz) + 1, 3] = 0
    return Image.fromarray(a, 'RGBA')


def trim(im):
    bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    return im.crop(bb) if bb else im


def cmd_cut(a):
    sheet = Image.open(a.sheet)
    k = keyed(sheet, a.key, a.tol, a.choke)
    os.makedirs(a.out, exist_ok=True)
    names = a.names.split(',') if a.names else None
    frames = []
    if a.grid:
        c, r = map(int, a.grid.lower().split('x')); W, H = k.size; cw, ch = W / c, H / r
        for i in range(c * r):
            x, y = i % c, i // c
            frames.append(k.crop((int(x * cw) + a.pad, int(y * ch) + a.pad, int((x + 1) * cw) - a.pad, int((y + 1) * ch) - a.pad)))
    else:  # 덩어리 자동 찾기: 줄 단위(위->아래), 줄 안에서 왼->오
        m = ndimage.binary_opening(np.asarray(k)[..., 3] > 100, iterations=3)  # 칸 선 같은 가는 줄 지우기
        lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=a.merge))
        objs = ndimage.find_objects(lab); minpx = m.size * 0.002
        boxes = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for i, s in enumerate(objs) if m[s][lab[s] == i + 1].sum() > minpx]
        hmed = np.median([b[3] - b[1] for b in boxes]) if boxes else 1
        boxes = [b for b in boxes if (b[3] - b[1]) > hmed * 0.35]  # 글자 줄 같은 납작한 조각 빼기
        boxes.sort(key=lambda b: (round(((b[1] + b[3]) / 2) / hmed), b[0]))
        frames = [k.crop(b) for b in boxes]
    saved = []
    for i, f in enumerate(frames):
        nm = names[i] if names and i < len(names) else f'f{i:02d}'
        if nm == '-': continue
        f = trim(biggest(f)) if a.biggest else trim(f)
        f.save(os.path.join(a.out, nm + '.png')); saved.append((nm, f.size))
    print(f'{len(saved)}장 ->', a.out); [print('  ', n, s) for n, s in saved]


def cmd_pack(a):
    files = sorted(f for f in os.listdir(a.dir) if f.endswith('.png') and not f.startswith(('atlas', 'strip')))
    names = a.order.split(',') if a.order else [os.path.splitext(f)[0] for f in files]
    ims = [Image.open(os.path.join(a.dir, n + '.png')).convert('RGBA') for n in names]
    if a.height:
        s = a.height / max(i.height for i in ims); ims = [i.resize((max(1, round(i.width * s)), max(1, round(i.height * s))), Image.LANCZOS) for i in ims]
    cw = max(i.width for i in ims) + 2 * a.margin; ch = max(i.height for i in ims) + 2 * a.margin
    cols = min(len(ims), a.cols); rows = (len(ims) + cols - 1) // cols
    at = Image.new('RGBA', (cols * cw, rows * ch)); meta = {'cell': [cw, ch], 'anchor': [cw // 2, ch - a.margin], 'frames': {}}
    for i, (n, im) in enumerate(zip(names, ims)):
        x, y = (i % cols) * cw, (i // cols) * ch
        px, py = x + (cw - im.width) // 2, y + ch - a.margin - im.height  # 발밑 가운데 맞춤
        at.paste(im, (px, py)); meta['frames'][n] = [x, y, cw, ch]
    os.makedirs(a.out, exist_ok=True)
    at.save(os.path.join(a.out, 'atlas.png'), optimize=True)
    json.dump(meta, open(os.path.join(a.out, 'atlas.json'), 'w'), ensure_ascii=False, indent=1)
    cells = [at.crop((x, y, x + cw, y + ch)) for x, y, _, _ in meta['frames'].values()]
    bg = (40, 44, 52, 255)
    gif = []
    for c in cells:
        g = Image.new('RGBA', (cw, ch), bg); g.alpha_composite(c); gif.append(g.convert('P', palette=Image.ADAPTIVE))
    gif[0].save(os.path.join(a.out, 'preview.gif'), save_all=True, append_images=gif[1:], duration=int(1000 / a.fps), loop=0, disposal=2)
    st = Image.new('RGBA', (cw * (len(cells) + 1), ch), bg); d = ImageDraw.Draw(st)
    for i, c in enumerate(cells): st.alpha_composite(c, (i * cw, 0)); d.text((i * cw + 3, 3), names[i], fill=(255, 220, 90))
    on = Image.new('RGBA', (cw, ch))
    for c in cells:
        t = np.asarray(c).copy(); t[..., 3] = t[..., 3] // max(2, len(cells) // 2); on.alpha_composite(Image.fromarray(t))
    st.alpha_composite(on, (len(cells) * cw, 0)); d.text((len(cells) * cw + 3, 3), 'onion', fill=(255, 220, 90))
    d.line([(0, ch - a.margin), (st.width, ch - a.margin)], fill=(255, 80, 80)); d.line([(0, a.margin), (st.width, a.margin)], fill=(80, 160, 255))
    st.save(os.path.join(a.out, 'strip.png'))
    hs = [i.height for i in ims]
    print(f'아틀라스 {at.size}, 칸 {cw}x{ch}, {len(ims)}장, 키 차이 {min(hs)}~{max(hs)}px ->', a.out, '(preview.gif, strip.png 확인)')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sp = ap.add_subparsers(dest='cmd', required=True)
    c = sp.add_parser('cut'); c.add_argument('sheet'); c.add_argument('--grid', default=''); c.add_argument('--key', default='auto')
    c.add_argument('--tol', type=float, default=90); c.add_argument('--choke', type=int, default=1, help='가장자리 깎기 px(0=끔)'); c.add_argument('--names', default=''); c.add_argument('--out', required=True)
    c.add_argument('--pad', type=int, default=4); c.add_argument('--merge', type=int, default=4, help='자동 찾기 때 가까운 조각 합치는 거리 px')
    c.add_argument('--no-biggest', dest='biggest', action='store_false', help='칸 안 가장 큰 덩어리만 남기기 끄기(글자, 반짝이 함께 남김)')
    p = sp.add_parser('pack'); p.add_argument('dir'); p.add_argument('--order', default=''); p.add_argument('--out', required=True)
    p.add_argument('--height', type=int, default=0, help='가장 큰 프레임 높이를 이 px로(같은 비율로 모두 줄임)')
    p.add_argument('--cols', type=int, default=8); p.add_argument('--margin', type=int, default=2); p.add_argument('--fps', type=float, default=10)
    a = ap.parse_args(); (cmd_cut if a.cmd == 'cut' else cmd_pack)(a)


if __name__ == '__main__':
    main()
