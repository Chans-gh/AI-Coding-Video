"""实跑对照：把一句真实指令交给一个全新的 AI 编程助手，原样留档；再给一条改片意见，接着同一个对话出第二版。

  python3 cases/before-after/run.py <案例> <步名> <指令文件> [--next] [--cap 美元] [--sample 编号] [--credits 青水算力]
  python3 cases/before-after/run.py <案例> --compare <第一版.mp4> <第二版.mp4>    # 逐帧核对改了哪几段

- 案例目录 cases/before-after/<案例>/：inputs/ 是给助手的素材，prompts/ 是指令原文，runs/<步名>/ 是留档
- 工作目录 ~/practice/<案例>/video（仓库外），起点只有「素材」和本仓库的 Skill（skills/ai-coding-video）
- 隔开：助手在单独的挂载空间里跑，用空目录盖住各仓库、别的练习和别的对话记录
- 权限用自动模式（auto），不跳过权限检查；被拦的动作照实留在记录里
- 不给任何密钥（KEEP_ENV 之外名字像密钥的环境变量都去掉）
- --sample：按样片规格做。工作目录里先放好出片工具（AICV_BASE 指的目录里的 samples/，默认 ~/practice-base）、公共领域曲库、
  资产库（G 类）和「项目约定.md」填好编号的一份（存成 CLAUDE.md，助手开工自动读到）；指令本身仍是普通人的话
- --credits：开生成通道。助手那边只有 gen_client.py，把任务写成文件；本脚本在外面核对剩余算力、调 scripts/providers/qingshui.py、
  把结果放回去。助手拿不到 Key，超过上限的任务直接退回。每次扣了多少记在 runs/<步名>/credits.json；上限按整个案例累计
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
import threading
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SKILL = ROOT / "skills/ai-coding-video"
BASE_DIR = Path.home() / "practice"
MODEL = os.environ.get("AICV_RUN_MODEL", "")      # 不设就用助手的默认模型
EFFORT = os.environ.get("AICV_RUN_EFFORT", "medium")
BASE = Path(os.environ.get("AICV_BASE") or Path.home() / "practice-base")      # 出片工具（samples/ 连同 node_modules）
SKIP_DIRS = {"node_modules", "__pycache__", ".cache", ".gen", "asset-library", "音乐库"}
QUIET = ("samples/lib/", "samples/tools/", "samples/remotion/", "samples/out/")   # 清单里不列；lib、tools 被改了另外报
SPEC = {"C": "纯代码样片：时长 6–10 秒，`meta.json` 写 `\"multi_shot\": true`；画面全部用代码画，不用图片、视频；声音只用 `lib/synth.py` 合成，不用曲库、旁白",
        "T": "数据样片：时长 20–30 秒，`meta.json` 写 `\"extended\": true`；数据放 `assets/`、由代码读出来画，画面其余部分用代码画；配乐用「音乐库」里的",
        "G": "生成素材样片：时长 20–30 秒，`meta.json` 写 `\"extended\": true`；可以生图、生视频、合成旁白，其余用代码画；配乐用「音乐库」里的"}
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


def scaffold(work, sid, credits):
    """样片工程：出片工具、曲库、资产库、项目约定"""
    shutil.copytree(BASE / "samples", work / "samples", symlinks=True)
    lib, rows = work / "音乐库", []
    if sid[0] != "C":
        lib.mkdir()
        for p in sorted((ROOT / "samples").glob("[TG]-*/assets.json")):
            for i in json.loads(p.read_text(encoding="utf-8"))["items"]:
                src = p.parent / i["file"]
                if i.get("kind") in ("配乐", "音效") and i.get("license") == "CC0 1.0" and i.get("download") and src.exists():
                    h = hashlib.sha256(src.read_bytes()).hexdigest()
                    if h not in [r["h"] for r in rows]:
                        f = f"{'bgm' if i['kind'] == '配乐' else 'sfx'}-{len(rows) + 1:02d}-{re.sub(r'[^A-Za-z0-9]+', '-', i.get('title', ''))[:36].strip('-')}{src.suffix}"
                        shutil.copy(src, lib / f)
                        d = subprocess.run(["ffprobe", "-v", "0", "-show_entries", "format=duration", "-of", "csv=p=0", str(src)], capture_output=True, text=True).stdout
                        rows.append({"h": h, "file": f, "秒": round(float(d), 1), **{k: i[k] for k in ("kind", "title", "source", "download", "license", "author", "credit") if k in i}})
        for x in rows:
            x.pop("h")
        (lib / "清单.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    if sid[0] == "G":
        shutil.copytree(ROOT / "asset-library", work / "asset-library")
    if credits:
        shutil.copy(HERE / "gen_client.py", work / "samples/gen_client.py")
    gen = (HERE / "项目约定-生成.md").read_text(encoding="utf-8").replace("{算力}", f"{credits:g}") if credits else "这一支没有开生成服务，不要生图、生视频、合成旁白。\n"
    txt = (HERE / "项目约定.md").read_text(encoding="utf-8")
    case = HERE / work.parent.name                 # 案例目录里可放「规格.txt」（换掉这一类的默认规格）和「约定.md」（本条的例外，接在最后）
    spec = (case / "规格.txt").read_text(encoding="utf-8").strip() if (case / "规格.txt").exists() else SPEC[sid[0]]
    if (case / "约定.md").exists():
        gen += "\n" + (case / "约定.md").read_text(encoding="utf-8")
    (work / "CLAUDE.md").write_text(txt.replace("{规格}", spec).replace("{生成}", gen).replace("{编号}", sid), encoding="utf-8")


def price(job):
    """按实测单价先估一笔，拿来卡上限；实际以服务返回的为准"""
    if job["type"] == "image":
        return 1
    if job["type"] == "tts":
        return max(1, len(job.get("text", "")) * 60 / 1e6)
    sec = float(job.get("params", {}).get("duration", 5))
    return sec * (2 if job.get("model") == "Doubao-Seedance-2.0" else 1.5)


def fix_link(f):
    """服务有时把临时下载链接当文件内容写下来：按链接取回真文件，不再扣算力"""
    if f.stat().st_size < 4000 and f.read_bytes()[:4] == b"http":
        url, tmp = f.read_text().strip(), f.with_suffix(".part")
        r = subprocess.run(["curl", "-fsSL", "--retry", "3", "--max-time", "120", "-o", str(tmp), "-K", "-"], input=f'url = "{url}"', text=True, capture_output=True)
        if r.returncode:
            raise RuntimeError("服务返回的是链接，按链接没取回来")
        tmp.rename(f)


class Broker(threading.Thread):
    """生成通道：盯着 <工作目录>/.gen/*.req.json，一个任务一个线程"""

    def __init__(self, work, cap, used, log):
        super().__init__(daemon=True)
        self.work, self.cap, self.used, self.log, self.rows = work.resolve(), cap, used, log, []
        self.dir, self.lock, self.stop = work / ".gen", threading.Lock(), False
        self.dir.mkdir(exist_ok=True)
        self.skill = os.environ.get("QINGSHUI_SKILL") or str(next(ROOT.parent.glob("[aA][iI]-[vV]ideo-[pP]roject")) / ".claude/skills/qingshui")
        self.shared = {}

    def share(self, f):
        """参考图要公开链接：用青水自己的分享上传，同一张图只传一次；这一步跑完由 cleanup 撤回"""
        h = hashlib.sha256(Path(f).read_bytes()).hexdigest()
        with self.lock:
            if h not in self.shared:
                r = subprocess.run(["node", f"{self.skill}/scripts/api.js", "share", str(f), "--name", "ref"], capture_output=True, text=True, timeout=120)
                m, k = re.search(r"分享成功: (\S+)", r.stdout), re.search(r"hash: ([0-9a-f]+)", r.stdout)
                if r.returncode or not m or not k:
                    raise RuntimeError("参考图没传上去，还没开始生成，不扣算力")
                self.shared[h] = (m[1], k[1])
            return self.shared[h][0]

    def cleanup(self):
        for _, k in self.shared.values():
            r = subprocess.run(["node", f"{self.skill}/scripts/api.js", "unshare", k], capture_output=True, text=True)
            if r.returncode:
                print(f"参考图没撤回：{k}")

    def run(self):
        while not self.stop:
            for q in self.dir.glob("*.req.json"):
                t = q.rename(q.with_suffix(".taken"))
                threading.Thread(target=self.one, args=(t,), daemon=True).start()
            time.sleep(.5)

    def one(self, f):
        rid, est, row = f.name.split(".")[0], 0, None
        try:
            req = json.loads(f.read_text(encoding="utf-8"))
            job, out = req["job"], Path(req["out"]).resolve()
            for p in [out, *map(Path, job.get("refs") or [])]:
                if not p.resolve().is_relative_to(self.work):
                    raise RuntimeError(f"{p} 不在项目里")
            if job["type"] not in ("image", "video", "tts"):
                raise RuntimeError("只有生图、生视频、语音合成；矢量图请直接写 SVG")
            est = price(job)
            with self.lock:
                if self.used + est > self.cap + 1e-6:
                    raise RuntimeError(f"超过算力上限：已用约 {self.used:g}，这个任务约 {est:g}，上限 {self.cap:g}")
                self.used += est
                row = {"id": job["id"], "type": job["type"], "model": job.get("model"), "credits": est, "ok": False}
                self.rows.append(row)
            if job.get("refs"):
                job["refs"] = [self.share(p) for p in job["refs"]]
            jf = self.dir / f"{rid}.job.json"
            jf.write_text(json.dumps(job, ensure_ascii=False), encoding="utf-8")
            r = subprocess.run([sys.executable, str(ROOT / "scripts/providers/qingshui.py"), str(jf), str(out)], capture_output=True, text=True, timeout=1500,
                               env={**os.environ, "QINGSHUI_SKILL": self.skill})
            glog = out / "gen/log.json"
            if glog.exists():
                e = [x for x in json.loads(glog.read_text(encoding="utf-8")) if x.get("id") == job["id"]]
                if e and isinstance(e[-1].get("quota_cost"), (int, float)):
                    with self.lock:
                        self.used += e[-1]["quota_cost"] - est
                        row["credits"] = e[-1]["quota_cost"]
            if r.returncode:
                say = [x for x in (r.stderr + "\n" + r.stdout).splitlines() if "❌" in x or "任务失败" in x]
                raise RuntimeError(re.sub(r"https?://\S+", "<链接>", "\n".join(say)[:600] or (r.stderr or r.stdout)[-600:]))
            got = json.loads(r.stdout.strip().splitlines()[-1])
            fix_link(Path(got["file"]))
            row["ok"], res = True, {"ok": True, "out": got}
        except Exception as e:
            res = {"ok": False, "error": str(e)}
            log = Path(req["out"]) / "gen/log.json" if row else None
            if row and job["type"] != "tts" and not (log.exists() and any(x.get("id") == job["id"] and x.get("task_id") for x in json.loads(log.read_text(encoding="utf-8")))):
                with self.lock:                # 服务那边没建任务：没开始生成，不计算力
                    self.used -= row["credits"]
                    row["credits"] = 0
                res["error"] += "\n（没建成任务，不扣算力）"
            if row:
                row["error"] = str(e)[-300:]
        res["used"], res["cap"] = round(self.used, 2), self.cap
        self.log.write_text(json.dumps({"cap": self.cap, "used": round(self.used, 2), "rows": self.rows}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        tmp = self.dir / f"{rid}.tmp"
        tmp.write_text(json.dumps(res, ensure_ascii=False), encoding="utf-8")
        tmp.rename(self.dir / f"{rid}.res.json")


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


def fork(case, work, step):
    """回到 <step> 刚做完的样子：文件从留档还原，对话截到那一步为止，之后的版本和意见都看不到。返回放回原样的函数"""
    prev = json.loads((case / "runs" / step / "summary.json").read_text(encoding="utf-8"))
    proj, keep = proj_of(work), BASE_DIR / f"_fork-{case.name}"        # keep 在隔离区外，助手看不到
    keep.mkdir()
    work.rename(keep / "video"), proj.rename(keep / "proj")
    shutil.copytree(keep / "video", work, symlinks=True)
    end = time.mktime(time.strptime(prev["time"], "%Y-%m-%d %H:%M %z")) + (prev["minutes"] + 1.5) * 60
    for x in tree(work):
        f = x.split("\t")[0]
        if not f.startswith(QUIET) or (work / f).stat().st_mtime > end:
            (work / f).unlink()
    with tarfile.open(case / "runs" / step / "workspace.tar.gz") as t:
        t.extractall(work.parent, filter="tar")
    for dp, dns, fns in sorted(os.walk(work), key=lambda x: -len(x[0])):
        if not os.listdir(dp):
            os.rmdir(dp)
    want = (case / "runs" / step / "tree.txt").read_text(encoding="utf-8").split("\n")[:-1]
    got = [x for x in tree(work) if not x.startswith(QUIET)]
    name = f"{prev['session_id']}.jsonl"
    lines = (keep / "proj" / name).read_text(encoding="utf-8").splitlines(keepends=True)
    kinds = [json.loads(x) for x in lines]
    cut = next((i for i, d in enumerate(kinds) if (d.get("timestamp") or "") > time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(end))), len(lines))
    while cut and kinds[cut - 1].get("type") != "cost-state":
        cut -= 1
    proj.mkdir()
    (proj / name).write_text("".join(lines[:cut]), encoding="utf-8")

    def back(to):
        work.rename(keep / to), proj.rename(keep / f"{to}-proj")
        (keep / "video").rename(work), (keep / "proj").rename(proj)
    if sorted(want) != sorted(got) or not cut:
        back("bad")
        sys.exit(f"没还原到第 {step} 步，不跑：文件差 {sorted(set(want) ^ set(got))[:10]}，对话留 {cut} 行")
    print(f"已回到第 {step} 步：{len(got)} 个文件一致，对话留前 {cut} 行（共 {len(lines)} 行）")
    return prev, back


def run(a):
    case, work = HERE / a.case, BASE_DIR / a.case / "video"
    out = case / "runs" / a.step
    if out.exists():
        sys.exit(f"{out} 已存在，换个步名")
    prev = back = None
    if a.fork:
        prev, back = fork(case, work, a.fork)
    elif a.next:
        steps = sorted((case / "runs").glob("*/summary.json"), key=lambda p: p.stat().st_mtime)
        if not steps:
            sys.exit("还没跑过第一步")
        prev = json.loads(steps[-1].read_text(encoding="utf-8"))
        if prev["is_error"] and not a.go_on:
            sys.exit(f"上一步 {prev['step']} 没跑成，先处理再接着跑")
    elif work.exists():
        sys.exit(f"{work} 已存在")
    else:
        work.mkdir(parents=True)
        if (case / "inputs").exists():
            shutil.copytree(case / "inputs", work / "素材")
        shutil.copytree(SKILL, work / ".claude/skills/ai-coding-video", ignore=shutil.ignore_patterns("node_modules", "__pycache__"))
        if a.sample:
            scaffold(work, a.sample, a.credits)
    text = (case / "prompts" / a.prompt).read_text(encoding="utf-8").strip()
    out.mkdir(parents=True)
    (out / "prompt.txt").write_text(text + "\n", encoding="utf-8")
    proj = proj_of(work)
    proj.mkdir(parents=True, exist_ok=True)
    env = {k: v for k, v in os.environ.items() if k in KEEP_ENV or not SECRET.search(k)}
    env["AICV_SKILL"] = str(work / ".claude/skills/ai-coding-video")
    broker = None
    if a.credits:
        used = sum(json.loads(p.read_text(encoding="utf-8"))["used_step"] for p in (case / "runs").glob("*/credits.json"))
        broker = Broker(work, a.credits, used, out / "credits.json")
        broker.start()
        for k in ("IMAGE", "VIDEO", "TTS"):
            env[f"AICV_{k}_CMD"] = f"python3 {work}/samples/gen_client.py"
        env["AICV_GEN_DIR"] = str(work / ".gen")
        env.update(BASH_DEFAULT_TIMEOUT_MS="600000", BASH_MAX_TIMEOUT_MS="1500000")
    args = ["claude", "-p", "--effort", EFFORT, "--permission-mode", "auto", "--setting-sources", "project",
            "--output-format", "stream-json", "--verbose", "--max-budget-usd", str(a.cap)]
    args += (["--model", MODEL] if MODEL else []) + (["--resume", prev["session_id"]] if prev else []) + (["--fork-session"] if a.fork else [])
    iso = ["unshare", "-m", "--propagation", "private", "sh", "-c", ISOLATE, "sh", str(work), str(proj), str(BASE_DIR), str(ROOT.parent)]
    before = {r.split("\t")[0]: r for r in tree(work)}
    t0 = time.time()
    with open(out / "stream.jsonl", "w") as so, open(out / "err.txt", "w") as se:
        rc = subprocess.run(iso + args + [text], cwd=work, env=env, stdout=so, stderr=se, stdin=subprocess.DEVNULL).returncode
    wall = time.time() - t0
    if broker:
        broker.stop = True
        broker.cleanup()
        (out / "credits.json").write_text(json.dumps({"cap": a.credits, "used_step": round(broker.used - used, 2), "rows": broker.rows},
                                                     ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    res = next((d for d in reversed(list(events(out / "stream.jsonl"))) if d.get("type") == "result"), {})
    if res.get("api_error_status") == 429 and (res.get("num_turns") or 0) <= 1:
        shutil.rmtree(out)
        if back:
            back(a.step)
        if not prev:
            shutil.rmtree(work.parent)
            shutil.rmtree(proj, ignore_errors=True)
        print(f"额度用完，没跑：{res.get('result')}")
        sys.exit(75)
    rows = tree(work)
    full, rows = rows, [x for x in rows if not x.startswith(QUIET)]
    touched = [x.split("\t")[0] for x in full if x.startswith(QUIET[:3]) and before.get(x.split("\t")[0]) != x]
    (out / "tree.txt").write_text("\n".join(rows) + "\n", encoding="utf-8")
    new = {r.split("\t")[0]: r for r in rows}
    with tarfile.open(out / "workspace.tar.gz", "w:gz") as t:
        t.add(work, arcname="video", filter=lambda ti: None if set(Path(ti.name).parts) & (SKIP_DIRS | {".claude"}) or ti.name.startswith(("video/samples/out", "video/samples/lib", "video/samples/tools", "video/samples/remotion")) else ti)
    cum = res.get("total_cost_usd") or 0
    summ = {"case": a.case, "step": a.step, "how": f"从第 {a.fork} 步的对话分叉，看不到之后的步骤" if a.fork else "上一步中途断了，同一对话接着做" if a.go_on else "接着上一步的对话" if prev else "全新的对话",
            "time": time.strftime("%Y-%m-%d %H:%M %z", time.localtime(t0)), "session_id": res.get("session_id"),
            "is_error": bool(rc or res.get("is_error") or not res), "subtype": res.get("subtype"), "exit": rc,
            "minutes": round(wall / 60, 1), "turns": res.get("num_turns"),
            "cost_usd": round(cum - (prev["session_cost_usd"] if prev else 0), 3), "session_cost_usd": round(cum, 3), "cap_usd": a.cap,
            "skill_version": re.search(r"^version: (\S+)", (SKILL / "SKILL.md").read_text(encoding="utf-8"), re.M).group(1),
            "files": sorted([f"+ {k}" for k in new if k not in before] + [f"~ {k}" for k in new if k in before and before[k] != new[k]]
                            + [f"- {k}" for k in before if k not in new and not k.startswith(QUIET)], key=lambda x: x[2:])}
    if touched:
        summ["tools_changed"] = touched
    if broker:
        summ["credits"] = round(broker.used - used, 2)
    (out / "summary.json").write_text(json.dumps(summ, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (out / "result.md").write_text((res.get("result") or "（没有回复）") + "\n", encoding="utf-8")
    print(f"{a.case}/{a.step}：{summ['minutes']} 分钟，{summ['turns']} 轮，${summ['cost_usd']}，出错 {summ['is_error']}（{summ['subtype']}）")
    print("\n".join(f for f in summ["files"] if f.endswith((".mp4", ".wav"))), "\n---\n", res.get("result") or "", sep="")
    if back:
        back(a.step)
        print(f"这次的目录在 {BASE_DIR / f'_fork-{a.case}' / a.step}")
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
    ap.add_argument("--sample", help="按样片规格做，写样片编号，如 G-052（只在第一步写）"), ap.add_argument("--credits", type=float, default=0)
    ap.add_argument("--go-on", action="store_true", help="配合 --next：上一步因额度等原因中途断了，接着做完")
    ap.add_argument("--fork", metavar="步名", help="从这一步刚做完的状态分叉，代替 --next；之后的步骤原样保留")
    ap.add_argument("--compare", nargs=2, metavar=("第一版", "第二版"))
    a = ap.parse_args()
    if a.compare:
        return compare(a)
    if not a.prompt:
        ap.error("要写步名和指令文件")
    run(a)


if __name__ == "__main__":
    main()
