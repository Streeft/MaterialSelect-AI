"""Process clips: transparent PNG frames into looping WebM/MP4 (light and dark) and WebP stills."""
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
FPS, LIMIT, WIDTH, BLEND = 24, 1_000_000, 960, 14
THEMES = {"claro": (255, 255, 255), "escuro": (20, 22, 28)}  # site surfaces
STILLS = {"fundicao": 58, "forjamento": 60, "injecao": 52, "torneamento": 62,
          "extrusao": 109, "laminacao": 112, "solda": 97, "filamento": 101}
os.makedirs(OUT, exist_ok=True)


def load(folder):
    names = sorted(n for n in os.listdir(folder) if n.endswith(".png"))
    frames = []
    for n in names:
        im = Image.open(os.path.join(folder, n)).convert("RGBA")
        height = round(im.height * WIDTH / im.width / 2) * 2
        # Premultiplied while resizing, so no dark fringe appears around the pieces.
        frames.append(np.asarray(im.convert("RGBa").resize((WIDTH, height), Image.LANCZOS).convert("RGBA")))
    frames = np.stack(frames)
    h, w = frames.shape[1:3]
    y, x = np.mgrid[0:h, 0:w]
    border = np.minimum(np.minimum(x, w - 1 - x) / w, np.minimum(y, h - 1 - y) / h)
    t = np.clip(border / 0.14, 0, 1)
    fade = t * t * (3 - 2 * t)
    is_shadow = frames[..., :3].max(-1) < 12
    alpha = frames[..., 3]
    frames[..., 3] = np.where(is_shadow, alpha * fade, alpha).astype(np.uint8)
    return frames


def write(name, raw, width, height, ext):
    crf, opts = {
        "mp4": (20, ["-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]),
        "webm": (30, ["-c:v", "libvpx-vp9", "-b:v", "0", "-row-mt", "1", "-pix_fmt", "yuv420p"]),
    }[ext]
    path = os.path.join(OUT, f"{name}.{ext}")
    while True:
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
             "-s", f"{width}x{height}", "-r", str(FPS), "-i", "-", "-an",
             "-vf", "scale=out_color_matrix=bt709:out_range=tv",
             "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
             *opts, "-crf", str(crf), path], input=raw, check=True)
        if os.path.getsize(path) <= LIMIT:
            break
        crf += 3
    print(f"{name}.{ext}", os.path.getsize(path) // 1024, "KB crf", crf, f"{width}x{height}", flush=True)


for kind, still in STILLS.items():
    if not os.path.isdir(os.path.join(SRC, kind)):
        continue
    rgba = load(os.path.join(SRC, kind))
    Image.fromarray(rgba[min(still, len(rgba) - 1)]).save(os.path.join(OUT, f"{kind}.webp"), quality=86, method=6)
    height, width = rgba.shape[1:3]
    jobs = []
    for theme, color in THEMES.items():
        alpha = rgba[..., 3:4].astype(np.float32) / 255
        flat = rgba[..., :3] * alpha + np.array(color, np.float32) * (1 - alpha)
        n = len(flat)
        for i in range(BLEND if n > BLEND else 0):  # the end dissolves into the start
            w = (i + 1) / (BLEND + 1)
            flat[n - BLEND + i] = flat[n - BLEND + i] * (1 - w) + flat[0] * w
        raw = np.clip(flat + 0.5, 0, 255).astype(np.uint8).tobytes()
        jobs += [(f"{kind}-{theme}", raw, width, height, ext) for ext in ("webm", "mp4")]
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda job: write(*job), jobs))
