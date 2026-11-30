#!/usr/bin/env python3
# 48s original score for EP01 - no external samples, pure synthesis
import numpy as np, wave, struct

SR = 48000
DUR = 48.0
N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(20261004)

def idx(t): return int(t * SR)
def add(sig, t0, gain=1.0, pan=0.0):
    i0 = idx(t0); i1 = min(N, i0 + len(sig))
    if i0 >= N: return
    s = sig[:i1 - i0]
    gl = gain * (1 - max(0, pan)); gr = gain * (1 + min(0, pan))
    L[i0:i1] += s * gl; R[i0:i1] += s * gr

def env_ad(n, a, d, curve=4.0):
    t = np.arange(n) / SR
    e = np.ones(n)
    ai = max(1, int(a * SR)); di = max(1, int(d * SR))
    e[:ai] = np.linspace(0, 1, ai) ** 1.5
    tail = np.exp(-np.linspace(0, curve, di))
    e[-di:] *= tail
    return e

def tone(f, dur, amp=0.2, decay=2.2, harm=(1, 0.35, 0.16, 0.07), detune=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for h, a in enumerate(harm, 1):
        ff = f * h * (1 + detune)
        if ff > SR / 2 - 100: break
        s += a * np.sin(2 * np.pi * ff * t + rng.uniform(0, 6.28))
    e = np.exp(-t * decay)
    e[:int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
    return s * e * amp

def musicbox(f, dur=2.2, amp=0.16):
    n = int(dur * SR); t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * f * t) + 0.28 * np.sin(2 * np.pi * f * 2.01 * t) +
         0.10 * np.sin(2 * np.pi * f * 3.0 * t) + 0.05 * np.sin(2 * np.pi * f * 4.02 * t))
    e = np.exp(-t * 2.6)
    e[:int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR))
    return s * e * amp

def pad(freqs, dur, amp=0.12, attack=0.8, release=1.0, bright=0.35):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for d in (-0.004, 0.0, 0.005):
            ff = f * (1 + d)
            s += np.sin(2 * np.pi * ff * t + rng.uniform(0, 6.28))
            s += bright * np.sin(2 * np.pi * ff * 2 * t + rng.uniform(0, 6.28))
            s += bright * 0.4 * np.sin(2 * np.pi * ff * 3 * t + rng.uniform(0, 6.28))
    s /= (len(freqs) * 3 * 1.7)
    e = np.ones(n)
    ai = min(n, int(attack * SR)); ri = min(n, int(release * SR))
    e[:ai] = np.linspace(0, 1, ai) ** 1.4
    e[n - ri:] = np.linspace(1, 0, ri) ** 1.3
    return s * e * amp

def noise(dur, amp=0.1, lp=0.02, hp=0.0):
    n = int(dur * SR)
    x = rng.normal(0, 1, n)
    y = np.zeros(n); acc = 0.0
    for i in range(n):
        acc += lp * (x[i] - acc); y[i] = acc
    if hp > 0:
        y = y - np.convolve(y, np.ones(64) / 64, mode='same') * hp
    return y * amp

def tick(amp=0.20, bright=2400):
    n = int(0.05 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * bright * t) * np.exp(-t * 90)
    s += rng.normal(0, 0.4, n) * np.exp(-t * 200)
    return s * amp

def thud(amp=0.5):
    n = int(0.6 * SR); t = np.arange(n) / SR
    f = 92 * np.exp(-t * 9) + 44
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6)
    s += rng.normal(0, 0.25, n) * np.exp(-t * 60)
    return s * amp

def riser(dur, amp=0.16):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.normal(0, 1, n)
    y = np.zeros(n); acc = 0
    for i in range(n):
        a = 0.004 + 0.11 * (i / n)
        acc += a * (x[i] - acc); y[i] = acc
    e = (t / dur) ** 2.2
    return y * e * amp * 3

# ---------------- harmony ----------------
A2, E3, F3, G3, C3 = 110.0, 164.81, 174.61, 196.0, 130.81
A3, C4, E4, F4, G4, B3, D4 = 220.0, 261.63, 329.63, 349.23, 392.0, 246.94, 293.66
C5, D5, E5, F5, G5, A5, B5, C6, E6 = 523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1318.5

