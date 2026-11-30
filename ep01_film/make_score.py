#!/usr/bin/env python3
# make_score.py — 48 秒配乐，纯 numpy 合成
import numpy as np
import wave

SR = 44100
DUR = 48.0
N = int(SR * DUR)
L = np.zeros(N)
R = np.zeros(N)

rng = np.random.default_rng(7)

# ---------- 基础 ----------
def add(sig, t0, gain=1.0, pan=0.0):
    i0 = int(t0 * SR)
    n = min(len(sig), N - i0)
    if n <= 0:
        return
    L[i0:i0 + n] += sig[:n] * gain * (1 - max(pan, 0))
    R[i0:i0 + n] += sig[:n] * gain * (1 + min(pan, 0))

def env(n, a=0.02, r=0.4, hold=1.0):
    e = np.ones(n) * hold
    an = max(int(a * SR), 1)
    rn = max(int(r * SR), 1)
    if an < n:
        e[:an] = np.linspace(0, hold, an)
    if rn < n:
        e[-rn:] *= np.linspace(1, 0, rn)
    return e

def mbox(f, dur=1.6, amp=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for h, g, d in [(1, 1.0, 1.0), (2, 0.45, 0.55), (3, 0.22, 0.40), (4, 0.11, 0.28), (5.4, 0.05, 0.18)]:
        sig += g * np.sin(2 * np.pi * f * h * t) * np.exp(-t / (0.40 * d))
    sig *= 1 - np.exp(-t / 0.004)
    return sig * amp * 0.22

def pad(f, dur, amp=1.0, a=1.2, r=None):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for h, g in [(1, 1.0), (2, 0.30), (3, 0.14), (4, 0.06)]:
        sig += g * np.sin(2 * np.pi * f * h * t + rng.uniform(0, 6.28))
    sig *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.09 * t)
    return sig * env(n, a, r if r is not None else dur * 0.45) * amp * 0.085

def drone(f, dur, amp=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 1.5 * t) + 0.18 * np.sin(2 * np.pi * f * 2 * t)
    sig *= 1 + 0.12 * np.sin(2 * np.pi * 0.07 * t)
    return sig * env(n, 1.5, dur * 0.5) * amp * 0.075

def tick(amp=1.0, pitch=2600):
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * pitch * t) * np.exp(-t / 0.006)
    sig += rng.standard_normal(n) * np.exp(-t / 0.004) * 0.35
    return sig * amp * 0.11

def knock(amp=1.0, f=180):
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.05)
    sig += rng.standard_normal(n) * np.exp(-t / 0.008) * 0.25
    return sig * amp * 0.30

