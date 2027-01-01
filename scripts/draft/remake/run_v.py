import sys,os
sys.path.insert(0,'<仓库>/samples/tools')
import gen,shutil
from vspec import *
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
W=Path(__file__).parent; o=sys.argv[1]; only=sys.argv[2:]
from PIL import Image
def small(k):
    p=W/'k'/f'{k}-{o}-s.jpg'; im=Image.open(W/'k'/f'{k}-{o}.jpg'); im.resize((1280,720) if o=='L' else (720,1280),Image.LANCZOS).save(p,quality=80); return str(p)
def go(k):
    d,p=V[k]; dst=W/'v'/f'{k}-{o}.mp4'
    if dst.exists(): return k+' 已有'
    w=W/f'v-{k}-{o}'; w.mkdir(exist_ok=True)
    for n in range(3):
      try:
        print(k,o,'第',n+1,'次',flush=True); r=gen.generate('video','try',f'{k}-{o}',{"model":"grok-imagine-video-1.5","params":{"aspectRatio":"16:9" if o=='L' else "9:16","duration":d,"resolution":"720p"},"prompt":p+TAIL,"refs":[small(k)]},work=w,logdir=w)
        shutil.copy(r[0],dst); return k+' ok'
      except Exception as e:
        L=(w/f'{k}-{o}.log').read_text()[-3000:]
        if 'download' not in L: break
    return k+' 失败 '+' '.join(l for l in L.splitlines() if '失败' in l)[-300:]
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(go,only or V): print(r,flush=True)
