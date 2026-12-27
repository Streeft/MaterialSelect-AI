"""Turns the transparent PNG frames into looping WebM/MP4 (light and dark) and WebP stills."""
import os
import subprocess
import sys

import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
FPS, LIMIT = 24, 2_000_000
THEMES = {"claro": (255, 255, 255), "escuro": (20, 22, 28)}  # site surfaces
os.makedirs(OUT, exist_ok=True)


def load(folder):
    names = sorted(n for n in os.listdir(folder) if n.endswith(".png"))
    frames = np.stack([np.asarray(Image.open(os.path.join(folder, n)).convert("RGBA")) for n in names])
    # Fade the soft floor shadow towards the borders so no edge shows on a white page.
    h, w = frames.shape[1:3]
    y, x = np.mgrid[0:h, 0:w]
    border = np.minimum(np.minimum(x, w - 1 - x) / w, np.minimum(y, h - 1 - y) / h)
    t = np.clip(border / 0.14, 0, 1)
    fade = t * t * (3 - 2 * t)
    is_shadow = frames[..., :3].max(-1) < 12
    alpha = frames[..., 3]
    frames[..., 3] = np.where(is_shadow, alpha * fade, alpha).astype(np.uint8)
    return frames


def flatten(rgba, color):
    alpha = rgba[..., 3:4].astype(np.float32) / 255
    return rgba[..., :3] * alpha + np.array(color, np.float32) * (1 - alpha)


def write(name, frames):
    height, width = frames[0].shape[:2]
    codecs = {
        "mp4": (18, ["-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]),
        "webm": (28, ["-c:v", "libvpx-vp9", "-b:v", "0", "-row-mt", "1", "-pix_fmt", "yuv420p"]),
    }
    raw = b"".join(np.clip(f + 0.5, 0, 255).astype(np.uint8).tobytes() for f in frames)
    for ext, (crf, opts) in codecs.items():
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
        print(f"{name}.{ext}", os.path.getsize(path) // 1024, "KB", "crf", crf, len(frames), "frames")


def still(name, rgba):
    Image.fromarray(rgba).save(os.path.join(OUT, f"{name}.webp"), quality=88, method=6)


turn = {}
for kind, repeat in {"ccc": 4, "cfc": 4, "hc": 3, "diamante": 2}.items():
    rgba = load(os.path.join(SRC, kind))
    still(f"cristal-{kind}", rgba[0])
    turn[kind] = np.concatenate([rgba] * repeat)
    for theme, color in THEMES.items():
        write(f"cristal-{kind}-{theme}", [flatten(f, color) for f in turn[kind]])


def grid(i):
    small = [np.asarray(Image.fromarray(turn[k][i]).resize((540, 540), Image.LANCZOS))
             for k in ("ccc", "cfc", "hc", "diamante")]
    return np.concatenate([np.concatenate(small[:2], 1), np.concatenate(small[2:], 1)], 0)


grids = [grid(i) for i in range(len(turn["ccc"]))]
still("cristais", grids[0])
for theme, color in THEMES.items():
    write(f"cristais-{theme}", [flatten(f, color) for f in grids])

rgba = load(os.path.join(SRC, "tracao"))
still("tracao", rgba[96])
BLEND = 14
for theme, color in THEMES.items():
    flat = [flatten(f, color) for f in rgba]
    n = len(flat)
    for i in range(BLEND):
        w = (i + 1) / (BLEND + 1)
        flat[n - BLEND + i] = flat[n - BLEND + i] * (1 - w) + flat[0] * w
    write(f"tracao-{theme}", flat)

rgba = load(os.path.join(SRC, "sanduiche"))
still("sanduiche", rgba[-1])
last = len(rgba) - 1
order = list(range(last)) + [last] * 38 + list(range(last - 1, 0, -1)) + [0] * 18
for theme, color in THEMES.items():
    flat = [flatten(f, color) for f in rgba]
    write(f"sanduiche-{theme}", [flat[i] for i in order])
