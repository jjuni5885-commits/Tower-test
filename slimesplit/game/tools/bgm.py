# Gemini 곡 → src/core/bgm_data.ts (Opus webm base64, 이음매 없는 반복)
# 쓰는 법: python3 tools/bgm.py art_raw/bgm/battle.mp4   (ffmpeg 필요)
import sys, subprocess, base64
import numpy as np
SR, MAXS, XF, RMS = 48000, 60.0, 2.0, 0.14
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()[int(0.3 * SR):]
n = min(len(x), int((MAXS + XF) * SR)); x = x[:n]
L = int(XF * SR); t = np.linspace(0, 1, L, dtype=np.float32)[:, None]
y = x[:n - L].copy(); y[:L] = x[:L] * np.sin(t * np.pi / 2) + x[n - L:n] * np.cos(t * np.pi / 2)
y *= min(RMS / max(np.sqrt(np.mean(y ** 2)), 1e-6), 0.97 / max(np.abs(y).max(), 1e-6))
y.astype(np.float32).tofile('/tmp/ssbgm.f32')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '/tmp/ssbgm.f32', '-c:a', 'libopus', '-b:a', '40k', '-vbr', 'on', '-f', 'webm', '/tmp/ssbgm.webm'], check=True)
b = open('/tmp/ssbgm.webm', 'rb').read()
open('src/core/bgm_data.ts', 'w').write("// tools/bgm.py가 만든 파일(Gemini 곡, Opus webm). 손으로 고치지 않는다\nexport const BGM = 'data:audio/webm;base64," + base64.b64encode(b).decode() + "';\n")
print(round(len(y) / SR, 1), 's', round(len(b) / 1024), 'KB')
