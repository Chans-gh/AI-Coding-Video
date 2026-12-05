"""T-030 代码运行与调试讲解：Kokoro 讲解旁白 + CC0 律动配乐 + 报错提示音与测试通过确认音"""
from pathlib import Path
from synth import assets, beep, impact, tick


def score(m):
    assets(m, Path(__file__).parent, music=0.22, duck=0.45, voice=0.95)
    m.put(impact(m), 3.65, 0.28)
    m.put(beep(1240, 0.12), 12.8, 0.18)
    for k in range(6):
        m.put(tick(m, 2900), 7.6 + k * 0.28, 0.1)
