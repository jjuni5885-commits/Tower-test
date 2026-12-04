# tf_bgm.py : v1.22 제미나이 전투곡 → tf_bgm_data.js (Opus webm, base64)
# 원본: ../art_raw/bgm/<키>.(mp4|m4a|mp3|wav) — 제미나이 앱에서 받은 곡. 키: anc east euro war future boss
# 처리: 48kHz 스테레오로 풀기 → 앞 0.3초 버림 → 길이 상한(MAXS)으로 자름 → 끝 XF초를 처음과 겹쳐 이음매 없는 반복 → 소리 크기 맞춤(RMS) → Opus 32kbps
# 쓰는 법: python3 tools/tf_bgm.py   (ffmpeg 필요)
import os, sys, subprocess, base64, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', '..', 'art_raw', 'bgm'); OUT = os.path.join(HERE, '..', 'tf_bgm_data.js')
KEYS = ['anc', 'east', 'euro', 'war', 'future', 'boss']
SR, MAXS, XF, BR = 48000, float(os.environ.get('BGM_MAXS', 52)), 2.0, os.environ.get('BGM_BR', '32k')
RMS = 0.16   # 합성곡(tf_music.js)과 비슷한 크기
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
def loopify(x):
    x = x[int(0.3 * SR):]
    n = min(len(x), int((MAXS + XF) * SR)); x = x[:n]
    L = int(XF * SR); t = np.linspace(0, 1, L, dtype=np.float32)[:, None]
    fi, fo = np.sin(t * np.pi / 2), np.cos(t * np.pi / 2)   # 같은 힘 교차
    y = x[:n - L].copy(); y[:L] = x[:L] * fi + x[n - L:n] * fo
    r = np.sqrt(np.mean(y ** 2)); pk = np.abs(y).max()
    y *= min(RMS / max(r, 1e-6), 0.97 / max(pk, 1e-6))   # 꼭대기가 넘치면 그만큼 덜 키움
    return y
data, sizes = {}, {}
for k in KEYS:
    src = [f for f in sorted(os.listdir(RAW)) if os.path.splitext(f)[0] == k] if os.path.isdir(RAW) else []
    if not src: print('없음', k); continue
    y = loopify(load(os.path.join(RAW, src[0])))
    tmp = '/tmp/tfbgm_' + k
    y.astype(np.float32).tofile(tmp + '.f32')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', tmp + '.f32', '-c:a', 'libopus', '-b:a', BR, '-vbr', 'on', '-application', 'audio', '-f', 'webm', tmp + '.webm'], check=True)
    b = open(tmp + '.webm', 'rb').read(); data[k] = 'data:audio/webm;base64,' + base64.b64encode(b).decode(); sizes[k] = len(b)
    print(k, src[0], round(len(y) / SR, 1), 's', round(len(b) / 1024), 'KB')
with open(OUT, 'w') as f:
    f.write('// ===== tf_bgm_data.js : v1.22 제미나이 전투곡 (자동 생성: tools/tf_bgm.py, 원본 ../art_raw/bgm) =====\n')
    f.write('var TF_BGM = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('합계', round(sum(sizes.values()) / 1024), 'KB')
