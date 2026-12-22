#!/usr/bin/env python3
"""소리를 '숫자와 그림'으로 확인한다(Claude는 들을 수 없으니).

각 파일마다: 길이, 평균 음량(LUFS), 최고점(dBFS), 찢어짐(클리핑) 수, 앞뒤 무음, 소리 시작 시각 목록,
그리고 파형+스펙트럼 그림(<이름>_view.png). 여러 파일을 주면 음량 차이를 한 표로 비교한다.

예)  python3 gamekit/audio_check.py /tmp/snd/audio.wav
     python3 gamekit/audio_check.py timeflex/art/*.mp3 --no-img
기준(웹게임 대략): 배경음 -20~-16 LUFS, 효과음 최고점 -1 dBFS 아래, 클리핑 0, 효과음 사이 음량 차이 6dB 안.
"""
import argparse, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw


def channels(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels', '-of', 'csv=p=0', path],
                       capture_output=True, text=True).stdout.strip()
    try: return max(1, int(r.split(',')[0]))
    except ValueError: return 1


def load(path, sr=22050):
    # 채널은 평균으로 합친다. ffmpeg -ac 1 은 좌우가 같은 소리를 1.41배로 키워서, 깨지지 않은 소리도 클리핑으로 세었다
    ch = channels(path)
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    if ch > 1: x = x[:len(x) // ch * ch].reshape(-1, ch).mean(axis=1).astype(np.float32)
    return x, sr


def clipped(path):
    # 클리핑은 원래 채널, 원래 표본 그대로 센다
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return int((np.abs(np.frombuffer(raw, np.float32)) >= 0.999).sum())


def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    i = re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', r)
    tp = re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', r)
    return (i[-1] if i else '?'), (tp[-1] if tp else '?')


def onsets(x, sr, hop=256, thr_db=12):
    n = len(x) // hop
    if n < 3: return []
    e = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9
    db = 20 * np.log10(e)
    floor = np.percentile(db, 20)
    on, last = [], -1e9
    for i in range(1, n):
        if db[i] > floor + thr_db and db[i] - db[i - 1] > 6 and (i - last) * hop / sr > 0.06:
            on.append(round(i * hop / sr, 2)); last = i
    return on


def view(x, sr, out, title):
    W, Hw, Hs = 1200, 160, 260
    img = Image.new('RGB', (W, Hw + Hs + 20), (16, 16, 20)); d = ImageDraw.Draw(img)
    d.text((6, 3), title, fill=(255, 220, 90))
    cols = np.array_split(x, W) if len(x) >= W else [x]
    for i, c in enumerate(cols):
        if len(c) == 0: continue
        lo, hi = float(c.min()), float(c.max())
        clip = hi >= 0.999 or lo <= -0.999
        d.line([(i, 20 + Hw / 2 - hi * Hw / 2), (i, 20 + Hw / 2 - lo * Hw / 2)], fill=(255, 60, 60) if clip else (90, 200, 255))
    n = 1024; hop = max(1, (len(x) - n) // W) if len(x) > n else 1
    frames = [x[i:i + n] for i in range(0, max(1, len(x) - n), hop)][:W] or [np.pad(x, (0, n - len(x)))]
    S = np.abs(np.fft.rfft(np.array([np.pad(f, (0, n - len(f))) * np.hanning(n) for f in frames]), axis=1)).T
    S = 20 * np.log10(S + 1e-6); S = np.clip((S - S.max() + 80) / 80, 0, 1)
    fi = (np.geomspace(1, S.shape[0] - 1, Hs)).astype(int)[::-1]  # 낮은 음 아래, 로그 축
    spec = (S[fi] * 255).astype(np.uint8)
    rgb = np.stack([spec, (spec * 0.6).astype(np.uint8), (255 - spec) // 3], -1)
    img.paste(Image.fromarray(rgb).resize((W, Hs)), (0, 20 + Hw))
    dur = len(x) / sr
    for s in range(0, int(dur) + 1):
        xx = int(s / dur * W) if dur else 0; d.line([(xx, 20 + Hw - 6), (xx, 20 + Hw)], fill=(200, 200, 200)); d.text((xx + 2, 20 + Hw - 14), f'{s}s', fill=(160, 160, 160))
    for hz in (100, 1000, 5000):
        b = hz / (sr / 2) * (S.shape[0] - 1); k = np.argmin(np.abs(fi - b)); d.text((4, 20 + Hw + k), f'{hz}Hz', fill=(220, 220, 220))
    img.save(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('files', nargs='+'); ap.add_argument('--no-img', action='store_true'); ap.add_argument('--out', default='')
    a = ap.parse_args()
    rows = []
    for f in a.files:
        x, sr = load(f)
        if len(x) == 0: print(f, ': 소리 없음'); continue
        L, TP = lufs(f)
        clip = clipped(f)
        nz = np.where(np.abs(x) > 10 ** (-50 / 20))[0]
        lead = nz[0] / sr if len(nz) else len(x) / sr; tail = (len(x) - nz[-1]) / sr if len(nz) else 0
        on = onsets(x, sr)
        print(f'{os.path.basename(f)}: 길이 {len(x) / sr:.2f}s, 음량 {L} LUFS, 최고점 {TP} dBFS, 클리핑 {clip}, 앞무음 {lead:.2f}s, 뒷무음 {tail:.2f}s')
        print(f'   소리 시작 {len(on)}번: {on[:30]}{" ..." if len(on) > 30 else ""}')
        if not a.no_img:
            o = os.path.join(a.out or os.path.dirname(os.path.abspath(f)), os.path.splitext(os.path.basename(f))[0] + '_view.png')
            view(x, sr, o, f'{os.path.basename(f)}  {L} LUFS  peak {TP} dBFS  (top: waveform, red=clipping / bottom: spectrum, log)'); print('   그림:', o)
        rows.append((os.path.basename(f), L))
    if len(rows) > 1:
        v = [float(l) for _, l in rows if l not in ('?', '-inf')]
        if v: print(f'음량 범위 {min(v):.1f} ~ {max(v):.1f} LUFS (차이 {max(v) - min(v):.1f} dB)')


if __name__ == '__main__':
    main()
