# 슬라임 분열 전쟁 배경음: numpy로 직접 합성(D 도리안, 96bpm, 16마디 40초, 이음매 없는 반복)
# 쓰는 법: python3 tools/bgm_make.py  → public/snd/bgm.mp3 (ffmpeg 필요)
# 파일 = 한 바퀴 + 앞 1초. 게임은 loopStart 0.1, loopEnd 0.1 + 40 으로 돌린다(mp3 앞뒤 빈칸과 무관)
import numpy as np, subprocess, sys, os
SR = 44100; BPM = 96; BEAT = 60 / BPM; BARS = 16; LOOP = BARS * 4 * BEAT
N = int(round(LOOP * SR))
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N); SEND = np.zeros(N)  # 리버브로 보낼 것

def hz(m): return 440 * 2 ** ((m - 69) / 12)
def add(sig, t, pan=0.0, vol=1.0, send=0.25):
    i = int(round(t * SR)) % N
    idx = (i + np.arange(len(sig))) % N
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    np.add.at(L, idx, sig * vol * l); np.add.at(R, idx, sig * vol * r); np.add.at(SEND, idx, sig * vol * send)
def env(n, a, d):  # 빠른 시작, 지수 감쇠
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def bell(m, dur=1.6, bright=1.0):  # 유리 종: 어긋난 배음
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.55)
    s += 0.42 * bright * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / 0.22)
    s += 0.18 * bright * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / 0.09)
    s += 0.25 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t / 0.35)
    return s * np.minimum(1, t / 0.003)
def pluck(m, dur=0.9):  # 부드러운 뜯는 소리(마림바 비슷)
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t + 1.4 * np.exp(-t / 0.05) * np.sin(2 * np.pi * f * 3 * t)) * np.exp(-t / 0.28)
    s += 0.3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / 0.05)
    return s * np.minimum(1, t / 0.004)
def bass(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t + 0.6 * np.exp(-t / 0.12) * np.sin(2 * np.pi * f * 2 * t))
    s += 0.25 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t / 0.2)
    e = np.minimum(1, t / 0.008) * np.exp(-t / (dur * 0.9)) * np.minimum(1, (dur - t) / 0.03)
    return s * e
def pad(ms, dur):  # 느린 화음 깔개
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ms:
        f = hz(m)
        for det, ph in ((-0.004, 0.0), (0.004, 1.7), (0, 0.6)):
            ff = f * (1 + det)
            s += np.sin(2 * np.pi * ff * t + ph) + 0.28 * np.sin(2 * np.pi * ff * 2 * t + ph * 2) + 0.1 * np.sin(2 * np.pi * ff * 3 * t)
    e = np.minimum(1, t / 0.7) * np.minimum(1, (dur - t) / 0.9)
    trem = 1 + 0.08 * np.sin(2 * np.pi * 0.4 * t)
    return s * e * trem / (len(ms) * 3)
def kick():
    n = int(0.32 * SR); t = np.arange(n) / SR
    f = 46 + 90 * np.exp(-t / 0.035)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.11) * np.minimum(1, t / 0.002)
def shaker(d=0.05):
    n = int(0.12 * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n); x = np.diff(x, prepend=0); x = np.diff(x, prepend=0)  # 높은 쪽만
    return x * np.exp(-t / d) * 0.25
def rim():
    n = int(0.09 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1750 * t) + 0.6 * np.sin(2 * np.pi * 2450 * t)) * np.exp(-t / 0.012) + 0.3 * rng.standard_normal(n) * np.exp(-t / 0.004)
def drop(m):  # 물방울(슬라임)
    n = int(0.18 * SR); t = np.arange(n) / SR
    f = hz(m) * (1 + 0.9 * np.exp(-t / 0.02))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05) * np.minimum(1, t / 0.003)

# 화음(마디마다): Dm9, Bbmaj7, Gm9, A7sus4→A  /  Dm9, Fmaj7, Gm9, A7
D2, F2, G2, A2, Bb1 = 38, 41, 43, 45, 34
CH = [
    (D2, [62, 65, 69, 72, 76]), (Bb1 + 12, [58, 62, 65, 69, 74]), (G2, [58, 62, 65, 69, 70]), (A2, [57, 62, 64, 67, 69]),
    (D2, [62, 65, 69, 72, 76]), (F2, [60, 65, 69, 72, 76]), (G2, [58, 62, 65, 69, 74]), (A2, [57, 61, 64, 67, 69]),
]
ARP = [0, 2, 1, 3, 2, 4, 3, 1]  # 8분음표 아르페지오
bar = 4 * BEAT; e8 = BEAT / 2
for b in range(BARS):
    root, tones = CH[b % 8]
    t0 = b * bar
    second = b >= 8
    # 깔개
    add(pad([tones[0], tones[1], tones[2], tones[3] + 12], bar + 0.9), t0 - 0.1, 0, 0.15, 0.5)
    # 베이스: 1박, 2박 반, 4박
    for bt, du, v in ((0, 1.4, 1.0), (1.5, 0.5, 0.7), (2.5, 0.9, 0.85), (3.5, 0.45, 0.6)):
        m = root if bt != 3.5 else root + 7
        add(bass(m, du * BEAT), t0 + bt * BEAT, 0, 0.27 * v, 0.03)
    # 아르페지오(뜯는 소리), 살짝 스윙
    for i in range(8):
        if b % 4 == 3 and i >= 6: continue
        sw = 0.035 if i % 2 else 0
        m = tones[ARP[i]] + (12 if (i == 5 and second) else 0)
        add(pluck(m), t0 + i * e8 + sw, -0.35 + 0.1 * (i % 3), 0.26 * (1.0 if i % 2 == 0 else 0.75), 0.3)
    # 북
    for bt in (0, 2.5): add(kick(), t0 + bt * BEAT, 0, 0.36, 0.02)
    if b % 2 == 1: add(kick(), t0 + 3.5 * BEAT, 0, 0.24, 0.02)
    for bt in (1, 3): add(rim(), t0 + bt * BEAT, 0.25, 0.2, 0.35)
    for i in range(8): add(shaker(0.03 if i % 2 == 0 else 0.055), t0 + i * e8 + (0.035 if i % 2 else 0), 0.4, 0.75 if i % 2 else 0.45, 0.1)
