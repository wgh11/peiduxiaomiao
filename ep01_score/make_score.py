#!/usr/bin/env python3
"""午夜失物招领处 EP01 — 48s score.

毛毡钢琴 + 音乐盒 + 暖垫 + 低音提琴 + 环境音效。
按分镜时间点写作：0 / 2.2 / 4 / 10 / 16 / 23 / 33 / 41 / 45 / 48。
"""
import math
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
DUR = 48.0
N = int(SR * DUR)
rng = np.random.default_rng(20261130)
OUT = Path(__file__).resolve().parent

NOTE = {
    "A1": 55.00, "E2": 82.41, "F2": 87.31, "A2": 110.00, "C3": 130.81,
    "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00,
    "B3": 246.94, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23,
    "G4": 392.00, "A4": 440.00, "B4": 493.88, "C5": 523.25, "D5": 587.33,
    "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77,
    "C6": 1046.50, "E6": 1318.51, "A6": 1760.00, "B6": 1975.53,
}


# ---------------------------------------------------------------- utilities
def norm(x):
    m = np.max(np.abs(x))
    return x / m if m > 1e-9 else x


def fade_tail(x, ms=80):
    n = int(ms * SR / 1000)
    if n > 0 and len(x) > n:
        x = x.copy()
        x[-n:] *= np.linspace(1.0, 0.0, n)
    return x


def fade_head(x, ms=3):
    n = int(ms * SR / 1000)
    if n > 0 and len(x) > n:
        x = x.copy()
        x[:n] *= np.linspace(0.0, 1.0, n)
    return x


def _sos(kind, fc, order=2):
    fc = max(20.0, min(float(fc), SR * 0.49))
    return butter(order, fc / (SR / 2), kind, output="sos")


def lp(x, fc, order=2):
    return sosfilt(_sos("low", fc, order), x)


def hp(x, fc, order=2):
    return sosfilt(_sos("high", fc, order), x)


def bp(x, fc, order=2):
    lo = max(20.0, fc * 0.55)
    hi = min(SR * 0.49, fc * 1.80)
    sos = butter(order, [lo / (SR / 2), hi / (SR / 2)], "band", output="sos")
    return sosfilt(sos, x)


def add(bus, sig, t0, gain=1.0, pan=0.0):
    i = int(round(t0 * SR))
    if i >= N or len(sig) == 0:
        return
    if sig.ndim == 1:
        a = (pan + 1.0) * math.pi / 4.0
        st = np.stack([sig * math.cos(a) * math.sqrt(2),
                       sig * math.sin(a) * math.sqrt(2)], axis=1)
    else:
        st = sig
    if i < 0:
        st = st[-i:]
        i = 0
    n = min(len(st), N - i)
    bus[i:i + n] += st[:n] * gain


# ---------------------------------------------------------------- instruments
def piano(freq, dur=3.0, vel=0.55):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    B = 0.00035
    for det in (-0.0011, 0.0, 0.0011):
        for h in range(1, 14):
            fh = freq * h * math.sqrt(1.0 + B * h * h) * (1.0 + det)
            if fh > 11000.0:
                break
            amp = (1.0 / h ** 1.35) * np.exp(-t * (0.22 + h * 0.30))
            out += amp * np.sin(2 * math.pi * fh * t + rng.uniform(0, 2 * math.pi))
    hammer = rng.normal(0, 1, len(t)) * np.exp(-t * 110)
    out += 0.045 * hp(hammer, 1200)
    out *= 1.0 - np.exp(-t / 0.007)
    tau = max(0.28, min(1.15, 2.6 * (220.0 / max(freq, 40)) ** 0.3 / 6.9))
    out *= np.exp(-t / tau)
    out = lp(out, 1500 + 2000 * vel)
    return fade_tail(norm(out), 90)


def music_box(freq, dur=3.0, vel=0.6):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for h, a, d in ((1.0, 1.0, 1.0), (2.76, 0.42, 1.6),
                    (5.40, 0.18, 2.3), (8.93, 0.08, 3.0)):
        out += a * np.sin(2 * math.pi * freq * h * t
                          + rng.uniform(0, 2 * math.pi)) * np.exp(-t * d)
    click = rng.normal(0, 1, len(t)) * np.exp(-t * 350)
    out += 0.04 * hp(click, 2000)
    out *= 1.0 - np.exp(-t / 0.0018)
    out = hp(out, 350)
    return fade_tail(norm(out), 80)


