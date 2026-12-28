"""生成介绍页：python3 site/build.py [--page | --font-packages]

--page 只出 index.html、llms.txt 和字体，不拷媒体、不出小版（发布时媒体由 .github/workflows/pages.yml 准备）。
--font-packages 打出要用的字体包和版本（版本取 samples/package.json），发布时只装这几个。
index.html、llms.txt、fonts/、media/ 都是生成物，不进仓库，发布时在 CI 里生成。

读 Skill 的 data/styles.json、data/by-use.json、data/by-material.json 和 samples/ 里已渲染的样片，把 src/index.html 填好写成 site/index.html，
把样片视频和静帧拷进 site/media/，再由 small.py 出卡片用的小版（site/media/s/），按页面实际用到的字把字体裁成小文件放进 site/fonts/。
页面里的数字（风格总数、样片数、各类数量）都在这里算，不要手改 index.html。
需要：samples/ 下先 npm install（字体来自 @fontsource；环境变量 FONTSRC 可指向别处的 @fontsource 目录），Python 装 fontTools 和 brotli。
"""
import functools
import hashlib
import html
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

import small

HERE = Path(__file__).resolve().parent
REPO_DIR = HERE.parent
SKILL = REPO_DIR / "skills" / "ai-coding-video"
SAMPLES = REPO_DIR / "samples"
PACKS = REPO_DIR / "packs"
_MEDIA = REPO_DIR / "media.json"
_MEDIA_DATA = json.loads(_MEDIA.read_text(encoding="utf-8")) if _MEDIA.exists() else {}
LISTED = _MEDIA_DATA.get("files", {})
RELEASE_BASE = _MEDIA_DATA.get("release", "https://github.com/Chans-gh/AI-Coding-Video/releases/download/media/")
FONTSRC = Path(os.environ.get("FONTSRC") or SAMPLES / "node_modules" / "@fontsource")



def latest_version():
    """版本号和日期取自 Skill 更新记录的第一行：| 2026-12-26 | 0.48.0：… |"""
    m = re.search(r"^\| (\d{4}-\d\d-\d\d) \| (\d+\.\d+\.\d+)", (SKILL / "CHANGELOG.md").read_text(encoding="utf-8"), re.M)
    return f"v{m[2]} · {m[1]}" if m else ""


VERSION = latest_version()
PACK_ORDER = ["news-brief", "dark-keynote", "style-swap"]  # 风格包标签的先后（维护者定：新闻排第一）；没列的按名字排在后面
CASE_ORDER = ["news-artemis", "course-first-video", "shop-handbag"]  # 「真实应用」卡片的先后：第 1、2、3 支
REPO = "https://github.com/Chans-gh/AI-Coding-Video"
BRANCH = "main"

KIND = {  # 三类素材在页面上的叫法（中、英）；C、T、G 只是编号的开头，页面上不解释
    "C": ("代码画的", "Drawn by code"), "T": ("真实素材", "Real material"), "G": ("AI 生成", "AI-generated"),
}


def tags_json():
    return json.loads((SKILL / "data" / "tags.json").read_text(encoding="utf-8"))


def mat_en():
    return {m["name"]: m["en"] for ms in tags_json()["materials"].values() for m in ms}


def meta(sid):
    """样片的英文名：samples/<编号>/meta.json"""
    p = SAMPLES / sid / "meta.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def has_video(path, name):
    """视频在本地，或已登记在 media.json（放在 Release 里，见 scripts/media.py）"""
    return path.exists() or name in LISTED


def load_styles():
    data = json.loads((SKILL / "data" / "styles.json").read_text(encoding="utf-8"))
    return data if isinstance(data, list) else data["styles"]


def sample_ids(styles):
    ids = []
    for s in styles:
        d = SAMPLES / s["id"]
        if s.get("verified") and all(has_video(d / f"{s['id']}-{ar}.mp4", f"{s['id']}-{ar}.mp4") for ar in ("16x9", "9x16")):
            ids.append(s["id"])
    return ids


@functools.lru_cache
def by_use():
    """按用途分类的正本：Skill 的 data/by-use.json（6 组 17 类，每支样片正好归一类）"""
    return json.loads((SKILL / "data" / "by-use.json").read_text(encoding="utf-8"))["groups"]


@functools.lru_cache
def use_rows():
    """{编号: by-use.json 里那一行}"""
    return {x["id"]: x for g in by_use() for t in g["types"] for x in t["samples"]}


@functools.lru_cache
def by_material():
    """「按手上的材料找样片」的正本：Skill 的 data/by-material.json"""
    return json.loads((SKILL / "data" / "by-material.json").read_text(encoding="utf-8"))["groups"]


def names(s):
    """样片在页面上的名字（中、英）：by-use.json 另起了通俗名的用通俗名，否则用 Skill 里的名字和 meta.json 的英文名"""
    u = use_rows().get(s["id"], {})
    return u.get("show_name") or s["name"], u.get("en_show_name") or meta(s["id"]).get("en_name") or s["name"]


def esc(s):
    return html.escape(s, quote=True)


def both(zh, en, tag="span"):
    return f'<{tag} lang="zh">{esc(zh)}</{tag}><{tag} lang="en">{esc(en)}</{tag}>'


def card(s, t, u):
    """一张样片卡片：画面、类别、编号和名字、适合做什么、风格提示词。t 是所属类型，u 是 by-use.json 里那一行"""
    sid, (zh, en) = s["id"], names(s)
    fit = (f'<p class="card-fit" lang="zh"><b>适合：</b>{esc(u.get("show_fit") or s["fit"])}</p>'
           + (f'<p class="card-fit" lang="en"><b>Good for: </b>{esc(u["en_fit"])}</p>' if u.get("en_fit") else ""))   # 没有英文的不显示这一行（自检会报错，正常不会缺）
    return f'''      <article class="card" id="{sid}" data-use="{t["id"]}">
        <div class="screen">
          <video data-id="{sid}" data-src="media/s/{sid}-16x9.mp4" data-poster="media/s/{sid}-16x9.jpg" muted loop playsinline preload="none" aria-label="{esc(zh)} / {esc(en)}"></video>
          <button type="button" class="open" aria-label="放大播放 {sid} / Play {sid} large"><span class="open-hint">{both("点击放大", "Click to enlarge")}</span></button>
          <button type="button" class="snd" aria-pressed="false">{both("声音", "Sound")}</button>
        </div>
        <p class="card-use">{both(t["name"], t["en"])}</p>
        <div class="card-meta"><code>{sid}</code><h4>{both(zh, en)}</h4></div>
        {fit}
        <div class="card-prompt">
          <details><summary>{both("风格提示词", "Style prompt")}{'<span lang="en" class="sum-note"> (Chinese)</span>'}</summary><p lang="zh-CN" id="pr-{sid}">{esc(s["prompt"])}</p></details>
          <button type="button" class="copy" data-copy="pr-{sid}" data-pre="用 ai-coding-video 的 {sid} 风格：">{both("复制", "Copy")}</button>
        </div>
      </article>'''


