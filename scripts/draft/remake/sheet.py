# 每个镜头取头尾各一帧拼成一张：python3 sheet.py <视频> <输出> [宽]
import subprocess,sys,os
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
V,O,w=sys.argv[1],sys.argv[2],int(sys.argv[3]); B=.5457
if not os.path.exists(V): sys.exit('没有 '+V)
C=[4,1,2,1,3,2,1,1,1,1,2,1,3,2,1,2,4,2,1,2,1,3,1,1,1,1,3,4,8]
t=0;T=[]
for n in C: T+=[t*B+.05,(t+n)*B-.06]; t+=n
S='<工作区>/try/f/'; os.makedirs(S,exist_ok=True)
def g(a): i,x=a; subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{x:.3f}','-i',V,'-frames:v','1','-vf',f'scale={w}:-2',f'{S}{i:03d}.jpg'])
list(ThreadPoolExecutor(6).map(g,enumerate(T)))
im=[Image.open(f'{S}{i:03d}.jpg') for i in range(len(T))]; h=im[0].height; n=2304//w//2*2
o=Image.new('RGB',(w*n,h*-(-len(T)//n)))
for i,x in enumerate(im): o.paste(x,(i%n*w,i//n*h))
o.save(O,quality=88); print(o.size)