# S1 0-3.2 : drone + tick + rip
add(pad([A2, E3, A3], 3.4, amp=0.16, attack=0.4, release=0.5, bright=0.15), 0.0)
for i, tt in enumerate(np.arange(0.0, 3.2, 0.5)):
    add(tick(0.16 if i % 2 == 0 else 0.10, 2600 if i % 2 == 0 else 2000), tt, 0.9, pan=0.15)
add(noise(0.55, amp=0.30, lp=0.05), 0.85, 0.9, pan=-0.2)   # calendar rip
add(thud(0.35), 1.55, 0.8)
# S2 3.2-8.2 mechanical loop
for bar, root in enumerate([A2, F3, C3, G3, A2, F3]):
    t0 = 3.2 + bar * 0.85
    if t0 > 8.0: break
    for k in range(4):
        tt = t0 + k * 0.2125
        add(tone(root * 2, 0.16, amp=0.13, decay=9, harm=(1, 0.5, 0.3)), tt, 0.9, pan=(-0.25 if k % 2 else 0.25))
    add(pad([root, root * 1.5], 0.9, amp=0.07, attack=0.05, release=0.3, bright=0.2), t0)
for tt in np.arange(3.2, 8.2, 0.425):
    add(tick(0.07, 1800), tt, 0.7, pan=0.3)
# S3 8.2-13 quiet mystery
add(pad([F3, A3, C4, E4], 2.6, amp=0.13, attack=0.9, release=1.2, bright=0.3), 8.2)
add(pad([C3, G3, E4, B3], 2.6, amp=0.12, attack=0.9, release=1.2, bright=0.3), 10.8)
add(musicbox(F5, 2.6, 0.10), 9.4, 0.8, pan=0.2)
add(musicbox(A5, 2.8, 0.09), 11.0, 0.8, pan=-0.2)
add(tick(0.07, 1500), 12.4, 0.6)
# S4 13-18.6 searching
add(pad([C3, G3, D4, E4], 2.8, amp=0.13, attack=0.7, release=1.0), 13.0)
add(pad([G3, D4, B3, F4], 2.8, amp=0.13, attack=0.7, release=1.0), 15.6)
for i, tt in enumerate(np.arange(13.4, 18.4, 0.6)):
    add(musicbox([E5, G5, A5, G5, E5, D5, C5, D5][i % 8], 1.6, 0.075), tt, 0.7, pan=np.sin(i) * 0.3)
add(noise(0.35, amp=0.10, lp=0.15), 15.5, 0.6)  # drawer
# S5 18.6-24.6 open watch -> build
add(pad([A2, E3, C4, A3], 3.0, amp=0.16, attack=0.3, release=0.6), 18.6)
add(pad([F3, C4, A3, E4], 3.0, amp=0.16, attack=0.3, release=0.6), 21.4)
add(riser(2.6, 0.10), 22.0)
add(tick(0.18, 3000), 19.3, 1.0)
for i in range(10):  # slowing ticks
    add(tick(0.12 - i * 0.008, 2200), 19.6 + i * (0.42 + i * 0.055), 0.8, pan=0.1 * (i % 2 * 2 - 1))
for i, tt in enumerate(np.arange(20.2, 24.4, 0.42)):
    add(musicbox([E5, A5, C6, B5, A5, G5, E5, D5, E5, A5][i % 10], 1.8, 0.085), tt, 0.75, pan=np.sin(i * 1.7) * 0.35)
# S6 24.6-34 childhood, warm peak
chords6 = [(0.0, [F3, C4, A3, E4]), (2.4, [C3, G3, E4, B3]), (4.8, [G3, D4, B3, F4]), (7.2, [A2, E3, C4, G4])]
for off, ch in chords6:
    add(pad(ch, 2.7, amp=0.17, attack=0.6, release=0.9, bright=0.35), 24.6 + off)