def thud(amp=1.0):
    n = int(0.7 * SR)
    t = np.arange(n) / SR
    f = np.linspace(110, 42, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(ph) * np.exp(-t / 0.16)
    sig += rng.standard_normal(n) * np.exp(-t / 0.02) * 0.35
    return sig * amp * 0.55

def bell(f=1318.5, dur=2.4, amp=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = (np.sin(2 * np.pi * f * t) * 1.0 +
           np.sin(2 * np.pi * f * 2.76 * t) * 0.45 +
           np.sin(2 * np.pi * f * 5.40 * t) * 0.22 +
           np.sin(2 * np.pi * f * 8.93 * t) * 0.10)
    return sig * np.exp(-t / 0.55) * amp * 0.10

def noise_sweep(dur=1.0, amp=1.0, f0=400, f1=2200):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    # 简易移动平均低通，截止随包络变化
    out = np.zeros(n)
    acc = 0.0
    for i in range(n):
        k = f0 + (f1 - f0) * (i / n)
        a = np.exp(-2 * np.pi * k / SR)
        acc = a * acc + (1 - a) * x[i]
        out[i] = acc
    return out * env(n, 0.05, dur * 0.5) * amp * 1.6

def rain(dur, amp=1.0):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    k = 96
    ker = np.ones(k) / k
    y = np.convolve(x, ker, mode='same')
    y = np.convolve(y, ker, mode='same')
    return y * env(n, 1.6, 1.6) * amp * 2.2

def riser(dur=2.0, amp=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = np.linspace(180, 880, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    sig = (np.sin(ph) * 0.6 + np.sin(2 * ph) * 0.25 + np.sin(3 * ph) * 0.12)
    return sig * (np.linspace(0, 1, n) ** 1.6) * amp * 0.13

# 音高
A2, C3, D3, E3, F3, G3 = 110.0, 130.81, 146.83, 164.81, 174.61, 196.0
A3, C4, D4, E4, F4, G4, A4 = 220.0, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0
C5, D5, E5, F5, G5, A5, B5 = 523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77
C6 = 1046.5

# ---------- 1. 0–3.2 遗失 ----------
add(drone(A2, 8.4, 0.9), 0.0)
for t0, f in [(0.9, A5), (1.7, E5), (2.5, C5)]:
    add(mbox(f, 2.2, 0.9), t0, 0.9, -0.05)
add(knock(0.5, 70), 0.35, 0.45)
add(knock(0.35, 70), 1.35, 0.35)

# ---------- 2. 3.2–8.2 循环 ----------
for i in range(10):
    t0 = 3.3 + i * 0.5
    add(tick(0.8 + 0.2 * (i % 2), 2400), t0, 0.65, 0.15 if i % 2 else -0.15)
seq2 = [E5, G5, A5, G5]
for i in range(10):
    add(mbox(seq2[i % 4], 1.0, 0.55), 3.3 + i * 0.5, 0.7)
add(pad(D3, 5.2, 0.8, 0.8), 3.2)
add(pad(A3, 5.2, 0.5, 0.8), 3.2)

# ---------- 3. 8.2–13.0 街道 ----------
add(rain(5.4, 0.55), 8.1)
add(drone(D3, 5.2, 0.5), 8.2)
for i, t0 in enumerate([9.0, 10.15, 11.3, 12.45]):
    add(knock(0.30 + 0.05 * i, 95), t0, 0.30)
add(bell(1318.5, 2.4, 0.9), 12.35, 0.6)
add(pad(F3, 3.0, 0.5, 0.6), 10.0)

# ---------- 4. 13.0–18.6 店内找表 ----------
add(pad(F3, 6.0, 0.75, 0.7), 13.0)
add(pad(C4, 6.0, 0.55, 0.7), 13.2)
add(noise_sweep(0.9, 0.55, 300, 1800), 13.55, 0.55)
add(mbox(C5, 2.0, 0.5), 14.1, 0.5)
add(mbox(E5, 2.0, 0.45), 14.8, 0.5)
add(knock(0.55, 150), 15.9, 0.5)  # 怀表放上柜台
for i in range(3):
    add(tick(0.55, 3200), 16.3 + i * 0.62, 0.45)

# ---------- 5. 18.6–24.6 怀表打开 → 太阳 ----------
add(riser(2.1, 0.9), 18.7, 0.8)
add(drone(F3, 3.0, 0.45), 18.6)
for i in range(6):
    add(tick(0.45 + i * 0.08, 3400), 19.0 + i * 0.30, 0.35)
add(pad(F3, 3.6, 0.8, 0.5), 20.4)
add(pad(A3, 3.6, 0.6, 0.5), 20.4)
add(pad(C4, 3.6, 0.5, 0.5), 20.4)
add(bell(1760, 3.0, 1.0), 20.55, 0.55)
for i, f in enumerate([C5, E5, G5, C6]):
    add(mbox(f, 2.4, 0.7), 20.6 + i * 0.26, 0.55, (i - 1.5) * 0.12)
add(pad(C4, 3.0, 0.6, 0.6), 22.0)
add(pad(E4, 3.0, 0.45, 0.6), 22.2)

# ---------- 6. 24.6–34.0 童年 ----------
add(pad(C4, 9.6, 0.7, 1.5), 24.6)
add(pad(G3, 9.6, 0.5, 1.5), 24.6)
add(pad(E4, 9.6, 0.35, 1.5), 24.6)
melody = [
    (24.9, C5, 1.3), (25.6, E5, 1.0), (26.2, G5, 1.6),
    (27.4, A5, 1.6), (28.3, G5, 1.0), (29.0, E5, 1.6),
    (30.2, D5, 1.2), (30.9, E5, 1.2), (31.6, C5, 2.2)
]
for t0, f, d in melody:
    add(mbox(f, d + 0.8, 0.85), t0, 0.62, (f - 600) / 900)
for i, t0 in enumerate([25.4, 27.0, 28.6, 30.2, 31.8]):
    add(mbox(G4, 1.2, 0.35), t0, 0.30, 0.2)
add(bell(2093, 2.2, 0.5), 31.4, 0.35)

# ---------- 7. 34.0–40.0 拒收 ----------
add(drone(A2, 6.2, 0.55), 34.0)
add(pad(A3, 6.2, 0.45, 0.6), 34.0)
add(knock(0.7, 120), 34.9, 0.55)   # 钱包放上柜台
add(knock(0.55, 120), 35.5, 0.45)
# 「不要钱」前的留白
add(mbox(A4, 2.0, 0.5), 36.9, 0.45)
add(mbox(E5, 2.0, 0.45), 37.6, 0.40)
add(pad(F3, 2.6, 0.5, 0.5), 37.4)
for i in range(3):
    add(tick(0.4, 3000), 38.4 + i * 0.4, 0.30)

# ---------- 8. 40.0–45.0 归还 ----------
add(riser(1.8, 0.7), 40.1, 0.65)
add(pad(F3, 5.0, 0.7, 0.6), 40.0)
add(pad(G3, 4.4, 0.65, 0.6), 41.0)
add(pad(C4, 3.6, 0.8, 0.5), 42.0)
for i, f in enumerate([C5, E5, G5, C6, 1318.5]):
    add(mbox(f, 2.2, 0.8), 40.6 + i * 0.62, 0.55, (i - 2) * 0.10)
add(bell(1567.98, 3.2, 0.8), 42.6, 0.5)
add(pad(E4, 2.6, 0.45, 0.5), 42.4)

# ---------- 9. 45.0–48.0 盖章 ----------
add(pad(C4, 2.9, 0.8, 0.4), 45.0)
add(pad(E4, 2.9, 0.6, 0.4), 45.0)
add(pad(G4, 2.9, 0.5, 0.4), 45.0)
add(mbox(C5, 2.4, 0.6), 45.3, 0.45)
add(thud(1.0), 46.10, 0.9)          # 印章落下
add(tick(0.35, 2200), 46.10, 0.35)
add(bell(1046.5, 2.6, 0.9), 46.35, 0.55)

# ---------- 混响（多抽头） ----------
def reverb(ch, taps):
    out = ch.copy()
    for d, g in taps:
        k = int(d * SR)
        out[k:] += ch[:-k] * g
    return out

L = reverb(L, [(0.081, 0.22), (0.163, 0.13), (0.271, 0.08), (0.397, 0.05)])
R = reverb(R, [(0.093, 0.22), (0.176, 0.13), (0.289, 0.08), (0.411, 0.05)])

# 收尾淡出
fade = int(1.2 * SR)
L[-fade:] *= np.linspace(1, 0, fade)
R[-fade:] *= np.linspace(1, 0, fade)
# 开头淡入
fi = int(0.25 * SR)
L[:fi] *= np.linspace(0, 1, fi)
R[:fi] *= np.linspace(0, 1, fi)

# 归一化
peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
scale = 0.72 / max(peak, 1e-9)
L *= scale
R *= scale

data = np.stack([L, R], axis=1)
pcm = np.clip(data, -1, 1)
pcm = (pcm * 32767).astype(np.int16)

with wave.open('score_raw.wav', 'w') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())

print('score_raw.wav written', pcm.shape, 'peak', peak)