def prep_html(t):
    """选中一类后，样片上面那块「先准备什么」：by-use.json 里这一类的 prep。下面的材料按钮跳到「手上有材料」一节对应的那块"""
    p, items = t["prep"], {it["key"]: it for g in by_material() for it in g["items"]}
    cols = "".join(f"<div><dt>{both(zh, en)}</dt><dd>{both(p[k], p[k + '_en'])}</dd></div>" for k, zh, en in (
        ("need", "最少要有", "You need"), ("plus", "有了更好", "Better with"), ("lack", "没有怎么办", "If you lack it")))
    mats = "".join(f'<button type="button" data-mat="{k}">{both(items[k]["name"], items[k]["en"])}</button>' for k in p["mats"])
    return f'''      <div class="prep" data-use="{t["id"]}" hidden>
        <h3>{both(f'做{t["name"]}，先准备什么', f'{t["en"]}: what to prepare')}</h3>
        <dl>{cols}</dl>
        <div class="prep-say"><p class="mat-lab">{both("几样材料一起给，可以这么说", "Hand over several at once and say")}</p><p id="prep-{t["id"]}">{both(p["say"], p["say_en"])}</p><button type="button" class="copy" data-copy="prep-{t["id"]}">{both("复制", "Copy")}</button></div>
        <div class="prep-mats filter"><span>{both("手上有这些的，点开看能做成什么：", "Have one of these? See what it can become:")}</span>{mats}</div>
      </div>'''


def gallery(styles, ids):
    """样片网格：上面按组排 17 类用途的按钮，下面是卡片。卡片带 data-use，由 site.js 筛选；
    排的先后是每类各出一支轮着来，「全部」第一页就能看到不同用途，选中一类后就是 by-use.json 里的先后"""
    by, groups = {s["id"]: s for s in styles}, by_use()
    types = [t for g in groups for t in g["types"]]
    lost = [i for i in ids if i not in use_rows()]
    if lost:
        sys.exit(f"by-use.json 里没有归类：{'、'.join(lost)}")
    have = {t["id"]: [x for x in t["samples"] if x["id"] in ids] for t in types}   # 还没登记视频的先不上页面
    btn = lambda v, no, zh, en, n: (f'<button type="button" data-v="{v}" aria-pressed="{str(not v).lower()}">'
                                    f'{f"<i>{no}</i>" if no else ""}{both(zh, en)} <small>{n}</small></button>')
    out = ['    <div class="use-pick" id="uses">',
           f'      <div class="filter use-all">{btn("", "", "全部", "All", len(ids))}</div>']
    for g in groups:
        btns = "".join(btn(t["id"], t["id"], t["name"], t["en"], len(have[t["id"]])) for t in g["types"])
        out.append(f'      <div class="filter" role="group" aria-label="{esc(g["name"])} / {esc(g["en"])}"><span class="flab">{both(g["name"], g["en"])}</span><div class="use-row">{btns}</div></div>')
    out += ['    </div>', '    <div id="preps">'] + [prep_html(t) for t in types] + ['    </div>', '    <div class="cards" id="cards">']
    for k in range(max(len(v) for v in have.values())):
        out += [card(by[have[t["id"]][k]["id"]], t, have[t["id"]][k]) for t in types if k < len(have[t["id"]])]
    out.append("    </div>")
    # 分页：每页张数和页码按钮由 site.js 按筛选结果算；这里只放文案，好让字体裁剪带上这些字
    out.append(f'''    <nav class="pager" id="pager" aria-label="分页 / Pages" hidden>
      <button type="button" class="pg-prev">{both("上一页", "Previous")}</button>
      <span class="pg-nums"></span>
      <button type="button" class="pg-next">{both("下一页", "Next")}</button>
      <span class="pg-info"><span lang="zh">共 <b class="pg-total"></b> 支</span><span lang="en"><b class="pg-total"></b> samples</span></span>
    </nav>
    <dialog class="lb" id="lightbox" data-release="{esc(RELEASE_BASE)}" aria-label="样片 / Sample">
      <div class="lb-in">
        <video controls playsinline loop></video>
        <div class="lb-bar">
          <div class="card-meta"><code class="lb-id"></code><h4 class="lb-name"></h4></div>
          <div class="lb-btns">
            <a class="lb-dl" href="#" target="_blank" rel="noopener" download>{both("下载 1080p 原片", "Download 1080p")}</a>
            <button type="button" class="lb-prev">{both("上一支", "Previous")}</button>
            <button type="button" class="lb-next">{both("下一支", "Next")}</button>
            <button type="button" class="lb-close">{both("关闭", "Close")}</button>
          </div>
        </div>
      </div>
    </dialog>''')
    return "\n".join(out)


