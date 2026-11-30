#!/usr/bin/env python3
"""make_score.py — 48 秒原创配乐（程序合成，无任何外部音频素材）
结构：0-4 时钟 / 4-10 雨夜 / 10-16 店内 / 16-23 怀表加速 /
     23-33 童年高潮 / 33-41 归还 / 41-45 档案 / 45-48 片尾
"""
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
import wave, struct, os

SR = 48000
DUR = 48.0
N = int(SR * DUR)
rng = np.random.default_rng(7)

L = np.zeros(N)
R = np.zeros(N)


def add(sig, t0, amp=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N or i < 0:
        return
    j = min(N, i + len(sig))
    s = sig[: j - i] * amp
    pan = float(np.clip(pan, -1, 1))
    gl = np.sqrt((1 - pan) / 2) * 1.414
    gr = np.sqrt((1 + pan) / 2) * 1.414
    L[i:j] += s * gl
    R[i:j] += s * gr


def env_ad(n, a, d, curve=2.0):
    t = np.arange(n) / SR
    atk = np.clip(t / max(a, 1e-4), 0, 1)
    dec = np.exp(-np.clip(t - a, 0, None) * d)
    return atk * dec


# —————————————— 乐器 ——————————————
def piano(f, t0, dur=3.0, amp=0.3, pan=0.0, bright=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    partials = [(1, 1.0, 1.05), (2, 0.46, 1.7), (3, 0.2, 2.5), (4, 0.09, 3.6), (5, 0.04, 4.8)]
    for k, a, dec in partials:
        inh = 1 + 0.00035 * k * k
        out += a * np.sin(2 * np.pi * f * k * inh * t + rng.uniform(0, 6.28)) * np.exp(-t * dec * (1.0 + bright * 0.25))
    # 击弦噪声
    hn = int(0.018 * SR)
    noise = rng.standard_normal(hn) * np.exp(-np.arange(hn) / (0.0035 * SR))
    sos = butter(2, 3500, 'lp', fs=SR, output='sos')
    out[:hn] += sosfilt(sos, noise) * 0.05
    atk = int(0.005 * SR)
    out[:atk] *= np.linspace(0, 1, atk)
    rel = min(int(0.3 * SR), n)
    out[-rel:] *= np.linspace(1, 0, rel)
    add(out, t0, amp, pan)
    return out


def pad(freqs, t0, dur, amp=0.08, attack=1.4, release=2.2, pan=0.0, wide=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    e = np.clip(t / attack, 0, 1) * np.clip((dur - t) / release, 0, 1)
    e = e ** 1.5
    sig = np.zeros(n)
    for f in freqs:
        for det in (-0.0018, 0.0, 0.0018):
            ph = rng.uniform(0, 6.28)
            sig += np.sin(2 * np.pi * f * (1 + det) * t + ph + 0.25 * np.sin(2 * np.pi * 0.11 * t)) / (len(freqs) * 3)
    i = int(t0 * SR); j = min(N, i + n)
    if i >= N:
        return
    s = sig[: j - i] * amp * e[: j - i]
    gl = np.sqrt((1 - pan) / 2) * 1.414
    gr = np.sqrt((1 + pan) / 2) * 1.414
    L[i:j] += s * gl
    R[i:j] += s * gr
    if wide:
        d = int(0.013 * SR)
        if j - i - d > 0:
            L[i + d:j] += s[: j - i - d] * wide * gr
            R[i + d:j] += s[: j - i - d] * wide * gl


def bell(f, t0, dur=2.6, amp=0.25, pan=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.1)
    s += 0.42 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3.4)
    s += 0.18 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 5.2)
    atk = int(0.004 * SR)
    s[:atk] *= np.linspace(0, 1, atk)
    add(s, t0, amp, pan)


def kick(t0, amp=0.5, f0=72, f1=38, dur=0.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 18)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    add(s, t0, amp)


def tick(t0, amp=0.12, pan=0.0):
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 320)
    sos = butter(3, [1400, 5200], 'bp', fs=SR, output='sos')
    s = sosfilt(sos, s)
    s += 0.35 * np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 160)
    add(s, t0, amp, pan)


