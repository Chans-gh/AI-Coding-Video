"""T-029 企业经营汇报：Kokoro 稳重旁白 + CC0 配乐 + 章节切换轻提示音与预警重音"""
from pathlib import Path
from synth import assets, beep, impact, tick


def score(m):
    assets(m, Path(__file__).parent, music=0.24, duck=0.45, voice=0.95)
    m.put(impact(m), 0.08, 0.25)
    for t in [3.8, 7.6, 11.4]:
        m.put(beep(880, 0.09), t, 0.14)
    for k in range(4):
        m.put(tick(m, 2600), 0.4 + k * 0.2, 0.1)