def material_html(styles, ids):
    """「手上有材料，想做成什么样的视频」：读 Skill 的 data/by-material.json。上面按组排材料按钮，下面每种材料一块：
    能做成的几种视频（每种一支样片、一句可以这么说），最后是动手前确认，由 site.js 切换；also（想全用代码画的 C 类）只在 Skill 的表里列，页面不放"""
    groups, home = by_material(), {x["id"]: t for g in by_use() for t in g["types"] for x in t["samples"]}
    by, rows, panels = {s["id"]: s for s in styles}, [], []
    for g in groups:
        btns = []
        for it in g["items"]:
            first, k = not panels, it["key"]
            btns.append(f'<button type="button" data-mat="{k}" aria-controls="mat-{k}" aria-pressed="{str(first).lower()}">{both(it["name"], it["en"])}</button>')
            shots = []
            for x in it["samples"]:
                sid = x["id"]
                if sid not in ids:
                    sys.exit(f"by-material.json「{it['name']}」：{sid} 没有做好的样片")
                shots.append(f'''          <article class="mat-shot">
            <button type="button" class="mat-play" data-id="{sid}" aria-label="放大播放 {sid} / Play {sid} large"><img src="media/s/{sid}-16x9.jpg" alt="" loading="lazy"><span class="mat-tri" aria-hidden="true">▶</span></button>
            <div class="mat-body">
              <p class="card-use"><a class="mat-use" href="#gallery" data-use="{home[sid]["id"]}">{both(f'{home[sid]["name"]} · 看同类 {len(home[sid]["samples"])} 支', f'{home[sid]["en"]} · {len(home[sid]["samples"])} like this')}</a></p>
              <h4>{both(x["want"], x["want_en"])}</h4>
              <p class="mat-name"><code>{sid}</code>{both(*names(by[sid]))} · {both(*KIND[sid[0]])}</p>
              <p class="mat-lab">{both("可以这么说", "What to say")}</p>
              <p class="mat-say" id="say-{sid}">{both(x["say"], x["say_en"])}</p>
              <p class="mat-act"><button type="button" class="copy" data-copy="say-{sid}">{both("复制", "Copy")}</button><a class="mat-more" href="#{sid}">{both("看适合做什么和提示词", "Uses and prompt")}</a></p>
            </div>
          </article>''')
            panels.append(f'''      <div class="mat-panel" id="mat-{k}" data-mat="{k}"{"" if first else " hidden"}>
        <h3>{both(f'{it["name"]}，可以做成', f'{it["en"]}: what it can become')}</h3>
        <div class="mat-shots n{len(shots)}">
{chr(10).join(shots)}
        </div>
        <p class="mat-check"><b>{both("动手前确认", "Check first")}</b>{both(it["check"], it["check_en"])}</p>
      </div>''')
        rows.append(f'      <div class="filter" role="group" aria-label="{esc(g["name"])} / {esc(g["en"])}"><span class="flab">{both(g["name"], g["en"])}</span><div class="use-row">{"".join(btns)}</div></div>')
    return f'''    <div class="use-pick mat-pick">
{chr(10).join(rows)}
    </div>
    <div class="mat-panels">
{chr(10).join(panels)}
    </div>'''


def pack_accents(n):
    """风格包 meta.json 里的几种切换：[[键, 中文名, 英文名, 值], …]，第一个是默认。切品牌色的写 accents（值是色值），
    切别的维度（画面组织、画风…）的写 variants，维度名在 switch"""
    m = json.loads((PACKS / n / "meta.json").read_text(encoding="utf-8"))
    return m.get("variants") or m["accents"]


def pack_names():
    """每种切换的横屏演示片都出好了的风格包（packs/<名字>/demo/<名字>-<键>-16x9.mp4）；风格包只给横屏的完整演示片，不跟样片区的画幅开关"""
    ok = sorted(d.name for d in PACKS.glob("*") if (d / "meta.json").exists() and all(
        has_video(d / "demo" / f"{d.name}-{a[0]}-16x9.mp4", f"pack-{d.name}-{a[0]}-16x9.mp4") for a in pack_accents(d.name)))
    return sorted(ok, key=lambda n: PACK_ORDER.index(n) if n in PACK_ORDER else len(PACK_ORDER))


def pack_has_media(n):
    """风格包启用了媒体插槽且各切换色的有素材版演示片（<包>-<键>-media-16x9.mp4）已就位"""
    m = json.loads((PACKS / n / "meta.json").read_text(encoding="utf-8"))
    if not (isinstance(m.get("media"), dict) and m["media"].get("enabled")):
        return False
    return all(has_video(PACKS / n / "demo" / f"{n}-{a[0]}-media-16x9.mp4", f"pack-{n}-{a[0]}-media-16x9.mp4") for a in pack_accents(n))


ICON_PURE = '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 6L3 10l4 4M13 6l4 4-4 4M11 4l-2 12"/></svg>'
ICON_MEDIA = '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4" width="15" height="12" rx="2.2"/><path d="M8.5 7.5l4.5 2.5-4.5 2.5V7.5z" fill="currentColor" stroke="none"/></svg>'


SHOT_GROUPS = {"开场": "Openers", "讲解": "Explaining", "画面": "Pictures and screens", "数据": "Data", "对比": "Comparing", "收尾": "Endings",
               "叠加": "Added on top"}


def case_names(c):
    """案例标题的中英文；英文取 en_title，没写就用中文"""
    return c["title"], c.get("en_title") or c["title"]


def pack_cases(n):
    """「真实应用」里用到这个风格包的案例：[(案例名, (中文标题, 英文标题))]"""
    out = []
    for name in CASE_ORDER:
        f = CASES / name / "case.json"
        if f.exists() and f'"pack:{n}"' in f.read_text(encoding="utf-8"):
            out.append((name, case_names(json.loads(f.read_text(encoding="utf-8")))))
    return out


def pack_wall(n, key, shots):
    """样帧墙：每张是一个按钮，移上去（手机点一下）放大，点了从这个画面开始播。叠加元素用 box 圈出来：[左, 上, 宽, 高]，占画面的比例"""
    out = []
    for s in shots:
        attrs = f'data-part="{s["part"]}" data-t="{s["t"]}"'
        ring = ""
        if s.get("box"):
            box = s["box"] if isinstance(s["box"], dict) else {"": s["box"]}
            css = {k: ";".join(f"{p}:{v * 100:g}%" for p, v in zip(("left", "top", "width", "height"), b)) for k, b in box.items()}
            ring = f'<i class="ring" style="{css.get(key) or css[""]}"' + (f" data-box='{json.dumps(css)}'" if "" not in css else "") + "></i>"
        out.append(f'<button type="button" class="shot" {attrs}><span class="shot-img"><img src="media/w/{n}-{key}-{s["part"]}-320.jpg" width="320" height="180" alt="" loading="lazy" decoding="async">{ring}</span>'
                   f'<span class="shot-txt"><b>{both(s["name"], s["en"])}</b><span>{both(s["use"], s["en_use"])}</span></span></button>')
    return "\n        ".join(out)