def noise_bed(dur, lo, hi, amp, t0, pan=0.0, seed=1):
    n = int(dur * SR)
    r = np.random.default_rng(seed)
    s = r.standard_normal(n)
    sos = butter(2, [lo, hi], 'bp', fs=SR, output='sos')
    s = sosfilt(sos, s)
    t = np.arange(n) / SR
    e = np.clip(t / 1.2, 0, 1) * np.clip((dur - t) / 1.5, 0, 1)
    add(s * e * amp, t0, 1.0, pan)


def riser(t0, dur=2.6, amp=0.12):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = rng.standard_normal(n)
    low = sosfilt(butter(2, 900, 'lp', fs=SR, output='sos'), s)
    high = sosfilt(butter(2, 2600, 'hp', fs=SR, output='sos'), s)
    k = (t / dur) ** 2
    mix = low * (1 - k) + high * k
    e = (t / dur) ** 2.2 * np.clip((dur - t) / 0.08, 0, 1)
    add(mix * e * amp, t0, 1.0, 0.0)
    add(np.sin(2 * np.pi * (180 + 520 * k) * t) * e * amp * 0.25, t0, 1.0, 0.0)


# —————————————— 和声与旋律 ——————————————
A1, A2, A3, A4, A5 = 55.0, 110.0, 220.0, 440.0, 880.0
C3, C4, C5, C6 = 130.81, 261.63, 523.25, 1046.5
D4, D5 = 293.66, 587.33
E2, E3, E4, E5, E6 = 82.41, 164.81, 329.63, 659.25, 1318.51
F1, F2, F3, F4, F5 = 43.65, 87.31, 174.61, 349.23, 698.46
G2, G3, G4, G5 = 98.0, 196.0, 392.0, 783.99
B3, B4 = 246.94, 493.88

DRONE = [(A1, 0.0, 10.5, 0.030), (F1, 4.0, 13.0, 0.024), (A1, 10.0, 14.0, 0.022),
         (F1, 16.0, 7.5, 0.028), (A1, 22.5, 11.0, 0.030), (A1, 32.5, 9.0, 0.022),
         (F1, 41.0, 4.0, 0.020), (65.41, 45.0, 3.2, 0.018)]
for f, t0, dur, amp in DRONE:
    n = int(dur * SR)
    t = np.arange(n) / SR
    e = np.clip(t / 1.6, 0, 1) * np.clip((dur - t) / 2.0, 0, 1)
    sig = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t)) * e
    add(sig, t0, amp, 0.0)

# 0–10 时钟与雨
piano(A3, 0.8, 2.6, 0.16, -0.15)
piano(C4, 2.1, 2.8, 0.13, 0.12)
piano(E4, 3.0, 3.0, 0.10, -0.05)
for i in range(22):
    t0 = 0.55 + i * 0.55
    if t0 > 22.5:
        break
    amp = 0.075 * (1 - min(1, t0 / 24) * 0.5)
    tick(t0, amp, -0.25 if i % 2 else 0.25)

# 4–10 雨夜
noise_bed(7.0, 300, 5200, 0.060, 3.4, 0.0, seed=3)
noise_bed(7.0, 180, 900, 0.032, 3.8, -0.2, seed=4)
for i in range(60):
    tt = 4.0 + rng.random() * 6.0
    n = int(0.06 * SR)
    sd = rng.standard_normal(n) * np.exp(-np.arange(n) / (0.008 * SR))
    sd = sosfilt(butter(2, [1800, 7000], 'bp', fs=SR, output='sos'), sd)
    add(sd, tt, 0.03 + rng.random() * 0.03, rng.uniform(-0.8, 0.8))

piano(F3, 4.7, 3.4, 0.18, -0.2)
piano(A3, 6.1, 3.2, 0.14, 0.1)
piano(C4, 7.4, 3.0, 0.12, -0.1)
piano(E4, 8.6, 3.0, 0.10, 0.2)
piano(F4, 9.4, 3.2, 0.08, 0.0)
bell(E5, 9.15, 3.2, 0.12, 0.25)
bell(A5, 9.45, 3.4, 0.08, 0.3)
pad([F2, C3, F3, A3, C4], 4.2, 6.6, 0.060, 2.0, 2.0, 0.0, 0.25)

