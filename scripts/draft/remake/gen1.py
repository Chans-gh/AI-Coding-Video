# 用法: python3 gen1.py <模型> <比例> <id> <提示词文件> [参考图…]
import sys,json,os
sys.path.insert(0,'<仓库>/samples/tools')
import gen
from pathlib import Path
m,ar,i,pf,*refs=sys.argv[1:]
w=Path('<工作区>/try')/i; w.mkdir(exist_ok=True)
try:
    r=gen.generate('image','try',i,{"model":m,"params":{"aspectRatio":ar},"prompt":open(pf).read(),**({"refs":refs} if refs else {})},work=w,logdir=w)
    print(i,r)
except Exception as e: print(i,'失败',str(e)[-300:])