def pack_all(shots):
    """「全部 N 种分镜」折叠清单：按组列名字，不放图"""
    rows = []
    for g, ge in SHOT_GROUPS.items():
        mine = [s for s in shots if s["group"] == g]
        if mine:
            rows.append(f'<dt>{both(g, ge)}</dt><dd>' + "".join(f'<span>{both(s["name"], s["en"])}</span>' for s in mine) + "</dd>")
    return "<dl>" + "".join(rows) + "</dl>"


def packs_html(packs, by):
    """「风格包」一节：上面标签切换包；每个包从上到下是 来源样片 → 样帧墙 → 完整演示片和切换（品牌色，或 meta.json 的 switch 写的维度）。
    分镜名、用处、上墙的先后都在 meta.json 的 shots，页面上的介绍在 pitch"""
    tabs, out = [], []
    for pi, n in enumerate(packs):
        m = json.loads((PACKS / n / "meta.json").read_text(encoding="utf-8"))
        shots = small.pack_shots(n)
        wall = [s for s in shots if s.get("wall")]
        segs = json.loads((PACKS / n / "demo" / "segments.json").read_text(encoding="utf-8"))["segs"]
        dur = round(sum(s["d"] for s in segs))
        acc, sw, src = pack_accents(n), m.get("switch"), m["from"]
        key = acc[0][0]
        lab_z, lab_e = ("换" + sw[0], sw[1]) if sw else ("换品牌色", "Brand color")
        btns = "".join(f'<button type="button" data-acc="{k}" aria-pressed="{str(i == 0).lower()}"'
                       + (f' style="--acc:{v}"><i aria-hidden="true"></i>' if not sw else '>')
                       + f'{both(z, e)}</button>' for i, (k, z, e, v) in enumerate(acc))
        modes = ""
        if pack_has_media(n):
            modes = (f'\n          <div class="pack-modes" role="group" aria-label="素材版本 Media mode">'
                     f'<button type="button" data-mode="pure" aria-pressed="true">{ICON_PURE}{both("全由代码画", "All drawn by code")}</button>'
                     f'<button type="button" data-mode="media" aria-pressed="false">{ICON_MEDIA}{both("放进照片和视频", "With photos and clips")}</button>'
                     f'</div>')
        used = pack_cases(n)
        used = (f'\n          <p class="pack-used">{both("「真实应用」里用它做的：", "Used in the real projects below: ")}'
                + both("、", ", ").join(f'<a href="#cases" data-case="{c}">{both(*t)}</a>' for c, t in used) + "</p>") if used else ""
        z, e = names(by[src])
        tabs.append(f'<button type="button" role="tab" id="pack-tab-{n}" aria-controls="pack-{n}" aria-selected="{str(pi == 0).lower()}"{"" if pi == 0 else " tabindex=-1"}>{both(m["name"], m["en_name"])}</button>')
        out.append(f'''    <article class="pack" id="pack-{n}" data-pack="{n}" role="tabpanel" aria-labelledby="pack-tab-{n}"{"" if pi == 0 else " hidden"}>
      <div class="pack-from">
        <a href="#{src}"><img src="media/s/{src}-16x9.jpg" width="160" height="90" alt="" loading="lazy" decoding="async"></a>
        <div><h3><i>1</i>{both("从一支样片开始", "Start from one sample")}</h3>
        <p>{both("这是 1 个画面：", "This is 1 picture: ")}<a href="#{src}">{src} {both(z, e)}</a></p></div>
      </div>
      <h3><i>2</i>{both(f"同一种风格，能做出 {len(shots)} 种画面", f"The same style, in {len(shots)} kinds of pictures")}</h3>
      <p class="pack-tip"><span class="tip-hover">{both("鼠标移上去放大，点一下从这个画面开始播。", "Hover to enlarge; click to play the film from that picture.")}</span><span class="tip-touch">{both("点一张放大，再从这个画面开始播。", "Tap one to enlarge, then play the film from there.")}</span></p>
      <div class="wall">
        {pack_wall(n, key, wall)}
      </div>
      <details class="pack-all"><summary>{both(f"全部 {len(shots)} 种分镜", f"All {len(shots)} kinds")}</summary>{pack_all(shots)}</details>
      <h3><i>3</i>{both("拼成一条完整的片子", "Join them into one film")}</h3>
      <div class="pack-film">
        <div class="pack-screen">
          <video class="pack-video" data-id="pack-{n}-{key}" data-pack="{n}" data-src="media/s/pack-{n}-{key}-16x9.mp4" data-poster="media/s/pack-{n}-{key}-16x9.jpg" muted loop playsinline controls preload="none" aria-label="{esc(m["name"])} / {esc(m["en_name"])}"></video>
        </div>
        <div class="pack-body">
          <p class="pack-len">{both(f"{len(segs)} 个镜头，{dur} 秒", f"{len(segs)} shots, {dur} seconds")}</p>
          <p>{both(*m["pitch"])}</p>
          <h4>{both("换一下，就是另一套", "One switch, a whole new set")}</h4>
          <div class="pack-tabs" role="group" aria-label="{esc(lab_z + " " + lab_e)}">{btns}</div>{modes}{used}
        </div>
      </div>
    </article>''')
    return (f'    <div class="pack-pick" role="tablist" aria-label="风格包 Style packs">{"".join(tabs)}</div>\n' + "\n".join(out)
            + '\n    <div class="shot-pop" id="shot-pop" hidden><div class="shot-big"><img alt="" width="960" height="540"><i class="ring" hidden></i></div>'
              f'<div class="shot-cap"></div><div class="shot-act"><button type="button" class="shot-play">{both("从这里播放", "Play from here")}</button><button type="button" class="shot-close">{both("关闭", "Close")}</button></div></div>')


HERO_NOTE = {  # 首页轮播每类一句：画面从哪来、代码做什么
    "C": ("画面全部由代码画出来，没有一张现成图片", "every picture is drawn by code; no ready-made image"),
    "T": ("{m}交给代码，排字、加动效", "{m}, with text and motion added by code"),
    "G": ("{m}交给代码，剪辑、加动效", "{m}, edited and animated by code"),
}