def pad(freqs, dur, attack=1.2, release=1.5, cutoff=1100):
    t = np.arange(int(dur * SR)) / SR
    env = np.clip(t / attack, 0, 1) * np.clip((dur - t) / release, 0, 1)
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    for f in freqs:
        for det, pan in ((-0.0028, -0.65), (0.0028, 0.65), (0.0, 0.0)):
            ph = rng.uniform(0, 2 * math.pi)
            mod = 1.0 + 0.0012 * np.sin(2 * math.pi * 0.12 * t + ph)
            s = np.sin(2 * math.pi * f * (1 + det) * mod * t + ph)
            s += 0.32 * np.sin(2 * math.pi * 2 * f * (1 + det) * mod * t + ph * 1.7)
            s += 0.10 * np.sin(2 * math.pi * 3 * f * (1 + det) * mod * t + ph * 2.3)
            a = (pan + 1.0) * math.pi / 4.0
            left += s * math.cos(a)
            right += s * math.sin(a)
    st = np.stack([lp(left, cutoff), lp(right, cutoff)], axis=1)
    return norm(st) * env[:, None]


def cello(freq, dur, attack=0.7, release=1.0):
    t = np.arange(int(dur * SR)) / SR
    ph = rng.uniform(0, 2 * math.pi)
    vib = 1.0 + 0.0028 * np.sin(2 * math.pi * 4.6 * t + ph) * np.clip(t / 1.2, 0, 1)
    out = np.zeros_like(t)
    for h in range(1, 11):
        out += (1.0 / h) * np.sin(2 * math.pi * freq * h * vib * t + h * 0.3)
    env = np.clip(t / attack, 0, 1) * np.clip((dur - t) / release, 0, 1)
    out = lp(out, 1300) * env
    return fade_tail(norm(out), 120)


def bell(freq, dur=1.8):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for h, a, d in ((1.0, 1.0, 0.8), (2.01, 0.45, 1.3), (2.76, 0.30, 1.7),
                    (4.07, 0.20, 2.2), (5.43, 0.12, 2.8)):
        out += a * np.sin(2 * math.pi * freq * h * t
                          + rng.uniform(0, 2 * math.pi)) * np.exp(-t * d)
    out *= 1.0 - np.exp(-t / 0.002)
    return fade_tail(norm(out), 120)


def drone(dur, freqs, attack=0.8, release=0.5, cutoff=300):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for f in freqs:
        out += np.sin(2 * math.pi * f * t + rng.uniform(0, 2 * math.pi))
        out += 0.25 * np.sin(2 * math.pi * 2 * f * t + rng.uniform(0, 2 * math.pi))
    out = lp(out, cutoff)
    env = np.clip(t / attack, 0, 1) * np.clip((dur - t) / release, 0, 1)
    return fade_tail(norm(out) * env, 120)


def tick(bright=1.0, dur=0.09):
    t = np.arange(int(dur * SR)) / SR
    n = rng.normal(0, 1, len(t))
    body = bp(n, 1900 * bright, 3) * np.exp(-t * 70)
    ping = np.sin(2 * math.pi * 2400 * bright * t) * np.exp(-t * 45)
    return fade_tail(fade_head(norm(body * 0.8 + ping * 0.45), 1.5), 20)


# ---------------------------------------------------------------- sfx
def rain_bed(dur):
    n = int(dur * SR)
    x = rng.normal(0, 1, (n, 2))
    t = np.arange(n) / SR
    env = np.clip(t / 0.35, 0, 1) * np.clip((dur - t) / 0.6, 0, 1)
    for ch in range(2):
        s = hp(lp(x[:, ch], 7000), 400)
        s *= 0.8 + 0.2 * np.sin(2 * math.pi * (0.05 + 0.013 * ch) * t + ch * 1.7)
        x[:, ch] = s
    return norm(x) * env[:, None]


def paper_tear(dur=0.32):
    t = np.arange(int(dur * SR)) / SR
    n = rng.normal(0, 1, len(t))
    spikes = (rng.random(len(t)) < 0.035).astype(float)
    env = np.convolve(spikes, np.exp(-np.arange(120) / 25), mode="same")
    out = bp(n, 2800, 2) * (env / max(env.max(), 1e-9)) * (1 - np.exp(-t / 0.004))
    return fade_tail(fade_head(norm(out), 4), 30)


