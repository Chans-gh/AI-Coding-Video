"""G-041 双人多机位专业访谈：4 段 1:1 音画同生中文问答原声 + CC0 轻柔演播室 Lofi 底乐自动避让 + 机位切换微音效"""
from pathlib import Path
import numpy as np
from synth import SR, fade, load

HERE = Path(__file__).resolve().parent


def loop_music(path, dur, xf=1.4):
    """将循环 CC0 配乐平滑交叉淡化延展至目标时长"""
    src = load(path)
    n_target = int(round(dur * SR))
    if len(src) >= n_target:
        return src[:n_target]
    n_xf = min(int(round(xf * SR)), len(src) // 4)
    out = np.zeros((n_target, 2), dtype=np.float32)
    step = len(src) - n_xf
    pos = 0
    while pos < n_target:
        chunk = src[:min(len(src), n_target - pos)].copy()
        if pos > 0 and n_xf > 0:
            k = min(n_xf, len(chunk))
            ramp = np.linspace(0.0, 1.0, k, dtype=np.float32)[:, None]
            out[pos:pos + k] = out[pos:pos + k] * (1.0 - ramp) + chunk[:k] * ramp
            if len(chunk) > k:
                out[pos + k:pos + len(chunk)] = chunk[k:]
        else:
            out[pos:pos + len(chunk)] = chunk
        pos += step
    return out


def score(m):
    a_dir = HERE / "assets"
    dur = m.dur

    # 1. CC0 演播室轻柔 Lofi 配乐（开场与落幕自然呼吸，对白期间柔和让位）
    mus = loop_music(a_dir / "music.mp3", dur, xf=1.5)
    t = np.arange(len(mus)) / SR
    env = np.full(len(mus), 0.11, dtype=np.float32)

    def ramp(t0, t1, v0, v1):
        mask = (t >= t0) & (t < t1)
        if np.any(mask):
            env[mask] = v0 + (v1 - v0) * ((t[mask] - t0) / max(1e-6, t1 - t0))

    def hold(t0, t1, v):
        env[(t >= t0) & (t < t1)] = v

    ramp(0.0, 0.35, 0.0, 0.34)
    hold(0.35, 1.50, 0.34)
    ramp(1.50, 1.85, 0.34, 0.09)
    hold(1.85, 20.85, 0.09)
    ramp(20.85, 21.30, 0.09, 0.28)
    ramp(21.30, dur, 0.28, 0.0)
    m.put(mus * env[:, None], 0.0, 0.85)

    # 2. 四段 Grok 1.5 原生中文问答对白（与 scene.js 多机位切点 1:1 严格对齐）
    q1 = fade(load(a_dir / "cam_b_q1.mp3", ss=0.0, dur=4.65), 0.03, 0.10)
    a1 = fade(load(a_dir / "cam_c_a1.mp3", ss=0.0, dur=7.00), 0.03, 0.12)
    q2 = fade(load(a_dir / "cam_b_q2.mp3", ss=0.20, dur=3.10), 0.03, 0.10)
    a2 = fade(load(a_dir / "cam_c_a2.mp3", ss=0.0, dur=5.45), 0.03, 0.18)

    m.put(q1, 1.80, 1.00, pan=-0.10)
    m.put(a1, 6.45, 1.00, pan=0.10)
    m.put(q2, 13.45, 1.00, pan=-0.10)
    m.put(a2, 16.55, 1.00, pan=0.10)

    # 3. 极克制的广电导播台机位/分屏切换微音效（CC0）
    tick = load(a_dir / "sfx_tick.mp3")
    swish = load(a_dir / "sfx_swish.mp3")
    for tk in (1.78, 6.43, 8.83, 10.63, 16.53):
        m.put(tick, tk, 0.14)
    m.put(swish, 13.40, 0.26)   # 双机位交锋分屏切入
    m.put(swish, 20.90, 0.18)   # 拉回双人全景收尾