def hero_html(styles):
    """首页轮播：small.HERO 里每类一支，下面一排圆点切换；视频用 media/m/ 的 1280 宽版。时长和帧数由 site.js 读视频得到"""
    by, men = {s["id"]: s for s in styles}, mat_en()
    slides, dots = [], []
    for k, sid in enumerate(small.HERO):
        s = by[sid]
        name_zh, name_en = names(s)
        cls = sid[0]
        zh, en = HERO_NOTE[cls]
        mats = s.get("materials", [])
        zh, en = zh.format(m="、".join(mats)), en.format(m=", ".join(men.get(x, x).lower() for x in mats))
        slides.append(f'        <figcaption data-i="{k}"{"" if k == 0 else " hidden"}>'
                      f'<span lang="zh">{sid} {esc(name_zh)} · {KIND[cls][0]}：{zh}。拖动下面的时间轴，看任意一刻的画面。</span>'
                      f'<span lang="en">{sid} {esc(name_en)} · {KIND[cls][1]}: {en}. Drag the timeline to see any moment.</span></figcaption>')
        dots.append(f'<button type="button" data-i="{k}" data-id="{sid}" aria-pressed="{str(k == 0).lower()}" '
                    f'aria-label="{sid} {esc(name_zh)} / {esc(name_en)}"></button>')
    first = small.HERO[0]
    return f'''    <figure class="scrub" id="scrub">
      <div class="scrub-screen">
        <video id="hero-video" src="media/m/{first}-16x9.mp4" poster="media/m/{first}-16x9.jpg" muted playsinline autoplay preload="auto"></video>
      </div>
      <div class="hero-dots" role="group" aria-label="换一支 / Switch sample">{"".join(dots)}</div>
      <div class="scrub-read" aria-live="off">
        <code class="tc"><span lang="zh">第</span> <b id="tc-t">0.000</b> <span lang="zh">秒</span><span lang="en">s</span></code>
        <code class="tc"><span lang="zh">帧</span><span lang="en">frame</span> <b id="tc-f">0</b> / <span id="tc-n">0</span></code>
      </div>
      <label class="ruler" for="scrub-range">
        <span class="sr"><span lang="zh">拖动时间轴</span><span lang="en">Drag the timeline</span></span>
        <input type="range" id="scrub-range" min="0" max="89" step="1" value="0">
        <span class="ticks" aria-hidden="true"></span>
      </label>
{chr(10).join(slides)}
    </figure>'''


def templates():
    """prompting.md 「通用模板」里三类各一份：[(类, 模板文字)]，按 C、T、G 的顺序"""
    s = (SKILL / "prompting.md").read_text(encoding="utf-8")
    s = s[s.index("通用模板"):]
    out = re.findall(r"\*\*[^*\n]*（([CTG]) 类）\*\*\n\n```text\n(.*?)\n```", s, re.S)
    if [k for k, _ in out] != list("CTG"):
        sys.exit("prompting.md 的通用模板要有纯代码（C 类）、真实素材（T 类）、AI 生成素材（G 类）三份")
    return out


def template_html():
    """提示词一节的模板：三类各一块，上面一排按钮切换，复制的是当前那块"""
    btns, pres = [], []
    for k, (cls, text) in enumerate(templates()):
        btns.append(f'<button type="button" data-tpl="{cls}" aria-pressed="{str(k == 0).lower()}">{both(*KIND[cls])}</button>')
        pres.append(f'      <pre class="code" tabindex="0" data-tpl="{cls}"{"" if k == 0 else " hidden"}><code id="tpl-{cls}">{esc(text)}</code></pre>')
    return (f'      <div class="tpl-tabs" role="group" aria-label="模板 / Template">{"".join(btns)}</div>\n' + "\n".join(pres))


# ---------- 字体：只留页面用到的字 ----------
def font_files(pkg, weight, chars):
    """从 @fontsource 的 CSS 里挑出覆盖这些字的分片文件"""
    css = (FONTSRC / pkg / f"{weight}.css").read_text()
    picked = []
    for block in re.findall(r"@font-face\s*{(.*?)}", css, re.S):
        src = re.search(r"url\(\./files/([^)]+\.woff2)\)", block).group(1)
        rng = re.search(r"unicode-range:\s*([^;]+);", block)
        if not rng:
            picked.append(src); continue
        spans = []
        for part in rng.group(1).split(","):
            part = part.strip().upper().replace("U+", "")
            a, _, b = part.partition("-")
            spans.append((int(a, 16), int(b or a, 16)))
        if any(any(a <= ord(ch) <= b for a, b in spans) for ch in chars):
            picked.append(src)
    return [FONTSRC / pkg / "files" / f for f in picked]


def make_font(pkg, weight, chars, out):
    from fontTools import subset
    from fontTools.merge import Merger
    from fontTools.ttLib import TTFont
    files = font_files(pkg, weight, chars)
    text = "".join(sorted(chars))
    with tempfile.TemporaryDirectory() as tmp:
        parts = []
        for k, f in enumerate(files):
            font = TTFont(f)
            opts = subset.Options(); opts.layout_features = ["*"]; opts.notdef_outline = True
            sub = subset.Subsetter(opts); sub.populate(text=text); sub.subset(font)
            font.flavor = None
            p = Path(tmp) / f"{k}.ttf"; font.save(p); parts.append(str(p))
        merged = Merger().merge(parts) if len(parts) > 1 else TTFont(parts[0])
        merged.flavor = "woff2"
        # 创建、修改时间都用原字体的，同样的字重新生成出来逐字节相同，不会每次构建都多出一份字体改动
        head = TTFont(files[0])["head"]
        merged.recalcTimestamp = False
        merged["head"].created, merged["head"].modified = head.created, head.modified
        merged.save(out)
    return len(files)


def page_chars(text):
    body = re.sub(r"<script.*?</script>|<style.*?</style>", "", text, flags=re.S)
    body = html.unescape(re.sub(r"<[^>]+>", "", body))
    chars = set(body) | set(chr(c) for c in range(0x20, 0x7F)) | set("“”‘’—–…·、，。：；！？（）《》「」【】×÷")
    return {c for c in chars if not c.isspace() or c == " "}


