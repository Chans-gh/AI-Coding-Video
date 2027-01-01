import sys,subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from align import src,Y
W=Path(__file__).parent
EX=dict(
 s01="The bird sits a little left of the peak, clearly visible, about 9 percent of the picture width tall. The kapok tree with red flowers rises at the right edge behind.",
 s31="The bird sits at the same place as in the morning picture, a little left of the peak; the slender lit Canton Tower stands small in the far distance at the right, complete, under a big empty evening sky.",
 s05="The whole bridge arch is visible across the width, the sampan with the boat woman in the lower left on the canal, long reflections on the water filling the bottom; banyan branches with aerial roots hang from the top.",
 s06="The upper 42 percent is the plain plaster above the arch curve; below it the shophouses, the street and the complete man on the complete bicycle.",
 s07="Tall clear sky above, below the ridge long grey-green tile rows run down to the bottom.",
 s10="The wide tower keeps its wide proportions and fits completely inside the width, standing on the top of the hill whose slope fills the lower half.",
 s12="The complete tram is visible, spanning most of the width; the flower slope fills the lower half; the skyline and the complete Canton Tower are small and far behind.",
 s14="The bridge spans the full width, the dragon boat with the carved dragon head at the right crosses below it in the middle of the lower half, splashing water fills the bottom.",
 s15="The hand and the fine brush come in from the upper right, brush tip on the rim near the centre.",
 s17="Camera much closer to the hoop: the hoop is far wider than the picture, its upper rim is a broad shallow arch crossing the full width, peak at 42 percent of the height, and the whole upper 40 percent of the picture is empty dark background, where only the hand with the needle and red thread comes in from the upper right. Kapok branch and peacock fill the hoop below.",
 s18="The complete big lion face fills the lower half and spans the full width: both huge round eyes, nose, open mouth and white beard; dark hall above.",
 s23="The person is seen from behind down to the waist under the umbrella, wet reflecting street at the bottom.",
 s26="The bridge arch spans the full width; the complete Canton Tower stands small behind at the right; long light reflections on dark water fill the lower half.",
 s28="The bridge tower stands at the centre, complete; long coloured reflections fill the lower half.",
 s30="The moon spans nearly the full width, only its upper half above the river horizon, the small junk in front of it, glittering moonlight path on the water at the bottom.",
)
def go(s):
    f=W/'p'/f'{s}-P.txt'
    f.write_text("Recompose picture 1 as a tall vertical 9:16 picture: the very same subject, materials, colours, light, time of day and background, photographed again with a vertical frame. Natural proportions, nothing stretched, squeezed or duplicated. COMPOSITION, most important: the same wide smooth convex arch line runs across the whole width; its highest point is exactly at the horizontal centre and at 42 percent of the picture height from the top; it falls gently and symmetrically to the left and right edges. Calm uncluttered background above it, the subject continues below it down to the bottom edge. "+EX.get(s,"")+" Photorealistic cinematic film still, fine detail. No text, no letters, no logo, no watermark, no border.")
    if list((W/f'{s}-P').rglob('*.png')): return s+' 已有'
    r=subprocess.run(['python3',str(W/'gen1.py'),'gpt-image-2.5-flare','9:16',s+'-P',str(f),str(W/src(s))],capture_output=True,text=True); return (r.stdout+r.stderr)[-200:].replace(str(W),'').strip()
if __name__=='__main__':
    with ThreadPoolExecutor(8) as ex:
        for r in ex.map(go,sys.argv[1:]): print(r,flush=True)
