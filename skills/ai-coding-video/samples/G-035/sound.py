"""G-035 数字人口播与知识图解：成熟女声公开音色口播 + CC0 轻快底乐 + 分屏展开、权重锁定与总结提示音"""
from pathlib import Path
from synth import assets, bell, tick, whoosh


def score(m):
    assets(m, Path(__file__).parent, music=0.20, duck=0.46, voice=0.95)
    m.put(whoosh(m, 0.42, 260, 1500), 2.25, 0.14)
    for k in range(3):
        m.put(tick(m, 2200), 3.3 + k * 0.45, 0.09)
    m.put(whoosh(m, 0.35, 420, 2100), 5.65, 0.13)
    m.put(bell(880.0, 0.7), 8.2, 0.12)
    m.put(bell(1046.5, 0.8), 12.15, 0.13)