CASES = REPO_DIR / "cases"
CASE_KIND = {k: (k.lower(), *v) for k, v in KIND.items()}   # 颜色代号、中文、英文
# 案例的文字（case.json、log.md）是制作记录，正本里照旧写 C、T、G；上页面时换成三类素材的叫法。先后有讲究，长的在前
CASE_WORDS = [(re.compile(a), b) for a, b in [
    (r"C 代码算出、T 真实素材、G AI 生成", "代码画的、真实素材、AI 生成"), (r"对应 C、T、G", "对应三类素材"),
    (r"C、T、G 三个小球", "代表三类素材的三个小球"), (r"([CTG]) 栏", lambda m: f"「{KIND[m[1]][0]}」那一栏"),
    (r"([CTG])、([CTG])、([CTG])(?: 三)?类", "三类素材"), (r"归 C 类", "归代码画的"), (r"C 类", "代码画的"), (r"T 类", "真实素材"), (r"G 类", "AI 生成"),
    (r"G 的时长", "AI 画面的时长"),
    (r"「样片查看」→ 纯代码 → 题材", "「样片查看」"), (r"助手写出的 scene\.js", "助手写出的画面代码"), (r"原文从 assets\.json 读", "原文取自素材清单"),
]]


def plain(s):
    """案例文字上页面前，把 C、T、G 换成三类素材的叫法（编号 C-038 不动）"""
    for a, b in CASE_WORDS:
        s = a.sub(b, s)
    return s


def md_inline(s):
    """case.json、log.md 里的行内 Markdown：链接、代码；样片编号 [C-038] 链到页面里那张卡片"""
    s, out, pos = plain(s), [], 0
    for m in re.finditer(r"\[([^\]]+)\]\((https?://[^)\s]+)\)|`([^`]+)`|\[([CTG]-\d{3})\]", s):
        out.append(esc(s[pos:m.start()]))
        if m.group(2):
            out.append(f'<a href="{esc(m.group(2))}">{esc(m.group(1))}</a>')
        elif m.group(3):
            out.append(f"<code>{esc(m.group(3))}</code>")
        else:
            out.append(f'<a href="#{m.group(4)}">{m.group(4)}</a>')
        pos = m.end()
    return "".join(out) + esc(s[pos:])


def mmss(t):
    t = int(round(t))
    return f"{t // 60}:{t % 60:02d}"


def case_dirs():
    """有 case.json 的案例，做完的排前面，同样做完的按做完的先后（CASE_ORDER，没列的排最后）"""
    cs = [(d.name, json.loads((d / "case.json").read_text(encoding="utf-8"))) for d in sorted(CASES.glob("*")) if (d / "case.json").exists()]
    rank = {n: i for i, n in enumerate(CASE_ORDER)}
    return sorted(cs, key=lambda x: (x[1]["status"] != "完成", rank.get(x[0], len(rank))))


def case_ready(n, c):
    """做完、成片和封面登记在 media.json、每段有实际起止的才放播放器；其余只出一张「制作中」的卡片"""
    return c["status"] == "完成" and all(f"case-{n}{x}" in LISTED for x in ("-mid.mp4", ".mp4", ".jpg")) \
        and all("start" in s for s in c["segments"])


def log_summary(n):
    """log.md 末尾「## 汇总」下面的表：[(项目, 数, 说明)]"""
    p = CASES / n / "log.md"
    text = p.read_text(encoding="utf-8") if p.exists() else ""
    if "## 汇总" not in text:
        return []
    rows = []
    for ln in text.split("## 汇总", 1)[1].splitlines():
        if ln.startswith("## "):
            break
        cells = [x.strip() for x in ln.strip().strip("|").split("|")]
        if ln.startswith("|") and len(cells) >= 2 and not set(cells[0]) <= set("-: ") and cells[0] != "项目":
            rows.append((cells + ["", ""])[:3])
    return rows


def use_kind(u):
    """一条技术的类别：跟样片走，风格包跟它沉淀自的样片走，没样片的看 class（和 cases/tools/build.py 一致）"""
    r = u.get("ref")
    if not r:
        return u["class"]
    if r.startswith("pack:"):
        return json.loads((PACKS / r[5:] / "meta.json").read_text(encoding="utf-8"))["from"][0]
    return r[0]


def ref_link(r, by):
    if r.startswith("pack:"):
        return f'<a href="#packs">{both("风格包 " + r[5:], "pack " + r[5:])}</a>'
    return f'<a href="#{r}">{r} {both(*names(by[r])) if r in by else ""}</a>'


