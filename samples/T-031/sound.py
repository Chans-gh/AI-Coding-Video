"""T-031 软件功能发布录屏：Kokoro 清晰旁白 + CC0 配乐 + 真实点击时刻对应清脆按键音"""
from pathlib import Path
from synth import assets, beep, impact, tick


def score(m):
    a = assets(m, Path(__file__).parent, music=0.22, duck=0.45, voice=0.95)
    m.put(impact(m), 1.7, 0.22)
    rec = next(i for i in a["items"] if i["kind"] == "录屏")
    for p in rec.get("cursor", []):
        if p[3]:
            m.put(tick(m, 3200), 1.7 + p[0], 0.16)
    m.put(beep(1040, 0.1), 12.0, 0.18)
