"""实跑对照：把一句真实指令交给一个全新的 AI 编程助手，原样留档；再给一条改片意见，接着同一个对话出第二版。

  python3 cases/before-after/run.py <案例> <步名> <指令文件> [--next] [--cap 美元]
  python3 cases/before-after/run.py <案例> --compare <第一版.mp4> <第二版.mp4>    # 逐帧核对改了哪几段

- 案例目录 cases/before-after/<案例>/：inputs/ 是给助手的素材，prompts/ 是指令原文，runs/<步名>/ 是留档
- 工作目录 ~/practice/<案例>/video（仓库外），起点只有「素材」和本仓库的 Skill（skills/ai-coding-video）
- 隔开：助手在单独的挂载空间里跑，用空目录盖住各仓库、别的练习和别的对话记录
- 权限用自动模式（auto），不跳过权限检查；被拦的动作照实留在记录里
- 不给任何密钥（KEEP_ENV 之外名字像密钥的环境变量都去掉）；要用生成服务的案例以后另加开关
- 失败即停：撞额度、报错、超过费用上限都退出码非 0，不重试；撞额度且一步没跑的不留记录（退出码 75）
- 进仓库的只有 prompt.txt、result.md、summary.json、tree.txt；对话流和工作目录压缩包、成片不进（.gitignore）
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SKILL = ROOT / "skills/ai-coding-video"
BASE_DIR = Path.home() / "practice"
MODEL = os.environ.get("AICV_RUN_MODEL", "")      # 不设就用助手的默认模型
EFFORT = os.environ.get("AICV_RUN_EFFORT", "medium")
SKIP_DIRS = {"node_modules", "__pycache__", ".cache"}
SECRET = re.compile(r"(API_KEY|_SECRET|SECRET_|PASSWORD|GH_TOKEN|GITHUB_TOKEN|GDRIVE|ACCESS_KEY|CLOUDSDK_AUTH)")
KEEP_ENV = ("ANTHROPIC_API_KEY",)
# 盖住：练习总目录、仓库所在目录、别的对话记录和临时文件；只把本案例的两处挂回来
ISOLATE = r'''set -e
W="$1"; P="$2"; B="$3"; R="$4"; shift 4
S=$(mktemp -d /tmp/iso.XXXXXX); mkdir -p "$S/w" "$S/p"
mount --bind "$(dirname "$W")" "$S/w"; mount --bind "$P" "$S/p"
mount -t tmpfs tmpfs "$B"; mkdir -p "$(dirname "$W")"; mount --move "$S/w" "$(dirname "$W")"
mount -t tmpfs tmpfs "$HOME/.claude/projects"; mkdir -p "$P"; mount --move "$S/p" "$P"
for d in "$HOME/.claude/file-history" "$HOME/.claude/shell-snapshots" /tmp/claude-0 "$R"; do
  [ -d "$d" ] && mount -t tmpfs tmpfs "$d"
done
rmdir "$S/w" "$S/p" "$S"
cd "$W"; exec "$@"
'''


def proj_of(work):
    return Path.home() / ".claude/projects" / re.sub(r"[^A-Za-z0-9]", "-", str(work))


def tree(work):
    rows = []
    for dp, dns, fns in os.walk(work):
        dns[:] = sorted(d for d in dns if d not in SKIP_DIRS and not (Path(dp) == work and d == ".claude"))
        for f in sorted(fns):
            p = Path(dp) / f
            rows.append(f"{p.relative_to(work).as_posix()}\t{p.stat().st_size}\t{hashlib.sha256(p.read_bytes()).hexdigest()[:16]}")
    return rows


def events(stream):
    for line in stream.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            yield json.loads(line)
        except ValueError:
            pass


def run(a):
    case, work = HERE / a.case, BASE_DIR / a.case / "video"
    out = case / "runs" / a.step
    if out.exists():
        sys.exit(f"{out} 已存在，换个步名")
    prev = None
    if a.next:
        steps = sorted((case / "runs").glob("*/summary.json"), key=lambda p: p.stat().st_mtime)
        if not steps:
            sys.exit("还没跑过第一步")
        prev = json.loads(steps[-1].read_text(encoding="utf-8"))
        if prev["is_error"]:
            sys.exit(f"上一步 {prev['step']} 没跑成，先处理再接着跑")
    elif work.exists():
        sys.exit(f"{work} 已存在")
    else:
        work.mkdir(parents=True)
        if (case / "inputs").exists():
            shutil.copytree(case / "inputs", work / "素材")
        shutil.copytree(SKILL, work / ".claude/skills/ai-coding-video", ignore=shutil.ignore_patterns(*SKIP_DIRS))
    text = (case / "prompts" / a.prompt).read_text(encoding="utf-8").strip()
    out.mkdir(parents=True)
    (out / "prompt.txt").write_text(text + "\n", encoding="utf-8")
    proj = proj_of(work)
    proj.mkdir(parents=True, exist_ok=True)
    env = {k: v for k, v in os.environ.items() if k in KEEP_ENV or not SECRET.search(k)}
    args = ["claude", "-p", "--effort", EFFORT, "--permission-mode", "auto", "--setting-sources", "project",
            "--output-format", "stream-json", "--verbose", "--max-budget-usd", str(a.cap)]
    args += (["--model", MODEL] if MODEL else []) + (["--resume", prev["session_id"]] if prev else [])
    iso = ["unshare", "-m", "--propagation", "private", "sh", "-c", ISOLATE, "sh", str(work), str(proj), str(BASE_DIR), str(ROOT.parent)]
    before = {r.split("\t")[0]: r for r in tree(work)}
    t0 = time.time()
    with open(out / "stream.jsonl", "w") as so, open(out / "err.txt", "w") as se:
        rc = subprocess.run(iso + args + [text], cwd=work, env=env, stdout=so, stderr=se, stdin=subprocess.DEVNULL).returncode
    wall = time.time() - t0
    res = next((d for d in reversed(list(events(out / "stream.jsonl"))) if d.get("type") == "result"), {})
    if res.get("api_error_status") == 429 and (res.get("num_turns") or 0) <= 1:
        shutil.rmtree(out)
        if not prev:
            shutil.rmtree(work.parent)
            shutil.rmtree(proj, ignore_errors=True)
        print(f"额度用完，没跑：{res.get('result')}")
        sys.exit(75)
    rows = tree(work)
    (out / "tree.txt").write_text("\n".join(rows) + "\n", encoding="utf-8")
    new = {r.split("\t")[0]: r for r in rows}
    with tarfile.open(out / "workspace.tar.gz", "w:gz") as t:
        t.add(work, arcname="video", filter=lambda ti: None if set(Path(ti.name).parts) & (SKIP_DIRS | {".claude"}) else ti)
    cum = res.get("total_cost_usd") or 0
    summ = {"case": a.case, "step": a.step, "how": "接着上一步的对话" if prev else "全新的对话",
            "time": time.strftime("%Y-%m-%d %H:%M %z", time.localtime(t0)), "session_id": res.get("session_id"),
            "is_error": bool(rc or res.get("is_error") or not res), "subtype": res.get("subtype"), "exit": rc,
            "minutes": round(wall / 60, 1), "turns": res.get("num_turns"),
            "cost_usd": round(cum - (prev["session_cost_usd"] if prev else 0), 3), "session_cost_usd": round(cum, 3), "cap_usd": a.cap,
            "skill_version": re.search(r"^version: (\S+)", (SKILL / "SKILL.md").read_text(encoding="utf-8"), re.M).group(1),
            "files": sorted([f"+ {k}" for k in new if k not in before] + [f"~ {k}" for k in new if k in before and before[k] != new[k]]
                            + [f"- {k}" for k in before if k not in new], key=lambda x: x[2:])}
    (out / "summary.json").write_text(json.dumps(summ, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (out / "result.md").write_text((res.get("result") or "（没有回复）") + "\n", encoding="utf-8")
    print(f"{a.case}/{a.step}：{summ['minutes']} 分钟，{summ['turns']} 轮，${summ['cost_usd']}，出错 {summ['is_error']}（{summ['subtype']}）")
    print("\n".join(f for f in summ["files"] if f.endswith((".mp4", ".wav"))), "\n---\n", res.get("result") or "", sep="")
    sys.exit(1 if summ["is_error"] else 0)


def compare(a):
    """两版逐帧求 PSNR：40 dB 以上算没变（重新编码的误差），连续低于 40 的合成一段；音轨另比时长和样本"""
    f1, f2 = a.compare
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f1, "-i", f2, "-lavfi", "[0:v][1:v]psnr=stats_file=-", "-f", "null", "-"],
                       capture_output=True, text=True)
    vals = [float("inf") if m == "inf" else float(m) for m in re.findall(r"psnr_avg:(\S+)", r.stdout)]
    fps = eval(subprocess.run(["ffprobe", "-v", "0", "-select_streams", "v", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", f1],
                              capture_output=True, text=True).stdout.strip())
    spans, cur = [], None
    for i, v in enumerate(vals + [float("inf")]):
        if v < 40 and i < len(vals):
            cur = [cur[0], i, min(cur[2], v)] if cur else [i, i, v]
        elif cur:
            spans.append(cur), (cur := None)
    if not vals:
        sys.exit("比不了：" + r.stderr[-500:])
    merged = []
    for s in spans:                       # 间隔不到 0.3 秒的算同一段
        if merged and s[0] - merged[-1][1] < fps * 0.3:
            merged[-1] = [merged[-1][0], s[1], min(merged[-1][2], s[2])]
        else:
            merged.append(s)
    n = sum(v < 40 for v in vals)
    print(f"{len(vals)} 帧，{fps:g} fps；变了 {n} 帧（{n / len(vals):.0%}）")
    for s in merged:
        print(f"  {s[0] / fps:.2f}–{(s[1] + 1) / fps:.2f} 秒，最低 {s[2]:.1f} dB")
    for f in (f1, f2):
        h = subprocess.run(["ffmpeg", "-v", "0", "-i", f, "-map", "0:a", "-f", "md5", "-"], capture_output=True, text=True).stdout.strip()
        d = subprocess.run(["ffprobe", "-v", "0", "-show_entries", "format=duration,size:stream=width,height", "-of", "csv=p=0", f],
                           capture_output=True, text=True).stdout.split()
        print(f"  {Path(f).name}：{' '.join(d)}，音轨 {h}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("case"), ap.add_argument("step", nargs="?"), ap.add_argument("prompt", nargs="?")
    ap.add_argument("--next", action="store_true"), ap.add_argument("--cap", type=float, default=5)
    ap.add_argument("--compare", nargs=2, metavar=("第一版", "第二版"))
    a = ap.parse_args()
    if a.compare:
        return compare(a)
    if not a.prompt:
        ap.error("要写步名和指令文件")
    run(a)


if __name__ == "__main__":
    main()