def case_html(n, c, by):
    segs, end = c["segments"], c["segments"][-1]["end"]
    lead_sec = dict.fromkeys("CTG", 0.0)
    for s in segs:
        lead_sec[s["lead"]] += s["end"] - s["start"]
    bar = "".join(f'<button type="button" class="cb k-{CASE_KIND[s["lead"]][0]}" style="flex-grow:{s["end"] - s["start"]:.2f}" data-i="{i}" '
                  f'aria-label="{i + 1} {esc(plain(s["title"]))}" title="{i + 1} {esc(plain(s["title"]))}"></button>' for i, s in enumerate(segs))
    toc = "".join(f'<li><button type="button" data-i="{i}" aria-pressed="{str(i == 0).lower()}"><i class="kd k-{CASE_KIND[s["lead"]][0]}"></i>'
                  f'<code>{mmss(s["start"])}</code>{esc(plain(s["title"]))}</button></li>' for i, s in enumerate(segs))
    cards = []
    for i, s in enumerate(segs):
        used = {use_kind(u) for u in s["uses"]}
        chips = "".join(f'<span class="kc k-{CASE_KIND[k][0]}{" on" if k in used else ""}{" lead" if k == s["lead"] else ""}">{both(CASE_KIND[k][1], CASE_KIND[k][2])}</span>' for k in "CTG")
        uses = "".join(f'<li><i class="kd k-{CASE_KIND[use_kind(u)][0]}" title="{esc(" / ".join(KIND[use_kind(u)][:2]))}"></i><span>{esc(plain(u["what"]))}</span>'
                       f'{ref_link(u["ref"], by) if u.get("ref") else ""}</li>' for u in sorted(s["uses"], key=lambda u: "CTG".index(use_kind(u))))
        note = f'<p class="cs-note"><b>{both("编排", "How it is built")}</b>{esc(plain(s["note"]))}</p>' if s.get("note") else ""
        swap = f'<p class="cs-swap"><b>{both("换掉会怎样", "Without it")}</b>{esc(plain(s["swap"]))}</p>' if s.get("swap") else ""
        cards.append(f'''          <section class="cs" data-i="{i}" data-s="{s["start"]:.2f}" data-e="{s["end"]:.2f}"{"" if i == 0 else " hidden"}>
            <p class="cs-time"><code>{mmss(s["start"])}–{mmss(s["end"])}</code>{both(f"第 {i + 1} 段", f"Part {i + 1}")}</p>
            <h4>{esc(plain(s["title"]))}<small>{esc(plain(s["content"]))}</small></h4>
            <div class="cs-kinds">{chips}</div>
            <ul class="cs-uses">{uses}</ul>
            {note}{swap}
          </section>''')
    split = "".join(f'<span class="k-{CASE_KIND[k][0]}" style="flex-grow:{lead_sec[k]:.2f}">{both(CASE_KIND[k][1], CASE_KIND[k][2])} {mmss(lead_sec[k])}</span>' for k in "CTG" if lead_sec[k])
    refs = sorted({u["ref"] for s in segs for u in s["uses"] if u.get("ref")} | {u["ref"] for x in c.get("extras", []) for u in x.get("uses", []) if u.get("ref")})
    usage = "".join(f'<tr><td>{esc(plain(u["item"]))}</td><td>{esc(plain(u["qty"]))}</td><td>{"—" if u.get("cost") is None else u["cost"]}</td></tr>' for u in c["usage"])
    logrows = "".join(f"<tr><td>{esc(plain(a))}</td><td>{esc(plain(b))}</td><td>{md_inline(x)}</td></tr>" for a, b, x in log_summary(n))
    logtab = f'<h5>{both("用时和用量（制作记录）", "Time and usage (production log)")}</h5><table class="cs-tab log">{logrows}</table>' if logrows else ""
    compare = "".join(f'<li><b>{esc(x["side"])}</b>{md_inline(x["text"])}</li>' for x in c["compare"])
    down = "".join(f"<li>{md_inline(d)}</li>" for d in c["downgrade"]) + "".join(
        f'<li><b>{both(f"第 {i + 1} 段", f"Part {i + 1}")} {esc(plain(s["title"]))}</b>{esc(plain(s["swap"]))}</li>' for i, s in enumerate(segs) if s.get("swap"))
    extras = "".join(f'<li>{x["count"]} × {x["sec"]}s · {esc(plain(x["what"]))}</li>' for x in c.get("extras", []))
    extras = f'<h5>{both("附带成片", "Extra cuts")}</h5><ul class="sum-list">{extras}</ul>' if extras else ""
    return f'''    <article class="case" data-case="{n}" data-ar="{c["ar"].replace(":", "x")}" hidden>
      <div class="case-main">
        <div class="case-screen"><video data-src="media/case-{n}-mid.mp4" data-poster="media/case-{n}.jpg" controls playsinline preload="none" aria-label="{esc(" / ".join(map(plain, case_names(c))))}"></video></div>
        <div class="case-bar" data-dur="{end:.2f}">{bar}<i class="cb-head" aria-hidden="true"></i></div>
        <p class="case-links"><a href="{esc(RELEASE_BASE)}case-{n}.mp4" target="_blank" rel="noopener" download>{both("下载原版 1080p", "Download 1080p")}</a><a href="{REPO}/tree/{BRANCH}/cases/{n}">{both("分镜脚本和代码", "Storyboard & code")}</a><a href="{REPO}/blob/{BRANCH}/cases/{n}/log.md">{both("制作记录", "Production log")}</a></p>
      </div>
      <div class="case-side">
        <p class="case-zh" lang="en">The part-by-part notes below are in Chinese only.</p>
        <ol class="case-toc">{toc}</ol>
        <div class="case-segs">
{chr(10).join(cards)}
        </div>
        <details class="case-sum">
          <summary>{both("整支汇总", "Whole-video summary")}</summary>
          <h5>{both("三种素材各占多少（按每段的主角算）", "Share of each kind of material (by each part's lead)")}</h5>
          <div class="sum-split">{split}</div>
          <h5>{both("用到的样片和风格包", "Samples and packs used")}</h5>
          <p class="sum-refs">{" ".join(ref_link(r, by) for r in refs)}</p>
          {extras}
          <h5>{both("生成用量（青水算力）", "Generation usage (credits)")}</h5>
          <table class="cs-tab">{usage}</table>
          {logtab}
          <h5>{both("和人工、过去的 AI 工具比", "Versus manual work and earlier AI tools")}</h5>
          <ul class="sum-list">{compare}</ul>
          <h5>{both("降级用法", "Simpler versions")}</h5>
          <ul class="sum-list">{down}</ul>
        </details>
      </div>
    </article>'''


def cases_html(styles):
    """「真实应用」一节：每个案例一张卡片，只加载封面；点开后下面出播放器（中版）和跟着进度切段的说明栏。数据读 cases/<名字>/case.json"""
    by = {s["id"]: s for s in styles}
    cards, arts = [], []
    for n, c in case_dirs():
        ready, k, segs = case_ready(n, c), CASE_KIND[c["lead"]], c["segments"]
        dur = segs[-1]["end"] if ready else sum(s["sec"] for s in segs)
        meta_line = f'<span class="kc k-{k[0]} on lead">{both(k[1], k[2])}</span><span>{c["ar"]} · {mmss(dur)}</span>'
        body = f'<span class="cc-body"><span class="cc-meta">{meta_line}</span><b>{both(*map(plain, case_names(c)))}</b><span class="cc-sum">{both(plain(c["summary"]), plain(c.get("en_summary") or c["summary"]))}</span></span>'
        if ready:
            cards.append(f'''      <button type="button" class="case-card" data-case="{n}" aria-pressed="false">
        <span class="cc-cover"><span class="cc-blur" style="background-image:url(media/case-{n}.jpg)"></span><img src="media/case-{n}.jpg" alt="" loading="lazy"><span class="cc-play" aria-hidden="true">▶</span></span>
        {body}
      </button>''')
            arts.append(case_html(n, c, by))
        else:
            cards.append(f'''      <div class="case-card soon">
        <span class="cc-cover"><span class="cc-soon">{both("制作中", "In production")}</span></span>
        {body}
      </div>''')
    return f'''    <div class="case-cards">
{chr(10).join(cards)}
    </div>
    <div class="case-stage" hidden>
{chr(10).join(arts)}
    </div>'''


