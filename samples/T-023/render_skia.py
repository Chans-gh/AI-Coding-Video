#!/usr/bin/env python3
"""T-023 实拍物体追踪呼出标注：复用 NASA 实拍及 track.json 内的 EMA 平滑坐标，Skia 实时绘制追踪瞄准框、折线指引线与动态参数呼出卡。"""
import json
import math
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path
import numpy as np
import skia

HERE = Path(__file__).resolve().parent
SAMPLES = HERE.parent
sys.path.insert(0, str(SAMPLES / "lib"))
import synth
import sound as sound_mod

FFMPEG = shutil.which("ffmpeg") or "ffmpeg"


def load_tf(paths, fallback="Helvetica"):
    for p in paths:
        if Path(p).exists():
            tf = skia.Typeface.MakeFromFile(p)
            if tf is not None:
                return tf
    return skia.Typeface(fallback)


def decode_video(path: Path, w: int, h: int, n_frames: int, crop_x: int):
    cmd = [
        FFMPEG, "-i", str(path),
        "-vf", f"scale=-2:{h},crop={w}:{h}:{crop_x}:0",
        "-frames:v", str(n_frames), "-f", "rawvideo", "-pix_fmt", "rgba", "-"
    ]
    raw = subprocess.check_output(cmd, stderr=subprocess.DEVNULL)
    arr = np.frombuffer(raw, dtype=np.uint8)
    actual = len(arr) // (w * h * 4)
    return arr[:actual * w * h * 4].reshape((actual, h, w, 4))


def track_nozzle(frames: np.ndarray):
    """Detect the bright rocket nozzle tip (top-most hot core) per frame with EMA smoothing."""
    n, H, W, _ = frames.shape
    pts = []
    sx, sy = W * 0.5, H * 0.35
    for i in range(n):
        rgb = frames[i, :, :, :3].astype(np.float32)
        lum = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
        thr = max(180.0, float(np.percentile(lum, 98.8)))
        ys, xs = np.where(lum >= thr)
        if len(xs) > 15:
            # Focus on the top 15% of bright pixels (the nozzle head at the leading tip of the plume)
            y_cut = np.percentile(ys, 15)
            top_mask = ys <= y_cut
            tx = float(np.mean(xs[top_mask]))
            ty = float(np.mean(ys[top_mask]))
            if i == 0:
                sx, sy = tx, ty
            else:
                sx = 0.72 * sx + 0.28 * tx
                sy = 0.72 * sy + 0.28 * ty
        pts.append((round(sx, 1), round(sy, 1)))
    return pts


def ease_out_cubic(x: float) -> float:
    x = max(0.0, min(1.0, x))
    return 1.0 - (1.0 - x) ** 3


def tracking_timeline(track, w, h, count, fps):
    # 横竖版共用同一组观测。裁切和上方留白同时作用于图像和框中心。
    points = np.asarray(track["points"], dtype=float)
    scaled_w = 2 * round(track["width"] * h / track["height"] / 2)
    points *= (scaled_w / track["width"], h / track["height"])
    x_mid = (points[:, 0].min() + points[:, 0].max()) / 2
    crop_x = int(np.clip(round((x_mid - w / 2) / 2) * 2, 0, scaled_w - w))
    top = 72
    points += (-crop_x, top)
    positions = np.linspace(0, len(points) - 1, count)
    coords = np.column_stack([np.interp(positions, np.arange(len(points)), col)
                              for col in points.T]).round(1)
    delta = np.diff(coords, axis=0, prepend=coords[:1])
    return crop_x, top, positions, coords, np.linalg.norm(delta, axis=1) * fps