# 10–16 店内
pad([A2, E3, A3, C4, E4], 10.0, 6.8, 0.078, 1.5, 2.0, 0.0, 0.28)
piano(A3, 10.5, 3.4, 0.17, -0.12)
piano(C4, 11.7, 3.2, 0.14, 0.12)
piano(E4, 12.9, 3.4, 0.12, -0.05)
piano(A4, 14.1, 3.6, 0.10, 0.18)
piano(E4, 15.1, 2.6, 0.08, 0.0)
noise_bed(6.0, 250, 4000, 0.022, 10.0, 0.0, seed=6)

# 16–23 怀表加速
arp = [F3, A3, C4, E4, A4, C5, E4, C4]
t0 = 16.0
k = 0
while t0 < 22.6:
    f = arp[k % len(arp)]
    prog = (t0 - 16.0) / 6.6
    piano(f, t0, 1.8, 0.05 + 0.065 * prog, -0.35 + (k % 2) * 0.25, bright=0.7)
    t0 += 0.44
    k += 1
pad([F2, C3, E3, A3, C4], 16.0, 7.2, 0.085, 1.2, 1.6, 0.0, 0.3)
for i, tt in enumerate([16.4, 17.3, 18.2, 19.1, 20.0, 20.9]):
    kick(tt, 0.32 - i * 0.02)
riser(20.4, 2.5, 0.11)
for i in range(24):
    tt = 17.0 + i * 0.24
    if tt > 22.6:
        break
    tick(tt, 0.045, 0.2 * np.sin(i))

# 23–33 童年
pad([F2, C3, E3, G3, A3, C4, F4], 22.9, 10.2, 0.16, 1.4, 2.4, 0.0, 0.4)
pad([A2, E3, A3, C4], 22.9, 10.2, 0.06, 2.0, 2.6, 0.0, 0.2)
melody = [(23.1, C5, 2.2, 0.27), (24.35, A4, 2.0, 0.23), (25.25, G4, 1.8, 0.21),
          (26.05, E4, 1.9, 0.20), (27.0, F4, 2.2, 0.22), (28.2, A4, 2.4, 0.23),
          (29.25, C5, 2.0, 0.25), (30.2, D5, 2.2, 0.23), (31.2, C5, 3.2, 0.24)]
for tt, f, dd, aa in melody:
    piano(f, tt, dd + 1.2, aa, -0.05)
for tt, f in [(23.1, F3), (27.0, C3), (30.2, G2)]:
    piano(f, tt, 4.0, 0.12, 0.05, bright=0.4)
piano(C6, 23.1, 2.4, 0.045, 0.3)
piano(E6, 27.0, 2.4, 0.035, -0.3)
piano(C6, 29.25, 2.6, 0.045, 0.25)
bell(E5, 25.2, 3.0, 0.06, 0.35)
bell(A5, 29.2, 3.4, 0.07, 0.3)
noise_bed(10.0, 200, 1200, 0.022, 23.2, 0.0, seed=9)

# 33–41 归还
pad([A2, E3, G3, B3, C4, E4], 32.9, 9.6, 0.080, 1.6, 2.2, 0.0, 0.28)
piano(E4, 33.6, 3.4, 0.16, -0.12)
piano(A4, 34.8, 3.2, 0.14, 0.15)
piano(C5, 36.0, 3.4, 0.12, -0.05)
piano(B4, 37.4, 3.0, 0.11, 0.1)
piano(A4, 38.6, 4.0, 0.12, 0.0)
bell(A4, 34.8, 2.6, 0.05, -0.2)
noise_bed(8.0, 300, 4200, 0.028, 33.2, 0.0, seed=11)
for i in range(12):
    tick(33.5 + i * 0.6, 0.04, 0.2 if i % 2 else -0.2)

# 41–45 档案与片尾
piano(C4, 41.3, 3.0, 0.17, -0.1)
piano(E4, 41.9, 3.2, 0.14, 0.1)
piano(G4, 42.3, 3.4, 0.12, -0.05)
for i in range(4):
    tt = 41.0 + i * 0.35
    n = int(0.22 * SR)
    sd = rng.standard_normal(n) * np.exp(-np.arange(n) / (0.05 * SR)) * (np.arange(n) < 0.06 * SR)
    sd = sosfilt(butter(2, [900, 6000], 'bp', fs=SR, output='sos'), sd)
    add(sd, tt, 0.028, rng.uniform(-0.4, 0.4))
