"""提问和好评各一段人声，时刻和 scene.js 的 AT 一致；配乐压在人声下面，问完「有没有缺点」全场静一下；每次闪光一声快门。"""
from pathlib import Path

import numpy as np

from synth import SR, fade, load

A = Path(__file__).resolve().parent / "assets"
END = 46.2
AT = {"q0": .5, "q1": 6.05, "a1": 8.45, "q2": 17.75, "a2": 21.2, "q3": 28.3, "a3": 31.5, "end": 42.5}
FL = [.7, 1.15, 1.9, 2.4, 3.3, 4.2, 5.0, 8.55, 9.3, 14.2, 15.3, 16.6, 21.3, 26.6, 27.1, 31.65, 32.2, 37.4, 38.1, 39.2, 42.3, 42.9, 43.6, 44.3, 45.1]


def score(m):
    talk = []
    for k, at in AT.items():
        x = load(A / f"{k}.mp3")
        m.put(x, at, 1.0)
        talk.append((at, at + len(x) / SR))
    at = 0.0
    while at < END:
        x = fade(load(A / "music.mp3", 0, END - at), .05, .8)
        t = at + np.arange(len(x)) / SR
        env = np.ones(len(x))
        for a, b in talk:
            env = np.minimum(env, 1 - .6 * np.clip(np.minimum((t - a + .25) / .25, (b + .3 - t) / .3), 0, 1))
        env *= 1 - np.clip(np.minimum((t - 29.6) / .3, (31.5 - t) / .3), 0, 1)
        m.put(x * env[:, None], at, .34)
        at += max(len(x) / SR - .3, 1)

    def sfx(n, at, g, d=None, pan=0.0):
        m.put(fade(load(A / n, 0, d), .002, .03), at, g, pan)

    for i, f in enumerate(FL):
        pan = ((i * 7) % 11 - 5) / 7
        sfx("switch.mp3", f, .2, None, pan)
        sfx("tick.mp3", f + .06, .16, None, pan)
    for a in (5.3, 8.3, 17.1, 20.35, 27.6, 31.0, 42.0):
        sfx("swish-b.mp3", a, .24)
    for a in (14.05, 20.88, 28.03, 38.75):
        sfx("drop.mp3", a, .45)
    for a, n in ((7.95, 5), (20.7, 5), (31.0, 4)):
        for i in range(n):
            sfx("tick.mp3", a + .18 + i * .09, .3)
    sfx("bell.mp3", 44.75, .45)
