#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
《午夜失物招领处 EP01 · 找不到的星期天》
48 秒竖屏短片配乐生成器（确定性、离线）

输出: score.wav  48000 Hz / 立体声 / 16-bit PCM / 48.000 s
运行: python3 make_score.py

设计:
  D 小调 (副歌段落借 F 大调色彩), 3/4, ~72 BPM
  毛毡钢琴 / 音乐盒 / 暖垫 / 低音提琴 + 雨、摆钟、抽屉、纸、门铃、盖章等音效
  全部由 numpy 加法合成 + scipy 滤波, 混响为合成指数衰减噪声 IR 卷积
"""

import math
import os

import numpy as np
from scipy import signal
from scipy.io import wavfile

# ---------------------------------------------------------------- 基本参数
SR = 48000
DUR = 48.0
N = int(round(SR * DUR))                      # 2304000
SEED = 20260211
TARGET_LUFS = -17.0
OUT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "score.wav")

rng = np.random.default_rng(SEED)

# ---------------------------------------------------------------- 工具函数
def mtof(m):
    return 440.0 * 2.0 ** ((m - 69.0) / 12.0)


def tt(dur):
    return np.arange(int(round(dur * SR)), dtype=np.float64) / SR


def _nyq(fc):
    return float(min(fc, 0.49 * SR))


def lp(x, fc, order=2):
    b, a = signal.butter(order, _nyq(fc) / (SR / 2.0), btype="low")
    return signal.lfilter(b, a, x)


def hp(x, fc, order=2):
    b, a = signal.butter(order, max(fc, 20.0) / (SR / 2.0), btype="high")
    return signal.lfilter(b, a, x)


def bp(x, lo, hi, order=2):
    """带通: 归一化频率必须传数组 [lo/(SR/2), hi/(SR/2)]"""
    lo_n = max(lo, 15.0) / (SR / 2.0)
    hi_n = min(hi, 0.49 * SR) / (SR / 2.0)
    if hi_n <= lo_n + 1e-4:
        hi_n = min(lo_n + 1e-3, 0.99)
    b, a = signal.butter(order, [lo_n, hi_n], btype="band")
    return signal.lfilter(b, a, x)


def release_taper(n, rel):
    env = np.ones(n)
    r = min(int(rel * SR), n)
    if r > 1:
        env[n - r:] *= 0.5 * (1.0 + np.cos(np.linspace(0.0, np.pi, r)))
    return env


# ---------------------------------------------------------------- 总线
dryL = np.zeros(N)
dryR = np.zeros(N)
sendL = np.zeros(N)
sendR = np.zeros(N)


def _pan_gains(pan):
    pan = float(np.clip(pan, 0.0, 1.0))
    th = pan * (math.pi / 2.0)
    return math.cos(th), math.sin(th)


def place(sig, t, gain=1.0, pan=0.5, send=0.25):
    """单声道事件混入总线"""
    if sig is None or len(sig) == 0:
        return
    start = int(round(t * SR))
    n = len(sig)
    if start >= N:
        return
    if start < 0:
        sig = sig[-start:]
        n = len(sig)
        start = 0
    end = min(N, start + n)
    m = end - start
    if m <= 0:
        return
    gl, gr = _pan_gains(pan)
    seg = sig[:m] * gain
    dryL[start:end] += seg * gl
    dryR[start:end] += seg * gr
    if send > 0.0:
        sendL[start:end] += seg * gl * send
        sendR[start:end] += seg * gr * send


def place_stereo(sig2, t, gain=1.0, send=0.25):
    """立体声事件 (n,2) 混入总线"""
    if sig2 is None or len(sig2) == 0:
        return
    start = int(round(t * SR))
    n = len(sig2)
    if start >= N:
        return
    if start < 0:
        sig2 = sig2[-start:]
        n = len(sig2)
        start = 0
    end = min(N, start + n)
    m = end - start
    if m <= 0:
        return
    dryL[start:end] += sig2[:m, 0] * gain
    dryR[start:end] += sig2[:m, 1] * gain
    if send > 0.0:
        sendL[start:end] += sig2[:m, 0] * gain * send
        sendR[start:end] += sig2[:m, 1] * gain * send


# ---------------------------------------------------------------- 合成器
def piano(f0, dur, vel=0.4, bright=1.0, pedal=1.0):
    """毛毡钢琴: 低通、轻微失谐、踏板尾音"""
    n = max(int(dur * SR), int(0.05 * SR))
    t = np.arange(n) / SR
    base_tau = float(np.clip(2.2 * (220.0 / f0) ** 0.40, 0.8, 4.2))
    sig = np.zeros(n)
    B = 0.0004
    partials = (1.0, 0.50, 0.28, 0.16, 0.09, 0.05, 0.028)
    for k, amp in enumerate(partials, start=1):
        f = f0 * k * math.sqrt(1.0 + B * k * k)
        if f >= 0.45 * SR:
            break
        a = amp * (bright ** (k - 1))
        tau = base_tau / (1.0 + 0.42 * (k - 1))
        env = (1.0 - np.exp(-t / 0.006)) * np.exp(-t / tau)
        ph = (1.7 * k) % (2.0 * np.pi)
        sig += a * env * (np.sin(2 * np.pi * f * t + ph)
                          + 0.42 * np.sin(2 * np.pi * f * 1.0008 * t + ph + 0.6))
    # 踏板共鸣
    tail = (1.0 - np.exp(-t / 0.02)) * np.exp(-t / (base_tau * 1.8))
    sig += 0.12 * pedal * tail * np.sin(2 * np.pi * f0 * 0.999 * t)
    # 极轻的槌头噪声
    hammer = rng.standard_normal(n) * np.exp(-t / 0.0035) * 0.025
    sig += lp(hammer, 3200)
    sig = lp(sig, 2000.0 + 1400.0 * max(0.0, bright - 0.5))
    sig *= release_taper(n, 0.16)
    return sig * vel * 0.42


def musicbox(f0, dur, vel=0.35):
    """音乐盒: 正弦 + 少量非谐泛音 + 快速衰减"""
    n = max(int(dur * SR), int(0.05 * SR))
    t = np.arange(n) / SR
    base_tau = float(np.clip(0.80 * (660.0 / f0) ** 0.32, 0.32, 1.5))
    ratios = (1.0, 2.0, 3.01, 4.18, 5.43, 6.79, 8.12)
    amps = (1.0, 0.42, 0.26, 0.16, 0.10, 0.06, 0.035)
    sig = np.zeros(n)
    for i, (r, a) in enumerate(zip(ratios, amps)):
        f = f0 * r
        if f >= 0.46 * SR:
            break
        tau = base_tau / (1.0 + 0.50 * (r - 1.0) ** 0.7)
        env = (1.0 - np.exp(-t / 0.0015)) * np.exp(-t / tau)
        ph = (2.3 * i) % (2.0 * np.pi)
        sig += a * env * np.sin(2 * np.pi * f * t + ph)
    strike = bp(rng.standard_normal(n), 5000, 15000) * np.exp(-t / 0.004) * 0.05
    sig += strike
    sig = lp(sig, 12500)
    sig *= release_taper(n, 0.08)
    return sig * vel * 0.45


def pad(freqs, dur, attack=1.2, release=1.4, bright=1.0, lfo=0.06):
    """暖垫: 多正弦微失谐、慢起伏、宽立体声"""
    n = max(int(dur * SR), int(0.1 * SR))
    t = np.arange(n) / SR
    env = np.ones(n)
    a = max(1, min(int(attack * SR), n // 3))
    env[:a] = np.sin(np.linspace(0.0, np.pi / 2.0, a)) ** 2
    r = max(1, min(int(release * SR), n // 3))
    env[n - r:] *= np.cos(np.linspace(0.0, np.pi / 2.0, r)) ** 2
    L = np.zeros(n)
    R = np.zeros(n)
    m = float(max(len(freqs), 1))
    for i, f in enumerate(freqs):
        for k, amp in ((1, 1.0), (2, 0.30 * bright), (3, 0.10 * bright)):
            fk = f * k
            if fk > 0.42 * SR:
                continue
            ph = 0.7 * i + 1.3 * k
            lfo_l = 0.80 + 0.20 * np.sin(2 * np.pi * (lfo + 0.013 * i) * t + ph)
            L += amp * lfo_l * (np.sin(2 * np.pi * fk * 1.0016 * t + ph)
                                + 0.5 * np.sin(2 * np.pi * fk * 0.9988 * t + ph + 1.2))
            R += amp * lfo_l * (np.sin(2 * np.pi * fk * 0.9984 * t + ph + 0.8)
                                + 0.5 * np.sin(2 * np.pi * fk * 1.0022 * t + ph + 2.0))
    L = lp(L, 1200.0 * bright)
    R = lp(R, 1200.0 * bright)
    sig = np.column_stack([L, R]) * env[:, None] * (0.55 / m)
    return sig


def arco(f0, dur, vel=0.5):
    """低音提琴 arco: 正弦 + 二次谐波, 慢起音"""
    n = max(int(dur * SR), int(0.1 * SR))
    t = np.arange(n) / SR
    vib = np.clip((t - 0.5) / 1.0, 0.0, 1.0)
    phase = 2 * np.pi * f0 * t + 1.2 * vib * np.sin(2 * np.pi * 4.3 * t)
    sig = np.sin(phase) + 0.30 * np.sin(2 * phase) + 0.10 * np.sin(3 * phase)
    env = np.ones(n)
    a = max(1, min(int(0.4 * SR), n // 3))
    env[:a] = np.sin(np.linspace(0.0, np.pi / 2.0, a)) ** 2
    r = max(1, min(int(0.8 * SR), n // 3))
    env[n - r:] *= np.cos(np.linspace(0.0, np.pi / 2.0, r)) ** 2
    sig = lp(sig, 650) * env
    return sig * vel * 0.55


def bell(f0, dur, vel=0.8, bright=1.0):
    """低音钟声"""
    n = max(int(dur * SR), int(0.2 * SR))
    t = np.arange(n) / SR
    ratios = (1.0, 2.0, 2.76, 5.40, 8.93, 13.34)
    amps = (1.0, 0.55, 0.30, 0.14, 0.07, 0.035)
    base_tau = float(np.clip(5.0 * (73.4 / f0) ** 0.25, 1.5, 7.5))
    sig = np.zeros(n)
    for i, (r, a) in enumerate(zip(ratios, amps)):
        f = f0 * r
        if f >= 0.45 * SR:
            break
        tau = base_tau / (1.0 + 0.35 * i)
        env = (1.0 - np.exp(-t / 0.005)) * np.exp(-t / tau)
        sig += a * env * np.sin(2 * np.pi * f * t + (1.1 * i) % (2 * np.pi))
    strike = lp(rng.standard_normal(n), 1800) * np.exp(-t / 0.03) * 0.05
    sig += strike
    sig = lp(sig, 5000) * release_taper(n, 0.4)
    return sig * vel * 0.38


def small_bell(f0, dur, vel=0.5):
    n = max(int(dur * SR), int(0.1 * SR))
    t = np.arange(n) / SR
    ratios = (1.0, 2.0, 3.01, 4.20, 5.90)
    amps = (1.0, 0.45, 0.28, 0.16, 0.09)
    sig = np.zeros(n)
    for i, (r, a) in enumerate(zip(ratios, amps)):
        f = f0 * r
        tau = 0.9 / (1.0 + 0.55 * i)
        env = (1.0 - np.exp(-t / 0.0018)) * np.exp(-t / tau)
        sig += a * env * np.sin(2 * np.pi * f * t + (0.9 * i) % (2 * np.pi))
    sig = lp(sig, 12000) * release_taper(n, 0.05)
    return sig * vel * 0.4


# ---------------------------------------------------------------- 音效
def tick_sfx(vel=1.0):
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    nz = bp(rng.standard_normal(n), 1100, 4500) * np.exp(-t / 0.006)
    th = np.sin(2 * np.pi * 330 * t) * np.exp(-t / 0.018) * 0.5
    return (nz * 0.55 + th) * vel * 0.6


def paper_tear(vel=1.0):
    dur = 0.34
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = bp(rng.standard_normal(n), 1000, 9000)
    grain = np.abs(lp(rng.standard_normal(n), 260))
    grain = grain / (np.max(grain) + 1e-9)
    env = (0.35 + 0.65 * grain) * np.exp(-t / 0.14) * (1.0 - np.exp(-t / 0.004))
    s = nz * env
    s = s + 0.5 * hp(s, 3200)
    s = hp(lp(s, 11000), 500)
    return s * vel * 0.55


def drawer(vel=1.0):
    dur = 0.7
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = lp(rng.standard_normal(n), 1500)
    env = (1.0 - np.exp(-t / 0.05)) * np.exp(-t / 0.42)
    env *= 0.7 + 0.3 * np.sin(2 * np.pi * 3.4 * t + 0.8)
    s = nz * env
    # 木抽屉到位的轻碰
    tb = np.clip(t - 0.52, 0.0, None)
    bump = np.sin(2 * np.pi * 92 * tb) * np.exp(-tb / 0.045) * (t > 0.52)
    s = lp(s, 1800) * 0.8 + bump * 0.9
    s = lp(s, 4000)
    return s * vel * 0.5


def metal_ding(f0=3100.0, vel=1.0):
    n = int(0.7 * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for i, (r, a) in enumerate(((1.0, 1.0), (1.51, 0.5), (2.07, 0.28), (2.86, 0.14))):
        tau = 0.42 / (1.0 + 0.6 * i)
        sig += a * np.sin(2 * np.pi * f0 * r * t + i) * np.exp(-t / tau)
    sig *= (1.0 - np.exp(-t / 0.0015))
    return lp(sig, 12000) * vel * 0.10


def whoosh(dur=0.75, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = t / dur
    nz = rng.standard_normal(n)
    b1 = bp(nz, 250, 900)
    b2 = bp(nz, 900, 2600)
    b3 = bp(nz, 2600, 6500)
    env = np.sin(np.pi * np.clip(x, 0, 1)) ** 1.5
    s = (b1 * (1.0 - x) + b2 * 0.9 + b3 * x) * env
    f = 260.0 + 760.0 * x
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.05 * env
    s = s * 0.7 + tone
    gl = np.cos(np.pi * (0.25 + 0.5 * x))            # 左 -> 右
    gr = np.sin(np.pi * (0.25 + 0.5 * x))
    out = np.column_stack([s * gl, s * gr])
    return out * vel * 0.5


def stamp(vel=1.0):
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    th = np.sin(2 * np.pi * 62 * t) * np.exp(-t / 0.12)
    th += 0.5 * np.sin(2 * np.pi * 96 * t) * np.exp(-t / 0.055)
    nz = lp(rng.standard_normal(n), 1200) * np.exp(-t / 0.045) * 0.5
    s = th + nz
    s *= (1.0 - np.exp(-t / 0.002))
    return s * vel * 0.5


def page_turn(vel=1.0):
    dur = 0.30
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = bp(rng.standard_normal(n), 500, 5500)
    env = (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 7.5 * t + 0.6)))
    env *= (1.0 - np.exp(-t / 0.012)) * np.exp(-t / 0.17)
    return lp(nz * env, 9000) * vel * 0.5


def wallet(vel=1.0):
    """钱包布料摩擦 + 硬币轻响"""
    dur = 0.75
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = bp(rng.standard_normal(n), 260, 3800)
    env = (0.5 + 0.5 * np.sin(2 * np.pi * 8.5 * t + 0.9))
    env *= (1.0 - np.exp(-t / 0.02)) * np.exp(-t / 0.42)
    s = nz * env * 0.5
    # 硬币
    for t0, f in ((0.24, 4650.0), (0.31, 5620.0), (0.43, 3970.0)):
        m = int(0.16 * SR)
        tc = np.arange(m) / SR
        coin = np.sin(2 * np.pi * f * tc) * np.exp(-tc / 0.035) * 0.12
        st = int(t0 * SR)
        s[st:st + m] += coin[:max(0, min(m, n - st))]
    s = lp(s, 8000)
    return s * vel * 0.6


def wood_knock(f=165.0, vel=1.0):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.05)
    s += 0.45 * np.sin(2 * np.pi * f * 2.4 * t) * np.exp(-t / 0.03)
    s += lp(rng.standard_normal(n), 2200) * np.exp(-t / 0.012) * 0.25
    s *= (1.0 - np.exp(-t / 0.0015))
    return s * vel * 0.35


def cloth_thud(vel=1.0):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    nz = lp(rng.standard_normal(n), 320)
    env = (1.0 - np.exp(-t / 0.02)) * np.exp(-t / 0.18)
    s = nz * env + 0.3 * np.sin(2 * np.pi * 68 * t) * np.exp(-t / 0.09)
    return s * vel * 0.5


def cricket(vel=1.0):
    f0 = rng.uniform(4200.0, 6300.0)
    total = int(0.24 * SR)
    out = np.zeros(total)
    for j in range(3):
        m = int(0.03 * SR)
        tc = np.arange(m) / SR
        s = np.sin(2 * np.pi * f0 * tc) * np.exp(-tc / 0.008)
        st = int((0.02 + j * 0.07) * SR)
        out[st:st + m] += s
    return out * vel * 0.4


def glide(f0, f1, dur, vel=0.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = np.geomspace(f0, f1, n)
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(phase) + 0.30 * np.sin(2 * phase)
    env = (1.0 - np.exp(-t / 0.25)) * np.exp(-t / (dur * 0.9))
    sig = lp(sig, 2600) * env
    return sig * vel * 0.35


def make_rain():
    """整段立体声雨床 + 稀疏水滴颗粒"""
    src = rng.standard_normal((N, 2))
    out = np.zeros((N, 2))
    out[:, 0] = bp(src[:, 0], 500, 9000)
    out[:, 1] = bp(src[:, 1], 500, 9000)
    # 水滴
    ndrop = 900
    for _ in range(ndrop):
        t0 = rng.uniform(0.0, DUR)
        f = rng.uniform(1800.0, 6800.0)
        m = int(0.03 * SR)
        tc = np.arange(m) / SR
        drop = np.sin(2 * np.pi * f * tc) * np.exp(-tc / 0.004)
        drop *= rng.uniform(0.03, 0.12)
        st = int(t0 * SR)
        if st + m >= N:
            continue
        pan = rng.uniform(0.15, 0.85)
        gl, gr = _pan_gains(pan)
        out[st:st + m, 0] += drop * gl
        out[st:st + m, 1] += drop * gr
    return out


def automation(times, values, length=N):
    return np.interp(np.arange(length) / SR, np.asarray(times, dtype=float),
                     np.asarray(values, dtype=float))


# ---------------------------------------------------------------- 混响 IR
def make_ir(seconds=2.0):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    for ch in range(2):
        nz = rng.standard_normal(n)
        x = lp(nz * np.exp(-t / 0.50), 6200)
        for d, g in ((0.011, 0.55), (0.019, 0.36), (0.031, 0.22), (0.047, 0.13)):
            idx = int(d * SR)
            if idx < n:
                x[idx] += g * math.exp(-d / 0.08)
        ir[:, ch] = x
    ir /= np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True)) + 1e-12
    return ir


# ---------------------------------------------------------------- 和声素材
PAD = {
    "Dm":    [50, 57, 62, 65],
    "Bb":    [46, 53, 58, 62],
    "F":     [41, 48, 53, 57, 60],
    "C":     [36, 43, 48, 52, 55],
    "Fmaj7": [41, 48, 53, 57, 60, 64],
    "Dm9":   [50, 57, 62, 64, 69],
}

ROOT = {"Dm": 38, "Bb": 34, "F": 41, "C": 36, "Fmaj7": 41, "Dm9": 38}

PIANO_CH = {
    "Dm": [50, 57, 62],
    "Bb": [46, 53, 58],
    "F": [53, 57, 60],
    "C": [48, 52, 55],
    "Fmaj7": [53, 57, 60, 64],
    "Dm9": [50, 57, 64],
}


def add_pad(name, t, dur, gain, attack=1.2, release=1.4, bright=1.0, send=0.4):
    place_stereo(pad(PAD[name], dur, attack, release, bright), t, gain, send)


def add_bass(name, t, dur, gain, vel=0.5, send=0.15):
    place(arco(mtof(ROOT[name]), dur, vel), t, gain, 0.5, send)


def add_piano_note(midi, t, dur, vel=0.35, gain=0.55, pan=0.44, bright=0.9, send=0.35):
    place(piano(mtof(midi), dur, vel, bright), t, gain, pan, send)


def add_piano_chord(name, t, dur, vel=0.22, gain=0.5, pan=0.46, spread=0.012, send=0.4):
    for i, m in enumerate(PIANO_CH[name]):
        place(piano(mtof(m), dur, vel, 0.85), t + i * spread, gain, pan, send)


def add_musicbox(midi, t, dur, vel=0.35, gain=0.35, pan=0.56, send=0.35):
    place(musicbox(mtof(midi), dur, vel), t, gain, pan, send)


def add_tick(t, gain=0.05, pan=0.5):
    place(tick_sfx(1.0), t, gain, pan, 0.3)


# ---------------------------------------------------------------- 时间轴
def build():
    # ============ 0.00 - 4.00  夜空与巨钟 / 日历特写 ============
    place(bell(mtof(38), 10.0, 0.9), 0.0, 0.30, 0.5, 0.55)          # 低沉钟声 D2
    place(bell(mtof(50), 6.0, 0.35), 0.05, 0.05, 0.56, 0.5)         # 钟体泛音
    add_pad("Dm", 0.15, 4.4, 0.070, attack=2.0, release=1.2, bright=0.8)
    for t, p in ((1.15, 0.38), (2.35, 0.62), (3.45, 0.44)):
        add_tick(t, 0.050, p)
    # 夜风
    n = int(4.2 * SR)
    tc = np.arange(n) / SR
    wind = lp(rng.standard_normal(n), 200)
    wind *= (1.0 - np.exp(-tc / 0.8)) * np.exp(-tc / 1.8)
    wind *= 0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * tc)
    place(wind, 0.0, 0.22, 0.5, 0.4)

    # 2.42 撕掉“星期日”：清脆纸张撕裂
    place(paper_tear(1.0), 2.42, 0.28, 0.52, 0.35)
    # 日历后的一粒低音钢琴
    add_piano_note(38, 3.30, 2.2, 0.22, 0.45, 0.47, 0.7)

    # ============ 4.00 - 7.15  雨夜街道，钢琴进入 ============
    add_pad("Dm", 4.0, 3.4, 0.085, 1.0, 1.0, 0.85)
    add_bass("Dm", 4.0, 3.0, 0.15, 0.55)
    add_bass("Dm", 6.5, 2.3, 0.12, 0.45)
    for i, m in enumerate((62, 65, 69, 74, 69, 65)):
        add_piano_note(m, 4.02 + 0.5 * i, 1.8, 0.30, 0.65,
                       0.42 + 0.025 * (i % 2), 0.75)

    # ============ 7.15 - 10.00  推门，门铃，留白 ============
    place(small_bell(mtof(84), 1.5, 0.55), 7.15, 0.16, 0.56, 0.45)  # 门铃 ding
    place(small_bell(mtof(79), 1.6, 0.45), 7.33, 0.11, 0.52, 0.45)  # dong
    add_pad("Bb", 7.42, 2.9, 0.070, 0.9, 1.0, 0.85)
    add_bass("Bb", 7.50, 2.6, 0.12, 0.45)
    add_piano_note(69, 8.45, 1.6, 0.24, 0.45, 0.45, 0.8)
    add_piano_note(65, 9.35, 1.7, 0.22, 0.42, 0.46, 0.8)
    add_tick(8.95, 0.035, 0.6)

    # ============ 10.00 - 16.00  进店（暖光），主题完整 ============
    add_pad("F", 10.0, 2.7, 0.100, 0.9, 1.0, 0.95)
    add_pad("C", 12.5, 2.7, 0.095, 0.9, 1.0, 0.95)
    add_pad("Dm", 15.0, 2.3, 0.095, 0.8, 0.9, 0.9)
    add_bass("F", 10.0, 2.5, 0.15, 0.55)
    add_bass("C", 12.5, 2.5, 0.13, 0.50)
    add_bass("Dm", 15.0, 2.2, 0.13, 0.50)
    add_bass("C", 14.15, 0.9, 0.07, 0.35)
    add_piano_chord("F", 10.05, 2.1, 0.20, 0.35)
    add_piano_chord("C", 12.55, 2.1, 0.20, 0.33)
    add_piano_chord("Dm", 15.05, 1.8, 0.18, 0.33)
    melody = ((10.30, 69, 0.75), (10.95, 65, 0.75), (11.60, 64, 1.30),
              (12.85, 72, 0.80), (13.50, 69, 0.80), (14.15, 67, 1.20),
              (15.35, 74, 1.20))
    for t, m, d in melody:
        add_piano_note(m, t, d, 0.40, 0.55, 0.45, 0.95)
    place(drawer(1.0), 12.35, 0.30, 0.60, 0.30)                     # 拉开抽屉
    place(metal_ding(3100.0, 1.0), 15.05, 0.30, 0.47, 0.45)         # 怀表金属叮
    for t, p in ((10.6, 0.4), (11.9, 0.6), (13.4, 0.4), (14.7, 0.6)):
        add_tick(t, 0.030, p)

    # ============ 16.00 - 22.34  怀表倒转：倒带 / 反向 / 悬置 ============
    add_pad("Dm9", 16.0, 6.4, 0.105, attack=0.8, release=0.6, bright=0.9)
    # 低频悬置
    n = int(6.3 * SR)
    tc = np.arange(n) / SR
    rum = lp(rng.standard_normal(n), 120) * (1.0 - np.exp(-tc / 1.2))
    rum *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * tc)
    place(rum, 16.0, 0.22, 0.5, 0.3)
    # 反向钢琴
    for t, m in ((16.35, 74), (17.25, 69), (18.15, 65), (19.05, 64), (20.00, 62)):
        rv = piano(mtof(m), 1.9, 0.30, 0.85)[::-1]
        place(rv, t, 0.30, 0.43, 0.5)
    # 音高上滑
    place(glide(mtof(62), mtof(69), 1.4, 0.5), 16.45, 0.16, 0.42, 0.5)
    place(glide(mtof(65), mtof(72), 1.4, 0.5), 18.25, 0.14, 0.46, 0.5)
    place(glide(mtof(57), mtof(64), 1.5, 0.5), 20.05, 0.15, 0.5, 0.5)
    # 加速摆钟
    t = 16.0
    step = 0.78
    pan = 0.4
    while t < 22.10:
        add_tick(t, 0.045, pan)
        t += step
        step = max(0.14, step * 0.90)
        pan = 0.9 - pan
    # 转场前的噪声涌起（结束于 22.32）
    n = int(1.30 * SR)
    tc = np.arange(n) / SR
    sw = bp(rng.standard_normal(n), 700, 5000)
    sw *= (tc / 1.30) ** 2 * (1.0 - np.exp(-tc / 0.2))
    place(sw, 21.02, 0.16, 0.5, 0.55)

    # ============ 22.34 硬切 + 闪白：温柔而明确的转场重音 ============
    for i, (m, v, g) in enumerate(((50, 0.55, 0.376), (57, 0.50, 0.320), (62, 0.48, 0.291))):
        place(piano(mtof(m), 2.2, v, 1.0), 22.34 + i * 0.008, g, 0.47, 0.6)
    place(piano(mtof(38), 2.6, 0.5, 0.9), 22.34, 0.245, 0.5, 0.6)
    place(bell(mtof(50), 5.0, 0.45), 22.345, 0.075, 0.55, 0.6)
    add_pad("Dm", 22.34, 0.75, 0.085, 0.25, 0.4, 0.9)
    # 闪白的高频微光
    n = int(1.2 * SR)
    tc = np.arange(n) / SR
    shm = bp(rng.standard_normal(n), 6000, 14000) * np.exp(-tc / 0.35)
    shm *= (1.0 - np.exp(-tc / 0.006))
    place(shm, 22.34, 0.06, 0.5, 0.5)

    # ============ 23.00 - 30.60  童年：音乐盒，雨退远，夜虫 ============
    add_pad("F", 23.0, 2.6, 0.095, 0.8, 1.0, 1.0)
    add_pad("Dm", 25.5, 2.6, 0.090, 0.8, 1.0, 1.0)
    add_pad("Bb", 28.0, 2.7, 0.090, 0.8, 1.0, 1.0)
    add_bass("F", 23.0, 4.6, 0.070, 0.40)
    add_bass("Dm", 25.5, 2.2, 0.075, 0.40)
    add_bass("Bb", 28.0, 2.5, 0.075, 0.40)
    child = ((23.04, 77, 0.55), (23.70, 81, 0.50), (24.20, 84, 0.50), (24.75, 81, 0.70),
             (25.75, 74, 0.55), (26.25, 77, 0.50), (26.75, 81, 0.50), (27.30, 77, 0.60),
             (28.25, 82, 0.55), (28.75, 86, 0.50), (29.25, 77, 0.60), (29.75, 74, 0.85))
    for t, m, d in child:
        add_musicbox(m, t, d, 0.40, 0.50, 0.56)
    # 纸飞机：轻柔的“呼”
    place_stereo(whoosh(0.75, 1.0), 27.30, 0.10, 0.35)
    place(musicbox(mtof(96), 1.2, 0.25), 27.42, 0.14, 0.62, 0.4)
    # 夜虫 / 萤火虫
    for _ in range(11):
        t0 = rng.uniform(23.4, 29.5)
        place(cricket(1.0), t0, 0.030, rng.uniform(0.3, 0.7), 0.3)
    # 孩子躺下：布料 / 身体轻落
    place(cloth_thud(1.0), 29.90, 0.40, 0.52, 0.3)

    # ============ 30.60 - 33.00  字幕：最温暖的一次陈述 ============
    add_pad("Fmaj7", 30.60, 2.75, 0.150, 0.7, 0.9, 1.05)
    add_bass("Fmaj7", 30.60, 2.7, 0.150, 0.55)
    add_piano_chord("Fmaj7", 30.63, 2.4, 0.26, 0.40)
    for t, m, d in ((30.75, 69, 1.0), (31.45, 67, 0.9),
                    (32.10, 65, 1.1), (32.75, 62, 1.4)):
        add_piano_note(m, t, d, 0.42, 0.55, 0.46, 1.0)
    for t, m in ((30.95, 84), (31.55, 81), (32.15, 77), (32.80, 84)):
        add_musicbox(m, t, 0.9, 0.26, 0.22, 0.58)

    # ============ 33.00 - 41.00  回到店里（成年） ============
    add_pad("Dm", 33.0, 2.6, 0.072, 0.6, 0.9, 0.9)
    add_pad("F", 35.4, 2.5, 0.068, 0.6, 0.9, 0.9)
    add_pad("Bb", 37.9, 2.5, 0.072, 0.6, 0.9, 0.9)
    add_bass("Dm", 33.0, 2.4, 0.13, 0.50)
    add_bass("F", 35.5, 2.3, 0.12, 0.45)
    add_bass("Bb", 38.0, 2.4, 0.12, 0.45)
    for t, m, d, v in ((33.45, 74, 0.8, 0.32), (34.20, 69, 0.8, 0.30),
                       (35.00, 65, 1.5, 0.32), (36.00, 72, 0.8, 0.28),
                       (37.00, 69, 1.4, 0.30)):
        add_piano_note(m, t, d, v, 0.52, 0.44, 0.9)
    # 38.10 怀表放回柜台
    place(wood_knock(155.0, 1.0), 38.10, 0.24, 0.53, 0.3)
    place(metal_ding(2600.0, 0.8), 38.13, 0.18, 0.47, 0.35)
    # 39.00 推回钱包：摩擦 + 硬币；释然的上行动机
    place(wallet(1.0), 39.00, 0.26, 0.50, 0.3)
    for i, m in enumerate((58, 62, 65, 70)):
        add_piano_note(m, 39.05 + 0.27 * i, 1.3 if i == 3 else 0.7,
                       0.30, 0.48, 0.45, 0.95)
    # 41.00 翻登记册
    add_bass("Dm", 41.0, 2.6, 0.16, 0.50)
    add_pad("Dm", 41.0, 2.6, 0.080, 0.6, 0.8, 0.85)
    place(page_turn(1.0), 41.02, 0.14, 0.56, 0.3)
    add_piano_note(62, 41.45, 0.9, 0.24, 0.46, 0.45, 0.85)
    add_piano_note(57, 42.35, 1.3, 0.22, 0.44, 0.46, 0.85)

    # ============ 43.30 - 48.00  盖章、记忆、片名 ============
    place(page_turn(1.0), 43.30, 0.20, 0.46, 0.3)
    place(stamp(1.0), 43.65, 0.30, 0.50, 0.35)                      # 果断的“咚”
    add_pad("F", 44.0, 1.15, 0.070, 0.3, 0.5, 0.95)
    for i, (m, d) in enumerate(((77, 0.5), (81, 0.5), (84, 0.8))):
        add_musicbox(m, 44.0 + 0.34 * i, d, 0.30, 0.40, 0.56)
    # 45.10 终止和弦（Dm add9）+ 余韵
    fin = ((45.10, 38, 0.45, 0.39, 2.9), (45.115, 45, 0.40, 0.28, 2.9),
           (45.130, 50, 0.50, 0.36, 2.8), (45.145, 53, 0.45, 0.33, 2.8),
           (45.160, 57, 0.40, 0.31, 2.8), (45.180, 64, 0.34, 0.23, 2.7))
    for t, m, v, g, d in fin:
        add_piano_note(m, t, d, v, g, 0.46, 1.0)
    add_bass("Dm9", 45.10, 2.8, 0.115, 0.55)
    add_pad("Dm9", 45.10, 2.85, 0.105, attack=0.25, release=1.2, bright=0.95)
    place(bell(mtof(38), 4.0, 0.35), 45.12, 0.08, 0.5, 0.6)
    add_musicbox(86, 45.45, 1.6, 0.22, 0.14, 0.58)

    # ============ 雨 / 环境铺底 ============
    rain = make_rain()
    near_env = automation(
        [0.0, 4.0, 4.9, 7.0, 7.2, 9.9, 10.8, 16.0, 22.30, 23.0, 48.0],
        [0.0, 0.0, 1.0, 1.0, 0.82, 0.70, 0.30, 0.28, 0.35, 0.0, 0.0])
    # 室内雨: 低通后更闷
    indoor = np.column_stack([lp(rain[:, 0], 1500), lp(rain[:, 1], 1500)])
    indoor_env = automation(
        [0.0, 9.8, 10.8, 16.0, 22.30, 23.0, 48.0],
        [0.0, 0.0, 0.55, 0.50, 0.45, 0.0, 0.0])
    far_env = automation(
        [0.0, 22.8, 23.8, 27.0, 29.9, 30.6, 33.0, 48.0],
        [0.0, 0.0, 1.0, 0.9, 0.85, 0.55, 0.0, 0.0])
    distant = np.column_stack([lp(rain[:, 0], 2000), lp(rain[:, 1], 2000)])
    place_stereo(rain * near_env[:, None], 0.0, 0.085, 0.30)
    place_stereo(indoor * indoor_env[:, None], 0.0, 0.075, 0.45)
    place_stereo(distant * far_env[:, None], 0.0, 0.075, 0.45)


# ---------------------------------------------------------------- 母带
def k_weight_2ch(x):
    b1 = np.array([1.53512485958697, -2.69169618940638, 1.19839281085285])
    a1 = np.array([1.0, -1.69065929318241, 0.73248077421585])
    b2 = np.array([1.0, -2.0, 1.0])
    a2 = np.array([1.0, -1.99004745483398, 0.99007225036621])
    y = np.empty_like(x)
    for c in range(2):
        y[:, c] = signal.lfilter(b2, a2, signal.lfilter(b1, a1, x[:, c]))
    return y


def integrated_lufs(x):
    y = k_weight_2ch(x)
    block = int(0.4 * SR)
    hop = int(0.1 * SR)
    powers = []
    for start in range(0, len(x) - block + 1, hop):
        seg = y[start:start + block]
        powers.append(np.mean(seg[:, 0] ** 2) + np.mean(seg[:, 1] ** 2))
    powers = np.asarray(powers)
    with np.errstate(divide="ignore"):
        l = -0.691 + 10.0 * np.log10(powers + 1e-20)
    abs_gate = l > -70.0
    if not np.any(abs_gate):
        return -np.inf
    rel = -0.691 + 10.0 * np.log10(np.mean(powers[abs_gate])) - 10.0
    mask = abs_gate & (l > rel)
    return -0.691 + 10.0 * np.log10(np.mean(powers[mask]) + 1e-20)


def true_peak_db(x):
    peak = 0.0
    for c in range(2):
        y = signal.resample_poly(x[:, c], 4, 1)
        peak = max(peak, float(np.max(np.abs(y))))
    return 20.0 * math.log10(peak + 1e-12)


def soft_clip(x, thresh=0.82):
    y = x.copy()
    idx = np.abs(x) > thresh
    if np.any(idx):
        a = np.abs(x[idx])
        y[idx] = np.sign(x[idx]) * (thresh + (1.0 - thresh)
                                    * np.tanh((a - thresh) / (1.0 - thresh)))
    return y


def master():
    global dryL, dryR, sendL, sendR

    # 22.30-22.335 轻微让位，让 22.34 的重音更清楚（不破坏混响尾）
    dip_t0, dip_t1 = 22.18, 22.33
    s0, s1 = int(dip_t0 * SR), int(dip_t1 * SR)
    ramp = np.linspace(1.0, 0.55, s1 - s0) ** 2
    dryL[s0:s1] *= ramp
    dryR[s0:s1] *= ramp

    ir = make_ir(2.0)
    wetL = signal.fftconvolve(sendL, ir[:, 0], mode="full")[:N]
    wetR = signal.fftconvolve(sendR, ir[:, 1], mode="full")[:N]
    wet_gain = 0.38

    mixL = dryL + wetL * wet_gain
    mixR = dryR + wetR * wet_gain
    x = np.column_stack([mixL, mixR])

    # 去直流 / 超低频
    x = np.column_stack([hp(x[:, 0], 24.0), hp(x[:, 1], 24.0)])
    x = np.nan_to_num(x, nan=0.0, posinf=0.0, neginf=0.0)

    # 响度校准
    lufs0 = integrated_lufs(x)
    x *= 10.0 ** ((TARGET_LUFS - lufs0) / 20.0)
    tp = true_peak_db(x)
    if tp > -2.40:
        x = soft_clip(x, 0.80)
        x *= 10.0 ** ((TARGET_LUFS - integrated_lufs(x)) / 20.0)
        tp = true_peak_db(x)
    if tp > -2.20:
        x *= 10.0 ** ((-2.20 - tp) / 20.0)
        tp = true_peak_db(x)

    # 首尾安全淡入淡出
    fi = int(0.020 * SR)
    x[:fi] *= np.linspace(0.0, 1.0, fi)[:, None]
    fo = int(0.030 * SR)
    x[-fo:] *= np.linspace(1.0, 0.0, fo)[:, None] ** 1.2

    x = np.clip(x, -0.999, 0.999)
    return x


def main():
    build()
    x = master()
    assert x.shape == (N, 2), x.shape
    assert np.isfinite(x).all(), "non-finite sample"
    peak = float(np.max(np.abs(x)))
    assert peak < 1.0, f"clipping risk: {peak}"

    data = np.round(x * 32767.0).astype(np.int16)
    wavfile.write(OUT_PATH, SR, data)

    lufs = integrated_lufs(x)
    tp = true_peak_db(x)
    print(f"written: {OUT_PATH}")
    print(f"samples: {N}  duration: {N / SR:.6f} s")
    print(f"integrated: {lufs:.2f} LUFS   true peak: {tp:.2f} dBTP   peak: {peak:.4f}")


if __name__ == "__main__":
    main()
