"""把 4 张原照片里的猫抠出来（只去掉背景，猫身上的像素不改），再从抠图边缘取虚线轮廓。
    pip install rembg onnxruntime opencv-python-headless
    python3 prep_cats.py            # 写 assets/<名字>-cut.png 和 assets/outlines.json
背影那张原照片把猫的底边裁平了：底下两个角收圆，坐在窗台上才自然。"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

A = Path(__file__).resolve().parent / "assets"
ses = new_session("birefnet-general-lite")
out = {}
for n in ("sit", "sofa", "back"):
    im = remove(Image.open(A / f"{n}.jpg").convert("RGB"), session=ses)
    a = np.array(im)
    m = (a[..., 3] > 128).astype(np.uint8)
    k, lab, st, _ = cv2.connectedComponentsWithStats(m)          # 只留最大的一块
    keep = cv2.dilate((lab == 1 + st[1:, 4].argmax()).astype(np.uint8), np.ones((9, 9)))
    a[..., 3] = a[..., 3] * keep
    h, w = m.shape
    if n == "back":
        ys = np.arange(h); xs = np.where(m[h - 5])[0]; l, r = xs.min(), xs.max(); R = 330
        yy, xx = np.mgrid[h - R:h, 0:w]
        for cx, side in ((l + R * .9, xx < l + R * .9), (r - R * .9, xx > r - R * .9)):
            d = np.hypot((xx - cx) / (R * .9), (yy - (h - R)) / R)
            a[h - R:, :, 3] = np.where(side, a[h - R:, :, 3] * np.clip((1 - d) * 60 + .5, 0, 1), a[h - R:, :, 3])
    m = (cv2.GaussianBlur(a[..., 3], (0, 0), 6) > 128).astype(np.uint8)
    c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0].astype(float)
    g = np.exp(-np.linspace(-2.5, 2.5, 61) ** 2); g /= g.sum()       # 沿轮廓抹平，去掉毛刺
    c = np.stack([np.convolve(np.r_[c[-30:, i], c[:, i], c[:30, i]], g, "valid") for i in (0, 1)], 1)[::14]
    out[n] = {"w": w, "h": h, "pts": [[round(float(x)), round(float(y))] for x, y in c]}
    im = Image.fromarray(a); s = 1500 / max(im.size)
    im.resize((round(w * s), round(h * s)), Image.LANCZOS).save(A / f"{n}-cut.png", optimize=True)
    print(n, len(c))
(A / "outlines.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")

# 毯子：从房间图里抠出同一条毯子，再叠一份在沙发上，盖住照片左边被裁断的猫身子
K = 2.88                                                            # room.jpg 一个场景单位（宽 1600）合几个像素
room = Image.open(A / "room.jpg")
t = np.array(room.crop([int(v * K) for v in (575, 590, 790, 800)]))
poly = np.array([(150, 72), (190, 118), (250, 170), (300, 180), (360, 178), (430, 203), (458, 246), (440, 290), (400, 320), (340, 430), (272, 540),
                 (272, 575), (210, 602), (180, 560), (130, 440), (108, 350), (110, 295), (40, 270), (45, 225), (62, 150), (105, 108)], np.int32)
m = np.zeros(t.shape[:2], np.uint8)
cv2.fillPoly(m, [poly], 255)
Image.fromarray(np.dstack([t, cv2.GaussianBlur(cv2.erode(m, np.ones((5, 5))), (0, 0), 1.6)])).save(A / "throw.png", optimize=True)
