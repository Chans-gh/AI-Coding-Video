"""七句旁白的时刻和 scene.js 的 V 一致；配乐接两遍，说话时压低；墙升起一声纸响，家具一件件落定，天黑后每盏灯一声开关。"""
from pathlib import Path

import numpy as np

from synth import SR, fade, load

A = Path(__file__).resolve().parent / "assets"
END = 26.2
V = [.4, 4.85, 8.5, 12.35, 15.95, 19.75, 22.85]


def score(m):
    talk = []
    for i, at in enumerate(V):
        x = load(A / f"v{i}.mp3")
        m.put(x, at, 1.0)
        talk.append((at, at + len(x) / SR))
    for at, ss, d in ((0, 0, 14.6), (14.2, 0, END - 14.2)):
        x = fade(load(A / "music.mp3", ss, d), .4 if at else .05, .4 if not at else 1.6)
        t = at + np.arange(len(x)) / SR
        env = np.ones(len(x))
        for a, b in talk:
            env = np.minimum(env, 1 - .5 * np.clip(np.minimum((t - a + .2) / .2, (b + .3 - t) / .3), 0, 1))
        m.put(x * env[:, None], at, .5)

    def sfx(n, at, g, d=None, pan=0.0):
        m.put(fade(load(A / n, 0, d), .002, .03), at, g, pan)

    sfx("paper.mp3", 2.6, .6)
    sfx("swish.mp3", 2.9, .3)
    for i in range(0, 30, 4):
        sfx("drop.mp3", 3.5 + i * .028, .24, None, (i % 8 - 4) / 8)
    for a in (8.0, 11.9, 15.5, 19.2, 22.4):
        sfx("swish.mp3", a, .22)
    for i in range(5):
        sfx("drop.mp3", 9.62 + i * .42, .34, None, .2)
    for i in range(4):
        sfx("paper.mp3", 16.75 + i * .58, .3, .35, .1)
    for i in range(10):
        sfx("switch.mp3", 19.57 + i * .16, .34, None, (i % 5 - 2) / 4)