def drawer(dur=0.6):
    t = np.arange(int(dur * SR)) / SR
    n = rng.normal(0, 1, len(t))
    fric = bp(n, 650, 2) * (0.55 + 0.45 * np.abs(np.sin(2 * math.pi * 38 * t)))
    env = np.clip(t / 0.04, 0, 1) * np.clip((dur - t) / 0.12, 0, 1)
    thud = np.sin(2 * math.pi * 85 * t) * np.exp(-np.maximum(t - 0.42, 0) * 60) * (t > 0.42)
    return fade_tail(norm(fric * env + 0.5 * thud), 40)


def wallet_slide(dur=0.35):
    t = np.arange(int(dur * SR)) / SR
    n = rng.normal(0, 1, len(t))
    out = bp(n, 900, 2) * np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)
    return fade_tail(norm(out), 30)


def whoosh(dur=0.9):
    t = np.arange(int(dur * SR)) / SR
    n = rng.normal(0, 1, len(t))
    mix = bp(n, 500, 2) * (1 - t / dur) + bp(n, 1800, 2) * (t / dur)
    env = np.exp(-((t - dur * 0.45) / (dur * 0.22)) ** 2)
    return fade_tail(norm(mix * env), 40)


def heartbeat(dur=0.5):
    t = np.arange(int(dur * SR)) / SR
    out = np.sin(2 * math.pi * (58 - 18 * t / dur) * t) * np.exp(-t * 16)
    t2 = np.maximum(t - 0.16, 0)
    out += 0.7 * np.sin(2 * math.pi * 52 * t2) * np.exp(-t2 * 18) * (t > 0.16)
    return fade_tail(lp(norm(out), 120), 40)


def riser(dur=1.8):
    t = np.arange(int(dur * SR)) / SR
    n = rng.normal(0, 1, len(t))
    out = np.zeros_like(t)
    for f, w in ((300, 0.2), (600, 0.25), (1200, 0.25), (2400, 0.2), (4000, 0.1)):
        wgt = np.clip((t / dur - (f / 5000.0) * 0.6) / 0.4, 0, 1)
        out += bp(n, f, 2) * w * wgt
    f0, f1 = 220.0, 880.0
    out += 0.15 * np.sin(2 * math.pi * (f0 * t + (f1 - f0) * t ** 2 / (2 * dur))) * (t / dur) ** 2
    out *= (t / dur) ** 1.5
    return fade_tail(norm(out), 30)


def pen_scratch(dur=2.0):
    out = np.zeros(int(dur * SR))
    t0 = 0.0
    while t0 < dur:
        d = rng.uniform(0.05, 0.12)
        tt = np.arange(int(d * SR)) / SR
        s = fade_head(hp(rng.normal(0, 1, len(tt)), 1800) * np.exp(-tt * 35), 2)
        i = int(t0 * SR)
        n = min(len(s), len(out) - i)
        if n > 0:
            out[i:i + n] += s[:n]
        t0 += rng.uniform(0.12, 0.30)
    return fade_tail(norm(out), 30)


def page_turn(dur=0.3):
    t = np.arange(int(dur * SR)) / SR
    n = rng.normal(0, 1, len(t))
    out = bp(n, 1500, 2) * (0.5 + 0.5 * np.sin(2 * math.pi * 11 * t)) * np.exp(-t * 9)
    return fade_tail(fade_head(norm(out), 4), 30)


def stamp():
    t = np.arange(int(0.3 * SR)) / SR
    thud = np.sin(2 * math.pi * 70 * t) * np.exp(-t * 18)
    click = hp(rng.normal(0, 1, len(t)), 1500) * np.exp(-t * 120)
    return fade_tail(fade_head(norm(thud * 0.8 + click * 0.2), 4), 40)


def insects(t0, t1, bus):
    t = t0
    while t < t1:
        f = rng.uniform(3500, 5200)
        d = rng.uniform(0.03, 0.08)
        tt = np.arange(int(d * SR)) / SR
        chirp = np.sin(2 * math.pi * f * tt) * np.exp(-tt * 60)
        chirp *= 0.5 + 0.5 * np.sin(2 * math.pi * 25 * tt)
        add(bus, chirp, t, rng.uniform(0.008, 0.018), rng.uniform(-0.8, 0.8))
        t += rng.uniform(0.25, 0.9)


def room_tone():
    x = rng.normal(0, 1, (N, 2))
    x[:, 0] = lp(x[:, 0], 420)
    x[:, 1] = lp(x[:, 1], 420)
    x = norm(x)
    env = np.ones(N)
    env[: int(0.4 * SR)] = np.linspace(0, 1, int(0.4 * SR))
    env[int(47.6 * SR):] = np.linspace(1, 0, N - int(47.6 * SR))
    return x * env[:, None]


