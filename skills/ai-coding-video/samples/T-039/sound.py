"""原有旁白与 CC0 配乐，按步骤与告警时间放置 CC0 音效。"""
from pathlib import Path
from synth import assets, load, fade


def score(m):
    here = Path(__file__).parent
    a = assets(m, here, music=0.11)
    vo = next(it for it in a["items"] if it["kind"] == "旁白")
    # 在原声停顿处剪接，cuts 每项为源起点、片段长度、成片起点（秒）。
    for ss, length, at in vo["cuts"]:
        x = load(here / vo["file"], ss, length)
        m.put(fade(x, .01, .025), at, .96)
    tick = load(here / "assets/sfx_tick.mp3")
    for ts in (2.8, 4.2, 6.0, 7.4, 8.6):
        m.put(tick, ts, 0.15)
    swish = load(here / "assets/sfx_swish.mp3")
    for ts in (12.0,):
        m.put(swish, ts, 0.18)
