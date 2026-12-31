"""《一道弧线看广州》的声音：中国风配乐取两段，接缝放在醒狮眨眼那 4 拍的停顿里；停顿里只有狮鼓，睁眼一声重鼓带镲。动的镜头垫一点原声。"""
from pathlib import Path
import numpy as np
from synth import SR, fade, filt, load, tt

A = Path(__file__).resolve().parent / "assets"
TAU = 2 * np.pi
B = .5457                                   # 一拍，和 scene.js 一致
LION, BACK, END = 28, 32, 52                # 醒狮开始、音乐回来、片名那一拍


def drum(m, at, g, f=74, d=1.1):
    """狮鼓：皮面音高很快往下滑，加一记鼓槌的噪声"""
    t = tt(d)
    ph = TAU * np.cumsum(f * (1 + 1.1 * np.exp(-t * 34))) / SR
    x = np.sin(ph) * np.exp(-t * 5.2) + .45 * np.sin(ph * 1.59) * np.exp(-t * 11)
    n = filt(m.noise(d), "band", [500, 3200], 2) * np.exp(-t * 60)
    m.put(x + n * .7, at, g)


def rim(m, at, g):
    t = tt(.12)
    m.put(filt(m.noise(.12), "band", [1400, 5200], 2) * np.exp(-t * 55) + .4 * np.sin(TAU * 830 * t) * np.exp(-t * 60), at, g, .12)


def cymbal(m, at, g, d=2.6):
    """镲：一束不成倍数的金属泛音加高频噪声"""
    t = tt(d)
    fs = [2137, 2891, 3673, 4519, 5381, 6247, 7411]
    x = sum(np.sin(TAU * f * t + i * 1.7) * np.exp(-t * (1.8 + i * .5)) for i, f in enumerate(fs)) / 7
    n = filt(m.noise(d), "band", [3500, 11000], 2) * np.exp(-t * 3.2)
    m.put((x * .8 + n * .6) * (1 - np.exp(-t * 700)), at, g, -.1)


def score(m):
    a = load(A / "music-a.mp3")
    m.put(fade(a[: int((LION * B + .18) * SR)], .05, .2), 0, .62)
    b = load(A / "music-b.mp3")
    m.put(fade(b, .012, 1.2), BACK * B, .62)

    L = LION * B
    drum(m, L, .55); cymbal(m, L, .1, 1.6)                       # 音乐停，一声鼓
    for k in np.arange(1.0, 2.45, .25):                          # 眼睛闭着：鼓边由轻到重
        rim(m, L + k * B, .05 + .07 * (k - 1))
    drum(m, L + 2.5 * B, .3, 88, .5); drum(m, L + 2.75 * B, .36, 88, .5)
    drum(m, L + 3 * B, .8, 66, 1.4); cymbal(m, L + 3 * B, .26)   # 睁眼
    drum(m, END * B, .85, 58, 2.2); cymbal(m, END * B, .2, 3.4)  # 片名

    # 原声：[素材, 起拍, 几拍, 音量]
    for name, at, n, g in [("01", 0, 4, .5), ("03", 5, 2, .25), ("14", 22, 3, .28), ("21", 35, 2, .3), ("23", 38, 3, .42), ("31", 52, 8, .3)]:
        p = A / f"a{name}.mp3"
        if p.exists():
            m.put(fade(load(p, .1, n * B), .06, .15), at * B, g)