def main():
    if "--font-packages" in sys.argv:
        print(" ".join(font_packages()))
        return
    styles = load_styles()
    ids = sample_ids(styles)
    if not ids:
        sys.exit("还没有渲染好的样片：先在 samples/ 下运行 batch.py")
    packs = pack_names()
    tpl = (HERE / "src" / "index.html").read_text(encoding="utf-8")
    fills = {
        "{{VERSION}}": VERSION, "{{REPO}}": REPO, "{{N_STYLES}}": str(len(styles)), "{{N_SAMPLES}}": str(len(ids)), "{{N_PACKS}}": str(len(packs)), "{{PACKS}}": packs_html(packs, {s["id"]: s for s in styles}),
        "{{GALLERY}}": gallery(styles, ids), "{{MATERIAL}}": material_html(styles, ids),
        "{{N_USES}}": str(sum(len(g["types"]) for g in by_use())), "{{N_C}}": str(sum(s["id"][0] == "C" for s in styles)), "{{N_T}}": str(sum(s["id"][0] == "T" for s in styles)),
        "{{N_G}}": str(sum(s["id"][0] == "G" for s in styles)),
        "{{HERO}}": hero_html(styles), "{{TEMPLATE}}": template_html(), "{{CASES}}": cases_html(styles),
    }
    for k, v in fills.items():
        tpl = tpl.replace(k, v)
    # 样式和脚本带上内容指纹，改了以后浏览器不会继续用缓存里的旧文件
    for name in ("site.css", "site.js"):
        tag = hashlib.sha256((HERE / "assets" / name).read_bytes()).hexdigest()[:10]
        tpl = tpl.replace(f'"assets/{name}"', f'"assets/{name}?v={tag}"')
    left = re.findall(r"{{[A-Z_]+}}", tpl)
    if left:
        sys.exit(f"模板里还有没填的占位符：{left}")
    (HERE / "index.html").write_text(tpl, encoding="utf-8")
    llms = (HERE / "src" / "llms.txt").read_text(encoding="utf-8")
    for k in re.findall(r"{{[A-Z_]+}}", llms):
        if k not in fills:
            sys.exit(f"src/llms.txt 里有不认识的占位符：{k}")
        llms = llms.replace(k, fills[k])
    (HERE / "llms.txt").write_text(llms, encoding="utf-8")
    if "--page" not in sys.argv:
        copy_media(ids, packs)
    make_fonts(tpl)
    size = sum(p.stat().st_size for p in HERE.rglob("*") if p.is_file() and "src" not in p.parts)
    print(f"写好 site/index.html：{len(ids)} 个样片，{len(packs)} 个风格包，{len(styles)} 种风格；整站 {size / 1e6:.1f} MB")


def copy_media(ids, packs):
    media = HERE / "media"
    media.mkdir(exist_ok=True)
    for p in media.glob("*"):   # 原版每次重拷；小版 media/s/ 留着，原版没变的 small.py 不重出
        if p.is_file():
            p.unlink()
    missing = 0   # 本地没下载的视频不拷，本地预览就只有静帧；线上发布时从 Release 下载
    for src, dst in [(SAMPLES / sid / f"{sid}-{ar}.{ext}", f"{sid}-{ar}.{ext}") for sid in ids for ar in ("16x9", "9x16") for ext in ("mp4", "jpg")] + \
            [(PACKS / n / "demo" / f"{n}-{a[0]}-{ar}.{ext}", f"pack-{n}-{a[0]}-{ar}.{ext}")
             for n in packs for a in pack_accents(n) for ar in ("16x9",) for ext in ("mp4", "jpg")] + \
            [(PACKS / n / "demo" / f"{n}-{a[0]}-media-{ar}.{ext}", f"pack-{n}-{a[0]}-media-{ar}.{ext}")
             for n in packs if pack_has_media(n) for a in pack_accents(n) for ar in ("16x9",) for ext in ("mp4", "jpg")]:
        if src.exists():
            shutil.copy2(src, media / dst)
        else:
            missing += 1
    for name, rec in LISTED.items():   # 案例的成片和封面：cases/<名字>/media/ → media/case-…（已下载的才拷）
        if name.startswith("case-") and (REPO_DIR / rec["path"]).exists():
            shutil.copy2(REPO_DIR / rec["path"], media / name)
    if missing:
        print(f"本地缺 {missing} 个视频，预览里只有静帧；要看视频先跑 python3 scripts/media.py pull")
    small.main()   # 卡片用的小视频、小静帧 → media/s/


# 页面用的字体：(@fontsource 包, 字重, 输出名, 是否只要拉丁字符)
FONTS = [("noto-sans-sc", 400, "sans-400", False), ("noto-sans-sc", 700, "sans-700", False),
         ("noto-serif-sc", 900, "serif-900", False),
         ("jetbrains-mono", 400, "mono-400", True), ("jetbrains-mono", 700, "mono-700", True)]


def font_packages():
    deps = json.loads((SAMPLES / "package.json").read_text(encoding="utf-8"))["dependencies"]
    return [f"@fontsource/{pkg}@{deps['@fontsource/' + pkg]}" for pkg in dict.fromkeys(f[0] for f in FONTS)]


def make_fonts(tpl):
    if not FONTSRC.exists():
        sys.exit("缺字体：先在 samples/ 下运行 npm install")
    fonts = HERE / "fonts"
    fonts.mkdir(exist_ok=True)
    chars = page_chars(tpl)
    ascii_ = {c for c in chars if ord(c) < 0x250}
    for pkg, w, name, latin in FONTS:
        n = make_font(pkg, w, ascii_ if latin else chars, fonts / f"{name}.woff2")
        print(f"字体 {name}：{n} 个分片 → {(fonts / f'{name}.woff2').stat().st_size / 1e3:.0f} KB")


if __name__ == "__main__":
    main()
