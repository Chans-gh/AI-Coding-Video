# 把定稿的素材放进样片目录：照片重存 jpg，视频转 30 帧/秒，原声另存
# USE：每段从原视频第几秒起、留多长（比镜头略长一点）
import subprocess,sys
from pathlib import Path
from PIL import Image
W=Path(__file__).parent; A=Path('<仓库>/samples/G-069/assets'); o=sys.argv[1]
from vspec import V
from align import Y
USE=dict(s01=(0,2.75),s03=(.65,1.35),s05=(0,2.1),s06=(0,1.35),s12=(0,1.35),s14=(0,2.0),s15=(0,1.35),s17=(0,1.35),s18=(0,3.25),s19=(0,1.35),s21=(.2,1.35),s23=(0,2.0),s26=(0,2.0),s30=(0,2.5),s31=(0,4.75))
if o=='P': USE['s23']=(.85,1.19)
for k in Y:
    n=k[1:]; v=W/'v'/f'{k}-{o}.mp4'; j=W/'k'/f'{k}-{o}.jpg'
    if k in V:
        if not v.exists(): print('缺视频',k); continue
        if (A/f'{n}-{o}.mp4').exists(): continue
        subprocess.run(['ffmpeg','-v','error','-y','-ss',str(USE[k][0]),'-t',str(USE[k][1]),'-i',str(v),'-an',*(['-vf','crop=iw*0.9:ih*0.9:iw*0.05:ih*0.1,scale=720:1280:flags=lanczos'] if (k,o)==('s30','P') else []),'-map_metadata','-1','-fflags','+bitexact','-flags:v','+bitexact','-r','30','-c:v','libx264','-crf','19','-preset','slow','-pix_fmt','yuv420p','-g','30','-movflags','+faststart',str(A/f'{n}-{o}.mp4')],check=True)
    elif j.exists(): Image.open(j).save(A/f'{n}-{o}.jpg',quality=92)
    else: print('缺图',k)
