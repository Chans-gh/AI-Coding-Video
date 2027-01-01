import json,sys
from pathlib import Path
from spec import S,comp,STYLE
from vspec import V,TAIL
import align
W=Path(__file__).parent; A=Path('<仓库>/samples/G-069'); LIC="AI 生成，随本仓库按 MIT 发布"
SP={s[0]:s for s in S}; items=[]
from PIL import Image
def base(k): n=k[1:]; return (f'assets/k{n}-%s.jpg' if k in V else f'assets/{n}-%s.jpg')
def fr(k,o):                                      # 首帧小图
    d=A/(f'assets/k{k[1:]}-{o}.jpg'); i=Image.open(W/'k'/f'{k}-{o}.jpg'); i.resize((1280,720) if o=='L' else (720,1280),Image.LANCZOS).save(d,quality=86)
for k in align.Y:
    if k=='s08': continue
    for o in 'LP':
        if not (W/'k'/f'{k}-{o}.jpg').exists(): print('缺',k,o); continue
        if k in V: fr(k,o)
        it={"file":base(k)%o,"kind":"生图","model":"gpt-image-2.5-flare","params":{"aspectRatio":"16:9" if o=='L' else "9:16"}}
        pr,ref=None,None
        if o=='P' and k!='s16': pr=(W/'p'/f'{k}-P.txt').read_text(); ref=[base(k)%'L']
        elif k=='s01': pr=(W/'open.txt').read_text()
        elif k=='s16': pr=(W/'s16.txt').read_text(); ref=[base('s15')%o]
        elif k=='s31': pr=(W/'s31.txt').read_text(); ref=[base('s01')%'L']
        elif k in('s06','s12','s18','s26'):       # 重出过一次：先按原提示词出，再拿它当参考改构图
            pr=SP[k][4]+comp(SP[k][5])+STYLE+" / 第二次，以第一次的图为参考："+(W/f'{k}b.txt').read_text()
        else: pr=SP[k][4]+comp(SP[k][5])+STYLE
        if ref: it["references"]=ref
        it.update(prompt=pr.strip(),license=LIC,credit="画面 AI 生成",edit="把弧顶移到画面高 %s 处（各镜头一致）：裁切、平移，上方不够时把弧线以上的空背景竖向拉长一点；重存去元数据"%("41%" if o=='L' else "45%"))
        items.append(it)
        if k in V:
            d,p=V[k]
            items.append({"file":f'assets/{k[1:]}-{o}.mp4',"kind":"生视频","model":"grok-imagine-video-1.5","ref":base(k)%o,"params":{"aspectRatio":"16:9" if o=='L' else "9:16","duration":d,"resolution":"720p"},"prompt":p+TAIL,"license":LIC,"credit":"镜头 AI 生成","edit":"只留镜头用到的一截，转成 30 帧/秒、无声"})
for n in ('01','03','14','21','23','31'):
    d,p=V['s'+n]; items.append({"file":f"assets/a{n}.mp3","kind":"原声","model":"grok-imagine-video-1.5","of":f"assets/{n}-L.mp4","prompt":p+TAIL,"license":LIC,"credit":"现场声 AI 生成"})
for f,e in (('a',"取 2.76–18.66 秒：开头两小节铺垫和鼓点进来的一段"),('b',"取 109.12–123.12 秒：全曲收尾的一段")):
    items.append({"file":f"assets/music-{f}.mp3","kind":"配乐","title":"Sunrise in the Dynasty","author":"Yottabyte1024","source":"https://opengameart.org/content/sunrise-in-the-dynasty","download":"https://opengameart.org/sites/default/files/Sunrise_in_the_Dynasty_0.mp3","license":"CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/)","credit":"配乐：Sunrise in the Dynasty · Yottabyte1024 · CC BY 3.0","edit":e})
json.dump({"items":items},open(A/'assets.json','w'),ensure_ascii=False,indent=1); print(len(items))
