# 横版：把 3:2 原图裁成 16:9，弧顶对到同一高度 AY；上方不够时把弧线以上的背景竖向拉长一点。Y = 原图里弧顶的高度（0–1），top0 = 拉长到哪为止
import sys
from PIL import Image,ImageDraw
from glob import glob
AY=.41
Y=dict(s01=.40,s02=.39,s03=.35,s04=.275,s05=.36,s06=.42,s07=.40,s08=.17,s09=.41,s10=.56,s11=.385,s12=.555,s13=.29,s14=.32,s15=.33,s16=.33,s17=.29,s18=.42,s19=.39,s20=.35,s21=.31,s22=.335,s23=.35,s24=.55,s25=.355,s26=.455,s27=.415,s28=.53,s30=.40,s31=.40)
SRC=dict(s01='s01.png',s18='s18b-L/s18b-L/gen/s18b-L.png',**{s:f'{s}b-L/{s}b-L/gen/{s}b-L.png' for s in('s06','s12','s26')})
def src(s): return SRC.get(s) or glob(f'{s}-L/*/gen/*.png')[0]
def make(s):
    im=Image.open(src(s)).convert('RGB'); w,h=im.size; ch=round(w*9/16); y=Y[s]*h
    top=y-AY*ch
    if top<0:                                    # 上面缺 -top 行：把弧线以上 85% 的背景拉长
        a=int(y*.85); g=round(-top); up=im.crop((0,0,w,a)).resize((w,a+g),Image.LANCZOS)
        n=Image.new('RGB',(w,h+g)); n.paste(up,(0,0)); n.paste(im.crop((0,a,w,h)),(0,a+g)); im=n; print(s,'拉长',round((a+g)/a,2)); top=0
    top=min(top,im.height-ch); return im.crop((0,round(top),w,round(top)+ch)).resize((1920,1080),Image.LANCZOS)

AYP=.45
YP=dict(s01=.39,s02=.35,s03=.43,s04=.415,s05=.44,s06=.375,s07=.46,s09=.445,s10=.50,s11=.45,s12=.545,s13=.39,s14=.42,s15=.42,s16=.42,s17=.30,s18=.43,s19=.43,s20=.47,s21=.435,s22=.425,s23=.40,s24=.48,s25=.49,s26=.42,s27=.50,s28=.52,s30=.42,s31=.525)
def makeP(s):
    im=Image.open(glob(f'{s}-P/*/gen/*.png')[0]).convert('RGB'); w,h=im.size
    if w/h>9/16+.005: c=round((w-h*9/16)/2); im=im.crop((c,0,w-c,h)); w,h=im.size       # 2:3 的居中裁成 9:16
    y=YP[s]
    if y<AYP:                                    # 往下移：弧线以上 85% 的背景拉长，下面裁掉
        a=int(h*.095) if s=='s17' else int(y*h*.85); g=round((AYP-y)*h); n=Image.new('RGB',(w,h+g)); n.paste(im.crop((0,0,w,a)).resize((w,a+g),Image.LANCZOS),(0,0)); n.paste(im.crop((0,a,w,h)),(0,a+g)); im=n.crop((0,0,w,h))
    elif y>AYP:                                  # 往上移：裁掉上面一截，等比放大
        c=(y-AYP)/(1-AYP); ww=w*(1-c); im=im.crop((round((w-ww)/2),round(c*h),round((w+ww)/2),h))
    return im.resize((1080,1920),Image.LANCZOS)
if __name__=='__main__':
    P='P' in sys.argv; ks=[k for k in sys.argv[1:] if k!='P'] or list(YP if P else Y); T=[]
    tw,th,ay,n=(216,384,AYP,10) if P else (480,270,AY,4)
    for s in ks:
        try: i=makeP(s) if P else make(s)
        except Exception as e: print(s,'没有',str(e)[:50]); continue
        i.save(f'k/{s}-{"P" if P else "L"}.jpg',quality=95); T.append((s,i.resize((tw,th))))
    o=Image.new('RGB',(tw*n,th*-(-len(T)//n)))
    for q,(s,i) in enumerate(T):
        d=ImageDraw.Draw(i); d.line([(0,ay*th),(tw,ay*th)],fill=(255,255,0)); d.text((3,3),s,fill='yellow'); o.paste(i,(q%n*tw,q//n*th))
    o.save('A.jpg',quality=88)
