"""生成通道的助手这一头（约定同 samples/tools/gen.py 的适配命令）：把任务写成文件，等外面的 run.py 生成好放回来。这里没有 Key。"""
import json
import os
import sys
import time
import uuid
from pathlib import Path

d, rid = Path(os.environ["AICV_GEN_DIR"]), uuid.uuid4().hex[:12]
tmp = d / f"{rid}.tmpreq"
tmp.write_text(json.dumps({"job": json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")), "out": str(Path(sys.argv[2]).resolve())}, ensure_ascii=False), encoding="utf-8")
tmp.rename(d / f"{rid}.req.json")
res, t0 = d / f"{rid}.res.json", time.time()
while not res.exists():
    if time.time() - t0 > 1560:
        sys.exit("等了 26 分钟没有结果")
    time.sleep(1)
r = json.loads(res.read_text(encoding="utf-8"))
print(f"算力：已用约 {r['used']:g} / 上限 {r['cap']:g}", file=sys.stderr)
if not r["ok"]:
    sys.exit(r["error"])
print(json.dumps(r["out"], ensure_ascii=False))