# ---------------------------------------------------------------- reverb
def make_ir(dur=2.2, decay=0.6):
    n = int(dur * SR)
    t = np.arange(n) / SR
    ir = rng.normal(0, 1, (n, 2)) * np.exp(-t / decay)[:, None]
    ir = np.stack([lp(ir[:, 0], 5200), lp(ir[:, 1], 5200)], axis=1)
    ir[: int(0.008 * SR)] *= np.linspace(0, 1, int(0.008 * SR))[:, None]
    ir /= np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True))
    return ir


def apply_reverb(x, ir, wet=0.25):
    y = np.stack([fftconvolve(x[:, 0], ir[:, 0])[:N],
                  fftconvolve(x[:, 1], ir[:, 1])[:N]], axis=1)
    return x * (1 - wet) + y * wet


# ---------------------------------------------------------------- score
def build():
    music = np.zeros((N, 2))
    sfx = np.zeros((N, 2))

    # ---- 0.0–2.2 巨钟 / 奔跑
    add(music, drone(2.45, [NOTE["A1"], NOTE["E2"]], attack=0.5, release=0.25, cutoff=240),
        0.0, 0.070)
    add(sfx, tick(1.0), 0.20, 0.09, 0.00)
    add(sfx, tick(0.78), 1.20, 0.075, 0.05)
    add(sfx, tick(1.0), 2.20, 0.085, 0.00)
    add(music, piano(NOTE["A3"], 3.2, 0.45), 0.25, 0.20, -0.10)
    add(music, piano(NOTE["E4"], 2.8, 0.40), 1.40, 0.15, 0.12)

    # ---- 2.2–4.0 撕掉的星期日
    add(music, piano(NOTE["A2"], 5.0, 0.50), 2.30, 0.13, 0.0)
    add(sfx, paper_tear(), 2.42, 0.19, -0.15)
    add(sfx, paper_tear(), 2.60, 0.13, 0.20)
    add(music, music_box(NOTE["C6"], 3.2, 0.35), 3.55, 0.030, 0.25)

    # ---- 3.9–10.4 雨夜街道
    add(sfx, rain_bed(6.5), 3.90, 0.060, 0.0)
    add(music, drone(6.2, [NOTE["A1"], NOTE["E2"]], attack=1.2, release=1.0, cutoff=220),
        4.00, 0.035)
    for name, t0, dur, vel, gain, pan in (
        ("A4", 4.70, 3.6, 0.50, 0.26, -0.15),
        ("C5", 5.20, 3.6, 0.46, 0.22, 0.10),
        ("E5", 5.80, 4.2, 0.50, 0.24, 0.00),
        ("D5", 6.50, 3.4, 0.43, 0.21, 0.14),
        ("C5", 7.20, 3.4, 0.40, 0.19, -0.05),
        ("A4", 8.40, 2.8, 0.38, 0.16, -0.10),
        ("C5", 9.10, 3.0, 0.38, 0.16, 0.08),
    ):
        add(music, piano(NOTE[name], dur, vel), t0, gain, pan)
    add(sfx, bell(NOTE["E6"], 1.8), 7.15, 0.10, -0.25)
    add(sfx, bell(NOTE["B6"], 1.6), 7.30, 0.065, 0.30)
    add(sfx, tick(0.8), 8.90, 0.04, 0.05)

    # ---- 10.0–16.0 店内
    add(music, pad([NOTE["C3"], NOTE["G3"], NOTE["C4"], NOTE["E4"]], 6.4,
                   attack=1.4, release=0.9, cutoff=1050), 10.0, 0.075)
    arp = (
        ("C4", 10.60), ("E4", 11.00), ("G4", 11.40), ("E4", 11.85),
        ("A3", 12.40), ("C4", 12.80), ("E4", 13.20), ("C4", 13.65),
        ("F3", 14.05), ("A3", 14.45), ("C4", 14.85), ("A3", 15.25),
        ("G3", 15.60), ("B3", 15.90), ("D4", 16.20), ("B3", 16.50),
    )
    for name, t0 in arp:
        add(music, piano(NOTE[name], 2.6, 0.50), t0, 0.120, rng.uniform(-0.18, 0.18))
    add(sfx, drawer(), 12.35, 0.15, 0.10)
    add(sfx, music_box(NOTE["E6"], 2.0, 0.4), 15.05, 0.06, -0.10)
    for t0 in (10.5, 11.5, 12.5, 13.5, 14.5, 15.5):
        add(sfx, tick(0.85), t0, 0.042, 0.0)

    # ---- 16.0–22.4 怀表倒转
    add(music, pad([NOTE["A2"], NOTE["E3"], NOTE["C4"]], 6.5,
                   attack=0.5, release=0.25, cutoff=720), 16.0, 0.10)
    for k, (name, t0) in enumerate((("A4", 16.30), ("C5", 16.90), ("E5", 17.50),
                                    ("D5", 18.20), ("C5", 18.90), ("A4", 19.70))):
        s = piano(NOTE[name], 2.8, 0.48)[::-1]
        add(music, fade_tail(s, 120), t0, 0.14 + 0.012 * k, 0.0)
    t0, step = 16.0, 0.92
    while t0 < 21.30:
        add(sfx, tick(1.0), t0, 0.075, 0.0)
        t0 += step
        step = max(0.34, step - 0.042)
    for t0 in (21.55, 21.82, 22.06, 22.25):
        add(sfx, tick(1.0, 0.12)[::-1], t0, 0.06, 0.0)
    for t0 in (17.60, 19.00, 20.30):
        add(sfx, heartbeat(), t0, 0.11, 0.0)
    add(sfx, riser(1.8), 20.50, 0.13, 0.0)
    add(sfx, tick(0.7, 0.18), 22.34, 0.10, 0.0)
    add(sfx, bell(NOTE["E6"], 2.6)[::-1], 22.10, 0.045, 0.15)

    # ---- 22.6–33.0 童年
    insects(22.6, 33.0, sfx)
    add(music, pad([NOTE["C3"], NOTE["G3"], NOTE["E4"]], 4.6,
                   attack=1.6, release=1.2, cutoff=1400), 23.0, 0.075)
    add(music, cello(NOTE["C3"], 5.0), 23.2, 0.055)
    add(music, pad([NOTE["F3"], NOTE["C4"], NOTE["A4"]], 3.9,
                   attack=1.4, release=1.4, cutoff=1300), 27.2, 0.070)
    add(music, pad([NOTE["C3"], NOTE["G3"], NOTE["E4"]], 2.9,
                   attack=1.2, release=1.6, cutoff=1300), 30.4, 0.060)
    melody = (
        ("C5", 23.40), ("E5", 23.95), ("G5", 24.50), ("F5", 25.10), ("E5", 25.70),
        ("D5", 26.60), ("F5", 27.15), ("A5", 27.70), ("G5", 28.30), ("F5", 28.90),
        ("C5", 29.80), ("E5", 30.40), ("G5", 31.00), ("E5", 31.60), ("C5", 32.20),
    )
    for name, t0 in melody:
        add(music, music_box(NOTE[name], 3.4, 0.55), t0,
            0.135 if t0 < 29.5 else 0.105, rng.uniform(-0.22, 0.22))
    add(sfx, whoosh(), 27.30, 0.10, -0.10)

    # ---- 32.8–41.0 回到店内
    add(music, pad([NOTE["A2"], NOTE["E3"], NOTE["C4"]], 8.4,
                   attack=1.6, release=1.6, cutoff=900), 32.8, 0.080)
    for name, t0 in (("A3", 33.20), ("C4", 34.00), ("E4", 34.80),
                     ("D4", 35.90), ("C4", 36.80)):
        add(music, piano(NOTE[name], 3.4, 0.46), t0, 0.17, rng.uniform(-0.1, 0.1))
    add(music, cello(NOTE["A2"], 4.4), 33.0, 0.070)
    add(music, cello(NOTE["E2"], 3.6), 37.30, 0.048)
    add(music, piano(NOTE["E4"], 3.0, 0.40), 39.70, 0.12, 0.10)
    add(music, piano(NOTE["A3"], 3.4, 0.40), 40.55, 0.11, -0.10)
    add(sfx, tick(0.9, 0.1), 38.05, 0.05, 0.05)
    add(sfx, music_box(NOTE["A5"], 1.8, 0.35), 38.10, 0.035, 0.0)
    add(sfx, wallet_slide(), 39.00, 0.075, -0.15)

    # ---- 41.0–45.0 登记册
    add(sfx, pen_scratch(2.0), 41.20, 0.10, -0.10)
    add(sfx, page_turn(), 43.30, 0.10, 0.15)
    add(sfx, stamp(), 43.65, 0.18, 0.0)
    add(music, music_box(NOTE["C6"], 2.8, 0.35), 44.00, 0.090, 0.20)
    for t0 in (41.5, 42.5, 43.5, 44.5):
        add(sfx, tick(0.8), t0, 0.035, 0.0)

    # ---- 45.0–48.0 片名
    for k, name in enumerate(("A2", "E3", "A3", "C4", "E4")):
        add(music, piano(NOTE[name], 4.0, 0.48), 45.10 + k * 0.09, 0.12, -0.12 + 0.06 * k)
    add(music, music_box(NOTE["A5"], 3.0, 0.35), 45.90, 0.045, 0.18)
    add(music, pad([NOTE["A2"], NOTE["E3"], NOTE["A3"], NOTE["C4"]], 3.0,
                   attack=0.9, release=2.0, cutoff=1200), 45.0, 0.060)

    return music, sfx


