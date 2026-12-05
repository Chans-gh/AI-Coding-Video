"""G-033 双人写实剧情短剧：双公开女声对白 + 悬疑底乐 + 雨夜环境底噪与清晨转场音效"""
from pathlib import Path
import numpy as np
from synth import SR, assets, bell, fade, filt, impact, whoosh


def score(m):
    assets(m, Path(__file__).parent, music=0.22, duck=0.46, voice=0.96)
    # 场次一（0-8.6s）轻柔雨夜窗外白噪环境音
    rain = filt(m.noise(8.8), "band", [700, 3400])
    rain *= 0.65 + 0.35 * np.sin(np.linspace(0, 14, len(rain)))
    m.put(fade(rain, 0.4, 0.8), 0.0, 0.055)
    # 场次一 -> 场次二清晨转场
    m.put(whoosh(m, 0.55, 200, 1200), 8.25, 0.14)
    m.put(bell(659.25, 1.1), 8.65, 0.10)
    # 尾声悬念提示低音
    m.put(impact(m), 11.35, 0.16)