add(pad([C3, G3, E4], 2.6, amp=0.10, attack=1.0, release=1.2), 32.2)
mel6 = [(0.4, C5), (0.85, E5), (1.3, G5), (1.9, A5), (2.7, G5), (3.2, E5), (3.7, D5), (4.2, C5),
        (5.3, E5), (5.75, G5), (6.2, A5), (7.0, C6), (8.2, B5), (8.7, G5), (9.2, E5)]
for off, f in mel6:
    add(musicbox(f, 2.6, 0.105), 24.6 + off, 0.85, pan=np.sin(off) * 0.3)
add(pad([C5, E5, G5], 3.0, amp=0.05, attack=1.6, release=1.4), 30.6)  # air
# S7 34-40 gentle return
add(pad([F3, C4, A3, E4], 2.4, amp=0.14, attack=0.5, release=0.8), 34.0)
add(pad([G3, D4, B3, F4], 2.4, amp=0.13, attack=0.5, release=0.8), 36.2)
add(pad([C3, G3, E4], 2.4, amp=0.12, attack=0.5, release=0.9), 38.0)
for off, f in [(0.6, A5), (1.1, G5), (1.6, E5), (2.3, D5), (3.0, E5), (3.6, G5), (4.3, E5)]:
    add(musicbox(f, 2.2, 0.085), 34.0 + off, 0.8, pan=-0.25)
# S8 40-45 restored, resolve
add(pad([C3, G3, E4, C4], 2.5, amp=0.15, attack=0.4, release=0.8), 40.0)
add(pad([F3, C4, A3, F4], 2.5, amp=0.15, attack=0.4, release=0.8), 42.2)
add(pad([G3, D4, B3, G4], 2.5, amp=0.14, attack=0.4, release=0.8), 43.3)
for off, f in [(0.5, C5), (0.9, E5), (1.3, G5), (1.9, C6)]:
    add(musicbox(f, 3.0, 0.10), 40.0 + off, 0.85, pan=0.15)
# S9 45-48 ledger + stamp
add(pad([C3, G3, E4, C4, G4], 3.0, amp=0.16, attack=0.3, release=1.2, bright=0.3), 45.0)
add(musicbox(C6, 3.0, 0.08), 45.3, 0.7)
add(thud(0.55), 46.92, 1.0)
add(tick(0.20, 3200), 46.92, 0.9)
for f in (C5, E5, G5, C6):
    add(musicbox(f, 3.2, 0.07), 47.05, 0.75, pan=rng.uniform(-0.3, 0.3))
add(pad([C4, G4, E5], 2.2, amp=0.09, attack=0.2, release=1.4), 46.9)

# ---------------- space ----------------
def reverb(x, mix=0.28):
    y = x.copy()
    for d, g in [(0.031, 0.30), (0.047, 0.26), (0.071, 0.22), (0.089, 0.18), (0.127, 0.14)]:
        di = int(d * SR)
        y[di:] += x[:-di] * g
    acc = 0; out = np.zeros_like(y)
    for i in range(len(y)):
        acc += 0.22 * (y[i] - acc); out[i] = acc
    return x * (1 - mix) + out * mix * 1.6

L = reverb(L); R = reverb(R)
# stereo widen + gentle shelf
L = L * 0.98 + np.concatenate(([0], R[:-1])) * 0.05
R = R * 0.98 + np.concatenate(([0], L[:-1])) * 0.05
# highpass DC
L -= np.convolve(L, np.ones(480) / 480, mode='same')
R -= np.convolve(R, np.ones(480) / 480, mode='same')
# soft limit + normalize
def soft(x, k=1.0):
    return np.tanh(x * k) / k
pk = max(np.abs(L).max(), np.abs(R).max())
L = soft(L * (0.8 / pk), 1.1); R = soft(R * (0.8 / pk), 1.1)
pk = max(np.abs(L).max(), np.abs(R).max())
L *= 0.72 / pk; R *= 0.72 / pk
st = np.stack([L, R], axis=1)
st = np.clip(st, -1, 1)
data = (st * 32767).astype(np.int16)
with wave.open('/workspace/ep01_film/score_raw.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(data.tobytes())
print('raw score written', DUR, 's')