def soft_limit(x, ceiling=0.89):
    knee = 0.80 * ceiling
    ax = np.abs(x)
    over = ax > knee
    y = x.copy()
    y[over] = np.sign(x[over]) * (knee + (ceiling - knee)
                                  * np.tanh((ax[over] - knee) / (ceiling - knee)))
    return y


def measure(path):
    p = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path),
         "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True)
    txt = p.stderr
    i = re.findall(r"I:\s*(-?\d+\.\d+) LUFS", txt)
    peak = re.findall(r"Peak:\s*(-?\d+\.\d+) dBFS", txt)
    return (float(i[-1]) if i else float("nan"),
            float(peak[-1]) if peak else float("nan"))


def main():
    print("building score ...", flush=True)
    music, sfx = build()
    ir = make_ir()
    music = apply_reverb(music, ir, 0.26)
    sfx = apply_reverb(sfx, ir, 0.10)
    room = room_tone()
    mix = music + sfx + room * 0.006

    # master: dc / bass mono / fades
    mix -= mix.mean(axis=0)
    for ch in range(2):
        mix[:, ch] = hp(mix[:, ch], 24)
    mid = (mix[:, 0] + mix[:, 1]) / 2
    low = lp(mid, 120)
    mix[:, 0] = mix[:, 0] - lp(mix[:, 0], 120) + low
    mix[:, 1] = mix[:, 1] - lp(mix[:, 1], 120) + low

    n_in = int(0.04 * SR)
    mix[:n_in] *= np.linspace(0, 1, n_in)[:, None]
    n_out = N - int(47.2 * SR)
    mix[int(47.2 * SR):] *= np.linspace(1, 0, n_out)[:, None] ** 1.4

    mix = norm(mix) * 0.70
    raw = OUT / "score_raw.wav"
    wavfile.write(raw, SR, mix.astype(np.float32))

    gain = 0.0
    tmp = OUT / "score_tmp.wav"
    for _ in range(3):
        y = soft_limit(mix * (10 ** (gain / 20.0)))
        wavfile.write(tmp, SR, y.astype(np.float32))
        lufs, peak = measure(tmp)
        print(f"  pass gain={gain:+.2f} dB -> {lufs:.2f} LUFS, peak {peak:.2f} dBFS")
        if abs(lufs - (-17.0)) < 0.25:
            break
        gain += (-17.0 - lufs)

    final_f = OUT / "score_f32.wav"
    y = soft_limit(mix * (10 ** (gain / 20.0)))
    wavfile.write(final_f, SR, y.astype(np.float32))
    final = OUT / "score.wav"
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                    "-i", str(final_f), "-c:a", "pcm_s24le", str(final)],
                   check=True)

    lufs, peak = measure(final)
    dur = float(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", str(final)],
        capture_output=True, text=True).stdout.strip())
    print(f"\nfinal: {final}")
    print(f"  duration {dur:.3f}s | {lufs:.2f} LUFS | true peak {peak:.2f} dBFS")

    # section RMS for a quick sanity check
    y = y[:N]
    print("  section RMS (dBFS):")
    for a, b, label in ((0, 2.2, "clock"), (2.2, 4, "calendar"), (4, 10, "street"),
                        (10, 16, "shop"), (16, 22.4, "time-reverse"), (22.6, 33, "childhood"),
                        (33, 41, "return"), (41, 45, "ledger"), (45, 48, "title")):
        seg = y[int(a * SR):int(b * SR)]
        rms = np.sqrt(np.mean(seg ** 2) + 1e-12)
        print(f"    {label:12s} {20 * np.log10(rms):7.2f}")

    for p in (raw, tmp, final_f):
        if p.exists():
            p.unlink()


if __name__ == "__main__":
    main()
