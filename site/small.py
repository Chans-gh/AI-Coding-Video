"""给介绍页出缩略版与网页流畅播放版：python3 site/small.py

读 site/media/ 里的原版 *.mp4、*.jpg（1080p），按用途输出两档并做 sha256 增量缓存（原版没变就不重出）：
- site/media/s/：卡片缩略版（样片长边 768、风格包 1280，H.264 CRF 27 + 64k AAC）与小静帧；
- site/media/m/：首页轮播（HERO）与 Lightbox 放大弹窗共用的网页流畅播放版（长边 1280，H.264 CRF 27 + 80k AAC，+faststart；原版 ≤ 500 KB 直接复用不重压，压后更大也留原版；另含 HERO 的 1280 宽静帧）。
真正的 CRF 18 高画质原版 1080p 保留在 GitHub Release「media」，弹窗和案例区提供原片直链下载；
在 GitHub Actions（GITHUB_ACTIONS=true）构建 Pages 时，生成完 s/ 与 m/ 后自动清理 site/media/ 根目录的冗余原版副本，将整站产物稳控在 1 GB 以内。
需要 ffmpeg（找不到就用 imageio-ffmpeg 自带的）。
"""
import hashlib
import json
import os
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
MEDIA = HERE / "media"
OUT = MEDIA / "s"
MID_OUT = MEDIA / "m"
# 长边像素：卡片最宽显示约 370 CSS 像素，风格包演示片约 660，都按 2 倍屏留余量
LONG = {"card": 768, "pack": 1280}
CRF = 27
WEB_LONG = 1280
WEB_CRF = 27
WEB_PASSTHROUGH = 500_000     # 原版 ≤ 500 KB 直接复用，不重复转码
# 首页轮播的样片，按这个顺序排，第一支是默认；site/build.py 也读这里
HERO = ("T-001", "G-005", "C-001")
HERO_LONG = 1280


def ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def scale(name, long=None):
    long = long or LONG["pack" if name.startswith("pack-") else "card"]
    short = long * 9 // 16
    w, h = (short, long) if "9x16" in name else (long, short)
    return f"scale={w}:{h}:flags=lanczos"


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def job(src, out=OUT, long=None, seen=None, web=False):
    """出一份派生文件；返回 (文件名, 这次新出了没有, 记录)。记录 = 原版 sha256 + 参数，一致则跳过。"""
    dst = out / src.name
    if web and src.suffix == ".mp4":
        orig_sz = src.stat().st_size
        if orig_sz <= WEB_PASSTHROUGH:
            rec = sha256(src) + " web-copy"
            if dst.exists() and rec == (seen or {}).get(src.name):
                return src.name, False, rec
            shutil.copy2(src, dst)
            return src.name, True, rec
        args = ["-vf", scale(src.name, WEB_LONG), "-c:v", "libx264", "-preset", "fast", "-crf", str(WEB_CRF),
                "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "80k", "-movflags", "+faststart", "-threads", "2"]
        rec = sha256(src) + " web " + " ".join(args)
        if dst.exists() and rec == (seen or {}).get(src.name):
            return src.name, False, rec
        tmp = dst.with_name(f".tmp-{dst.name}")
        subprocess.run([ffmpeg(), "-y", "-loglevel", "error", "-i", str(src), *args,
                        "-map_metadata", "-1", "-f", "mp4", str(tmp)], check=True)
        if tmp.stat().st_size >= orig_sz:
            tmp.unlink()
            shutil.copy2(src, dst)
        else:
            tmp.replace(dst)
        return src.name, True, rec

    if src.suffix == ".mp4":
        args = ["-vf", scale(src.name, long), "-c:v", "libx264", "-preset", "slow", "-crf", str(CRF), "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", "-threads", "2"]
    else:
        args = ["-vf", scale(src.name, long), "-q:v", "4", "-update", "1", "-frames:v", "1"]
    rec = sha256(src) + " " + " ".join(args)
    if dst.exists() and (rec == (seen or {}).get(src.name) or
                         (src.name not in (seen or {}) and dst.stat().st_mtime >= src.stat().st_mtime)):
        return src.name, False, rec
    tmp = dst.with_name(f".tmp-{dst.name}")
    subprocess.run([ffmpeg(), "-y", "-loglevel", "error", "-i", str(src), *args, "-map_metadata", "-1", "-f",
                    "mp4" if src.suffix == ".mp4" else "image2", str(tmp)], check=True)
    tmp.replace(dst)
    return src.name, True, rec


def main():
    srcs = sorted(p for p in MEDIA.glob("*") if p.suffix in (".mp4", ".jpg") and not p.name.startswith("case-"))   # 案例成片自带中版，不出小版
    if not srcs:
        sys.exit("site/media/ 里没有视频和静帧：先跑 site/build.py（线上由 pages.yml 下载）")
    hero_jpgs = [p for p in srcs if p.suffix == ".jpg" and p.stem in {f"{h}-16x9" for h in HERO}]
    web_mp4s = [p for p in srcs if p.suffix == ".mp4" and not p.name.startswith("pack-")]
    mid_keep = hero_jpgs + web_mp4s
    jobs = ([(p, OUT, None, False) for p in srcs]
            + [(p, MID_OUT, HERO_LONG, False) for p in hero_jpgs]
            + [(p, MID_OUT, WEB_LONG, True) for p in web_mp4s])
    for out, keep in ((OUT, srcs), (MID_OUT, mid_keep)):
        out.mkdir(exist_ok=True)
        names = {p.name for p in keep}
        for p in out.glob("*"):   # 原版已不在的派生文件删掉（记录文件 .src.json 留着）
            if p.name not in names and p.name != ".src.json":
                p.unlink()
    seen = {}
    for out in (OUT, MID_OUT):
        try:
            seen[out] = json.loads((out / ".src.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            seen[out] = {}
    with ThreadPoolExecutor(max(1, (os.cpu_count() or 2) // 2)) as ex:
        res = list(ex.map(lambda j: (j[1], *job(j[0], j[1], j[2], seen=seen[j[1]], web=j[3])), jobs))
    done = sum(made for _, _, made, _ in res)
    for out in seen:   # 只记这次还在的
        recs = {name: rec for o, name, _, rec in res if o == out}
        (out / ".src.json").write_text(json.dumps(recs, ensure_ascii=False, indent=0, sort_keys=True), encoding="utf-8")
    big = sum(p.stat().st_size for p in srcs)
    small = sum((OUT / p.name).stat().st_size for p in srcs)
    mid_sz = sum((MID_OUT / p.name).stat().st_size for p in mid_keep)
    print(f"派生 {len(jobs)} 个（新出 {done} 个）：原版 {big / 1e6:.0f} MB → 卡片 s/ {small / 1e6:.0f} MB，流畅版 m/ {mid_sz / 1e6:.0f} MB")

    # CI 发布到 GitHub Pages 时清理 site/media/ 根目录冗余原版副本（原版 1080p 由 Release 直链提供下载）
    if os.environ.get("GITHUB_ACTIONS") == "true":
        keep_root = {"C-044-16x9.jpg"}
        removed = 0
        for p in list(MEDIA.iterdir()):
            if not p.is_file():
                continue
            if p.name in keep_root or (p.name.startswith("case-") and (p.name.endswith("-mid.mp4") or p.suffix == ".jpg")):
                continue
            removed += p.stat().st_size
            p.unlink()
        live_sz = sum(f.stat().st_size for f in MEDIA.rglob("*") if f.is_file())
        print(f"CI 清理冗余原版 {removed / 1e6:.0f} MB，Pages site/media/ 实占 {live_sz / 1e6:.0f} MB")


if __name__ == "__main__":
    main()