# 가락(유리 종): 앞 8마디는 띄엄띄엄, 뒤 8마디는 노래
# (박, 음, 길이) 마디 단위. D 도리안: D E F G A B C
MEL1 = {0: [(0, 81, 2), (2.5, 77, 1.5)], 1: [(0.5, 74, 1), (2, 77, 2)], 2: [(0, 79, 1.5), (2.5, 74, 1.5)], 3: [(0, 76, 3)],
        4: [(0, 81, 2), (2.5, 84, 1.5)], 5: [(0.5, 81, 1), (2, 77, 2)], 6: [(0, 79, 1.5), (2.5, 82, 1.5)], 7: [(0, 81, 1.5), (2, 76, 1), (3, 73, 1)]}
MEL2 = {8: [(0, 74, 1), (1, 77, 0.5), (1.5, 81, 1.5), (3, 84, 1)], 9: [(0, 82, 1.5), (1.5, 81, 0.5), (2, 77, 2)],
        10: [(0, 74, 1), (1, 79, 0.5), (1.5, 82, 1.5), (3, 86, 1)], 11: [(0, 88, 1.5), (1.5, 86, 0.5), (2, 81, 2)],
        12: [(0, 86, 1), (1, 84, 0.5), (1.5, 81, 1.5), (3, 77, 1)], 13: [(0, 81, 1.5), (1.5, 84, 0.5), (2, 81, 2)],
        14: [(0, 82, 1), (1, 81, 0.5), (1.5, 79, 1.5), (3, 77, 1)], 15: [(0, 76, 1.5), (1.5, 73, 0.5), (2, 76, 1), (3, 81, 1)]}
for b, notes in {**MEL1, **MEL2}.items():
    for bt, m, du in notes:
        v = 0.24 if b < 8 else 0.3
        add(bell(m, 1.2 + du * 0.5), b * bar + bt * BEAT, 0.3, v, 0.55)
        add(bell(m, 0.8, 0.5), b * bar + (bt + 0.75) * BEAT, -0.5, v * 0.28, 0.6)  # 메아리
# 물방울 장식
for b, bt, m in ((1, 3.5, 86), (3, 3.25, 93), (5, 3.5, 89), (7, 1.5, 88), (9, 3.75, 93), (11, 3.5, 98), (13, 3.75, 96), (15, 3.5, 93)):
    add(drop(m), b * bar + bt * BEAT, -0.6 if b % 4 == 1 else 0.6, 0.1, 0.7)

# 리버브: 돌 방 울림(원형 합성곱이라 꼬리가 처음으로 이어짐)
def verb(x, seed):
    g = np.random.default_rng(seed); n = int(2.4 * SR); t = np.arange(n) / SR
    ir = g.standard_normal(n) * np.exp(-t / 0.55) * np.minimum(1, t / 0.012)
    # 어둡게
    k = np.exp(-np.arange(64) / 6.0); k /= k.sum(); ir = np.convolve(ir, k, 'same')
    irp = np.zeros(N); irp[:n] = ir / np.sqrt((ir ** 2).sum())
    return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(irp), N)
L += 0.55 * verb(SEND, 1); R += 0.55 * verb(SEND, 2)
# 낮은 쪽 정리(30Hz 아래 빼기), 부드러운 누르기, 음량 맞추기
def hp(x):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(N, 1 / SR); X *= f ** 2 / (f ** 2 + 30 ** 2); return np.fft.irfft(X, N)
L, R = hp(L), hp(R)
pk = max(np.abs(L).max(), np.abs(R).max()); L /= pk; R /= pk
L, R = np.tanh(L * 1.6) / np.tanh(1.6), np.tanh(R * 1.6) / np.tanh(1.6)
rms = np.sqrt(((L ** 2 + R ** 2) / 2).mean()); g = min(0.14 / rms, 0.97 / max(np.abs(L).max(), np.abs(R).max())); L *= g; R *= g
x = np.stack([L, R], 1); lead = int(1.0 * SR)
x = np.concatenate([x, x[:lead]])
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'snd', 'bgm.mp3')
os.makedirs(os.path.dirname(out), exist_ok=True)
(x * 32767).astype('<i2').tofile('/tmp/ssbgm.s16')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '/tmp/ssbgm.s16', '-c:a', 'libmp3lame', '-b:a', '80k', '-joint_stereo', '1', out], check=True)
print(out, round(LOOP, 4), 's', os.path.getsize(out) // 1024, 'KB')
