"""C-198 HyperFrames 编排发布片：科技发布会节奏——低频铺底、卡片入场咔哒、扫光嗖声与核心数字重击钟声"""
from synth import pad, kick, tick, whoosh, impact, bell, hz


def score(m):
    m.put(pad([hz(48), hz(55), hz(62)], m.dur, cutoff=1300), 0.0, .24)
    m.put(kick(m), 0.2, .3)
    m.put(whoosh(m, 0.7, 300, 3200), 0.3, .22)
    for t_c in (1.31, 2.13, 2.95):
        m.put(tick(m, 2400), t_c, .22)
    m.put(whoosh(m, 0.8, 420, 3800), 3.75, .24)
    m.put(impact(m), 4.35, .34)
    m.put(bell(hz(74), 1.6), 4.4, .2)