kick(42.55, 0.20, 90, 45, 0.5)
n = int(0.12 * SR)
sd = rng.standard_normal(n) * np.exp(-np.arange(n) / (0.02 * SR))
sd = sosfilt(butter(2, [200, 1400], 'bp', fs=SR, output='sos'), sd)
add(sd, 42.56, 0.10, 0.0)

pad([C3, G3, C4, E4, G4], 42.9, 2.9, 0.12, 0.5, 1.1, 0.0, 0.3)
piano(C5, 43.0, 2.4, 0.16, 0.0)
piano(G4, 43.2, 2.6, 0.11, -0.15)
piano(E4, 43.4, 2.8, 0.10, 0.15)
piano(C3, 43.2, 3.0, 0.12, 0.0, bright=0.3)
bell(C6, 43.2, 2.0, 0.05, 0.2)

# 45–48 片尾：C 大调收束，长混响尾巴
pad([C3, G3, C4, E4], 45.3, 2.6, 0.10, 0.35, 1.3, 0.0, 0.32)
piano(C5, 45.55, 2.9, 0.14, 0.0)
piano(G4, 45.85, 2.9, 0.09, -0.12)
piano(E4, 46.05, 3.0, 0.08, 0.12)
piano(C3, 45.4, 3.4, 0.10, 0.0, bright=0.3)
bell(C6, 45.6, 2.8, 0.040, 0.2)
piano(G5, 46.35, 2.2, 0.035, 0.25)

# —————————————— 混响与母带 ——————————————
ir_n = int(2.8 * SR)
ir_t = np.arange(ir_n) / SR
irL = rng.standard_normal(ir_n) * np.exp(-ir_t / 0.62)
irR = rng.standard_normal(ir_n) * np.exp(-ir_t / 0.68)
sos = butter(2, 5200, 'lp', fs=SR, output='sos')
irL = sosfilt(sos, irL); irR = sosfilt(sos, irR)
irL /= np.sqrt(np.sum(irL ** 2)); irR /= np.sqrt(np.sum(irR ** 2))
wetL = fftconvolve(L, irL)[:N]
wetR = fftconvolve(R, irR)[:N]
L = L + 0.22 * wetL
R = R + 0.22 * wetR

# 母带 EQ：提亮空气感、收一点低中频
def shelf(x):
    hi = sosfilt(butter(2, 2600, 'hp', fs=SR, output='sos'), x)
    mid = sosfilt(butter(2, [250, 720], 'bp', fs=SR, output='sos'), x)
    return x + 0.9 * hi - 0.28 * mid
L = shelf(L); R = shelf(R)
# 高通去低频泥
sos = butter(2, 28, 'hp', fs=SR, output='sos')
L = sosfilt(sos, L); R = sosfilt(sos, R)

# 淡入淡出
fade = int(0.4 * SR)
L[:fade] *= np.linspace(0, 1, fade); R[:fade] *= np.linspace(0, 1, fade)
fo = int(2.6 * SR)
L[-fo:] *= np.linspace(1, 0, fo) ** 1.4
R[-fo:] *= np.linspace(1, 0, fo) ** 1.4

# 以 RMS 为目标做增益，温和软限幅，避免峰值把整体拉爆
rms = np.sqrt((np.mean(L ** 2) + np.mean(R ** 2)) / 2)
target_db = -20.0
g = 10 ** ((target_db - 20 * np.log10(rms + 1e-9)) / 20)
L *= g; R *= g
L = np.tanh(L * 1.15) / 1.15
R = np.tanh(R * 1.15) / 1.15
pk = max(np.abs(L).max(), np.abs(R).max())
if pk > 0.95:
    L *= 0.95 / pk; R *= 0.95 / pk

os.makedirs(os.path.dirname(__file__), exist_ok=True)
out = os.path.join(os.path.dirname(__file__), 'score.wav')
data = np.empty((N * 2,), dtype=np.int16)
data[0::2] = (np.clip(L, -1, 1) * 32767).astype(np.int16)
data[1::2] = (np.clip(R, -1, 1) * 32767).astype(np.int16)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(data.tobytes())
print('wrote', out, 'peak', float(np.abs(L).max()), 'rms', float(np.sqrt(np.mean(L ** 2))))