def render_ar(ar: str, dur: float = 8.5, fps: int = 30):
    portrait = ar == "9x16"
    W, H = (720, 1280) if portrait else (1280, 720)
    sc = min(W, H) / 720.0
    n_frames = int(dur * fps)

    tf_zh = load_tf(["/System/Library/Fonts/STHeiti Medium.ttc", "/System/Library/Fonts/Hiragino Sans GB.ttc"])
    tf_mono = load_tf(["/System/Library/Fonts/Menlo.ttc", "/System/Library/Fonts/Courier.ttc"])

    tf_display = load_tf(["/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf",
                          "/System/Library/Fonts/Supplemental/Impact.ttf"])

    def paint(col, stroke=0):
        p = skia.Paint(Color=skia.Color(*col), AntiAlias=True)
        if stroke:
            p.setStyle(skia.Paint.kStroke_Style)
            p.setStrokeWidth(stroke)
        return p

    def label(value, x, y, font, size, color, bold=False, align=0):
        f = skia.Font(font, size)
        f.setEmbolden(bold)
        canvas.drawString(value, x - f.measureText(value) * align, y, f, paint(color))

    def line(x1, y1, x2, y2, color, width=1):
        canvas.drawLine(x1, y1, x2, y2, paint(color, width))

    def shade(x1, y1, x2, y2, color1, color2):
        p = skia.Paint()
        p.setShader(skia.GradientShader.MakeLinear(
            [(x1, y1), (x2, y2)], [skia.Color(*color1), skia.Color(*color2)]))
        canvas.drawRect(skia.Rect.MakeWH(W, H), p)

    ice, amber, milk, dark = (92, 246, 222), (255, 139, 62), (251, 246, 233), (9, 15, 20)
    track = json.loads((HERE / "assets/track.json").read_text(encoding="utf-8"))
    crop_x, top, positions, xy, velocity = tracking_timeline(track, W, H, n_frames, fps)
    frames = decode_video(HERE / "assets/track.mp4", W, H, len(track["points"]), crop_x)
    if len(frames) != len(track["points"]):
        raise ValueError("视频与追踪坐标帧数不一致")

    surface = skia.Surface(W, H)
    canvas = surface.getCanvas()

    with tempfile.TemporaryDirectory(prefix=f"t023_{ar}_") as td:
        m = synth.Mix(dur, seed=23)
        sound_mod.score(m)
        wav = Path(td) / "audio.wav"
        pcm = (np.clip(m.master(), -1.0, 1.0) * 32767).astype("<i2")
        with wave.open(str(wav), "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(synth.SR)
            wf.writeframes(pcm.tobytes())

        out_mp4 = HERE / f"T-023-{ar}.mp4"
        cmd = [
            FFMPEG, "-y", "-f", "rawvideo", "-vcodec", "rawvideo",
            "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
            "-i", str(wav), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
            "-bsf:v", "filter_units=remove_types=6", "-map_metadata", "-1", "-fflags", "+bitexact",
            "-flags:a", "+bitexact", "-metadata:s:v:0", "encoder=", "-metadata:s:a:0", "encoder=", str(out_mp4),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)

        for fi in range(n_frames):
            t = fi / fps
            pos = positions[fi]
            idx = int(pos)
            frac = pos - idx
            frame = frames[idx]
            if frac:
                frame = np.rint(frame * np.float32(1 - frac) +
                                frames[idx + 1] * np.float32(frac)).astype(np.uint8)
            img_bg = skia.Image.fromarray(frame, colorType=skia.kRGBA_8888_ColorType)
            canvas.clear(skia.Color(13, 10, 8))
            canvas.drawImage(img_bg, 0, top)
            tx, ty = xy[fi]
            vel = velocity[fi]

            if portrait:
                shade(0, 624, 0, 855, (8, 14, 16, 0), (7, 14, 19, 251))
            else:
                shade(3, 0, 530, 0, (6, 14, 17, 235), (7, 14, 18, 0))
                shade(0, 445, 0, H, (8, 14, 16, 0), (7, 14, 19, 236))
            shade(0, 0, 0, 95, (6, 14, 18, 188), (7, 14, 18, 0))

            label("NASA   /   ARTEMIS I", 38, 46, tf_mono, 22, milk, True)
            label(f"F {fi+1:03d} / {n_frames}", W-38, 46, tf_mono, 22, ice, True, 1)
            line(38, 58, 238, 58, (*milk, 71))
            line(38, 58, 38+200*fi/(n_frames-1), 58, amber, 3)
            # 近期真实轨迹。深色衬线保证经过白色尾焰时依然可见。
            for j in range(max(1, fi-55), fi+1):
                a, b = xy[j-1], xy[j]
                strength = 1 - (fi-j)/56
                line(*a, *b, (*dark, int(188*strength)), 6)
                line(*a, *b, (*ice, int(255*strength)), 2.5)
                if j % 8 == 0:
                    canvas.drawCircle(*b, 3.3, paint(dark))
                    canvas.drawCircle(*b, 2.2, paint(ice))

            radius = 38 + 32*(1-ease_out_cubic((t-.15)/.45))
            lx, ly, lr = (529, 876, 130) if portrait else (1074, 351, 139)
            angle = math.atan2(ly-ty, lx-tx)
            start = (tx+radius*math.cos(angle), ty+radius*math.sin(angle))
            elbow = (lx, ly-lr-43) if portrait else (lx-lr-53, ty)
            end = (lx, ly-lr) if portrait else (lx-lr, ly)
            for color, sw in [((*dark, 192), 5), (ice, 2)]:
                line(*start, *elbow, color, sw)
                line(*elbow, *end, color, sw)
            canvas.drawCircle(*elbow, 4, paint(ice))
            # 用等比例的局部坐标图展示本次运动，避免放大过曝尾焰时只剩纯白。
            canvas.drawCircle(lx, ly, lr, paint((5, 23, 29, 248)))
            for i in range(-4, 5):
                u = i*lr/5
                reach = math.sqrt(lr*lr-u*u)
                line(lx+u, ly-reach, lx+u, ly+reach, (*ice, 36))
                line(lx-reach, ly+u, lx+reach, ly+u, (*ice, 36))
            centre = (xy.min(0)+xy.max(0))/2
            path = (xy-centre)*(lr*.76/np.linalg.norm(xy-centre, axis=1).max())+[lx, ly]
            for j in range(1, n_frames):
                line(*path[j-1], *path[j], ice if j<=fi else (*milk, 101), 3.4 if j<=fi else 2.3)
            canvas.drawCircle(*path[0], 5.4, paint(milk))
            canvas.drawCircle(*path[fi], 13+4*math.sin(9*t), paint((*amber, 73)))
            canvas.drawCircle(*path[fi], 7.5, paint(amber))
            canvas.drawCircle(*path[fi], 3.2, paint(milk))
            for x, y, r in [(lx, ly, lr), (tx, ty, radius)]:
                canvas.drawCircle(x, y, r-1.5, paint((*dark, 217), 5))
                canvas.drawCircle(x, y, r, paint(ice, 2.5))
                for j in range(36):
                    a = j*math.pi/18
                    length = (16 if j%9 == 0 else 8 if j%3 == 0 else 4) * (1 if x==lx else .66)
                    rx, ry = math.cos(a), math.sin(a)
                    for col, sw in [(dark, 3.5), (milk, 1.7)]:
                        line(x+(r-3)*rx, y+(r-3)*ry, x+(r-3-length)*rx, y+(r-3-length)*ry, col, sw)
                for j in range(4):
                    rect = skia.Rect.MakeXYWH(x-r+5, y-r+5, 2*r-10, 2*r-10)
                    canvas.drawArc(rect, j*90+t*41, 39, False, paint(amber, 4))
                if x == lx:
                    continue
                for col, sw in [(dark, 5), (ice, 2)]:
                    line(x-11, y, x+11, y, col, sw)
                    line(x, y-11, x, y+11, col, sw)
            label("画面轨迹", lx, ly+lr+37, tf_zh, 23, ice, True, .5)

            # 速度以画面像素为单位，使用 2D 位移，不推算物理速度。
            x, y = (44, 839) if portrait else (54, 178)
            label("尾焰追踪", x, y, tf_zh, 66 if portrait else 67, milk, True)
            label("2D   MOTION   TRACKING", x+3, y+41, tf_mono, 20, amber, True)
            label(f"X   {tx:05.1f}  px", x+2, y+101, tf_mono, 24, milk)
            label(f"Y   {ty:05.1f}  px", x+2, y+139, tf_mono, 24, milk)
            base_y = 1123 if portrait else 584
            label("画面速度", x, base_y-103, tf_zh, 24, ice, True)
            label(f"{vel:.1f}", x, base_y, tf_display, 116, milk, True)
            label("px/s", x+45*len(f"{vel:.1f}")+18, base_y-4, tf_mono, 27, milk)
            # 全程速度曲线和时间指针取同一帧。
            width = W-2*x if portrait else 440
            mid = base_y + 91
            line(x, mid, x+width, mid, (*milk, 100))
            scale = 60/max(1, max(velocity))
            for j in range(1, n_frames):
                xx = x+width*j/(n_frames-1)
                line(xx-width/(n_frames-1), mid-velocity[j-1]*scale, xx, mid-velocity[j]*scale,
                     ice if j<=fi else (*milk, 109), 2.5)
            xx = x+width*fi/(n_frames-1)
            line(xx, mid-67, xx, mid+5, amber, 2)
            canvas.drawCircle(xx, mid-vel*scale, 5.2, paint(amber))
            img = surface.makeImageSnapshot()
            proc.stdin.write(img.tobytes())

        proc.stdin.close()
        proc.wait()
        if proc.returncode != 0:
            raise RuntimeError(f"ffmpeg failed ({proc.returncode})")
    print(f"Rendered {out_mp4}")


if __name__ == "__main__":
    render_ar("16x9")
    render_ar("9x16")
