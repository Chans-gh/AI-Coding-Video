"""样片母版检索与取图。命令行用法见仓库 asset-library/README.md。"""
import argparse
import hashlib
import json
import os
import sys
from pathlib import Path

from PIL import Image

SAMPLES = Path(__file__).resolve().parents[1]
ROOT = Path(os.environ.get("AICV_LIBRARY") or SAMPLES.parent / "asset-library").expanduser().resolve()


def catalog():
    path = ROOT / "catalog.json"
    if not path.is_file():
        raise FileNotFoundError("未找到 asset-library/catalog.json，请用 AICV_LIBRARY 指向母版库目录")
    return json.loads(path.read_text(encoding="utf-8"))


def lookup(data, key):
    name, sep, crop = key.partition("#")
    entry = data["items"].get(name)
    if not entry or (sep and crop not in entry.get("crops", {})):
        raise ValueError(f"找不到母版或裁切名 {key}，用 library.py find / show 查可用名称")
    path = (ROOT / entry["file"]).resolve()
    if not path.is_relative_to(ROOT) or path.suffix != ".png":
        raise ValueError(f"母版路径无效 {name}")
    if hashlib.sha256(path.read_bytes()).hexdigest() != entry["sha256"]:
        raise ValueError(f"母版校验失败 {name}")
    box = entry.get("crops", {}).get(crop)
    if sep:
        x, y, w, h = box
        width, height = entry["size"]
        if min(x, y) < 0 or min(w, h) <= 0 or x+w > width or y+h > height:
            raise ValueError(f"裁切越界 {key}")
    return entry, path, box


def provenance(key, entry, box):
    origin = {"id": key, "version": entry["version"], "sha256": entry["sha256"]}
    if box:
        origin["crop"] = box
    return origin


def resolve(key):
    """返回母版或原尺寸裁图路径、来源指纹、资产卡。只在 out/ 缓存裁图。"""
    entry, path, box = lookup(catalog(), key)
    if box:
        x, y, w, h = box
        out = SAMPLES / "out" / "library" / entry["sha256"] / f"{x}-{y}-{w}-{h}.png"
        out.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(path) as im:
            im.crop((x, y, x+w, y+h)).save(out)
        path = out
    return path, provenance(key, entry, box), entry


def check(data):
    paths = set()
    count = 0
    for name, item in data["items"].items():
        entry, path, _ = lookup(data, name)
        if path in paths or not all(item.get(k) for k in ("name", "version", "prompt", "avoid", "category")):
            raise ValueError(f"重复文件或资产卡不完整 {name}")
        paths.add(path)
        with Image.open(path) as im:
            im.load()
            if im.format != "PNG" or list(im.size) != entry["size"] or im.info or im.getexif():
                raise ValueError(f"格式、尺寸或元数据异常 {name}")
        for crop in entry.get("crops", {}):
            lookup(data, name + "#" + crop)
            count += 1
    extra = set(ROOT.rglob("*.png")) - paths
    if extra:
        raise ValueError(f"未登记的 PNG 文件 {sorted(extra)}")
    print(f"✓ {len(paths)} 张母版，{count} 个裁切位置")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    sub.add_parser("find", help="按名称、用途或编号检索").add_argument("words", nargs="*")
    sub.add_parser("show", help="查看卡片、提示词与裁切名").add_argument("id")
    sub.add_parser("path", help="打印原图或裁切图的本机路径").add_argument("id")
    sub.add_parser("check", help="校验全部母版")
    args = parser.parse_args()
    if args.action == "path":
        print(resolve(args.id)[0])
        return
    data = catalog()
    if args.action == "check":
        check(data)
    elif args.action == "show":
        print(json.dumps(lookup(data, args.id)[0], ensure_ascii=False, indent=2))
    else:
        found = 0
        for name, item in data["items"].items():
            tags = " ".join(item["tags"])
            line = f"{name}  {item['category']} · {item['name']}  {tags}"
            if all(word.casefold() in (line + " " + item["prompt"]).casefold() for word in args.words):
                print(line)
                found += 1
        if not found:
            print("没有匹配项，可减少关键词或按类别查找。")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(f"✗ {exc}")
