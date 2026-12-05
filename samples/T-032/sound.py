"""T-032 多图表数据更新复验：Kokoro 清晰讲解 + CC0 配乐 + 修订重算提示音"""
from pathlib import Path
from synth import assets, beep, tick


def score(m):
    assets(m, Path(__file__).parent, music=0.22, duck=0.45, voice=0.95)
    for k in range(5):
        m.put(tick(m, 2800), 7.6 + k * 0.45, 0.12)
    m.put(beep(1080, 0.11), 11.6, 0.18)
