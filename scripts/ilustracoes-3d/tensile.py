"""Round tensile specimen: uniform elongation, necking at mid-length, cup-and-cone fracture.

The shape is schematic. Volume is kept constant by r = R / sqrt(stretch); no material
data, load or strain value is used or shown.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import common as c

FPS = 24
TOTAL = 156  # 6.5 s; the encoder blends the last frames into the first one
T_UNIFORM, T_BREAK, T_APART = 1.9, 4.1, 4.75
GAUGE, FILLET, HEAD = 0.95, 0.28, 0.55  # half gauge length, shoulder, head length
R_GAUGE, R_HEAD = 0.25, 0.42
SEG, RINGS = 144, 420


def rest_radius(z):
    a = abs(z)
    if a <= GAUGE:
        return R_GAUGE
    return R_GAUGE + (R_HEAD - R_GAUGE) * c.smooth((a - GAUGE) / FILLET)


def shape(t):
    """Deformed profile [(z, r)] from bottom to top, symmetric about the neck."""
    uniform = 0.20 * c.smooth(t / T_UNIFORM)
    x = min(1.0, max(0.0, (t - T_UNIFORM) / (T_BREAK - T_UNIFORM)))
    neck = 1.75 * x ** 1.8
    half = GAUGE + FILLET + HEAD
    n = RINGS // 2
    radii, zs = [], [0.0]
    for i in range(n + 1):
        s = half * i / n
        plastic = 1 - c.smooth((s - GAUGE * 0.9) / (GAUGE * 0.1 + FILLET * 0.6))
        stretch = 1 + plastic * (uniform + neck * math.exp(-(s / 0.21) ** 2))
        radii.append(rest_radius(s) / math.sqrt(stretch))
        if i:
            zs.append(zs[-1] + 0.5 * (stretch + prev) * half / n)
        prev = stretch
    top = list(zip(zs, radii))
    return [(-z, r) for z, r in reversed(top[1:])] + top


def lathe(profile, close_bottom=True, close_top=True):
    verts = [(r * math.cos(c.TAU * k / SEG), r * math.sin(c.TAU * k / SEG), z)
             for z, r in profile for k in range(SEG)]
    faces = [(i * SEG + k, i * SEG + (k + 1) % SEG, (i + 1) * SEG + (k + 1) % SEG, (i + 1) * SEG + k)
             for i in range(len(profile) - 1) for k in range(SEG)]
    if close_bottom:
        faces.append(tuple(range(SEG - 1, -1, -1)))
    if close_top:
        base = (len(profile) - 1) * SEG
        faces.append(tuple(base + k for k in range(SEG)))
    return verts, faces


def fracture_height(rho, angle, r_neck):
    """Shared fracture surface: rough flat centre and a 45 degree shear lip at the rim."""
    lip = 0.38
    flat = 1 - lip
    drop = max(0.0, rho - flat) * r_neck
    fade = min(1.0, max(0.0, (1 - rho) / lip))
    x, y = rho * math.cos(angle), rho * math.sin(angle)
    rough = (math.sin(23 * x + 5 * y) * math.sin(19 * y - 7 * x)
             + 0.6 * math.sin(47 * x - 31 * y + 1.3) * math.sin(41 * y + 17 * x)
             + 0.4 * math.sin(83 * x + 61 * y) * math.sin(71 * y - 37 * x + 0.7))
    return -drop + 0.035 * r_neck * rough * fade


def fracture_cap(r_neck, upward):
    rings = 40
    verts = [(0, 0, fracture_height(0, 0, r_neck))]
    for i in range(1, rings + 1):
        rho = i / rings
        for k in range(SEG):
            a = c.TAU * k / SEG
            verts.append((rho * r_neck * math.cos(a), rho * r_neck * math.sin(a),
                          fracture_height(rho, a, r_neck)))
    faces = [(0, 1 + k, 1 + (k + 1) % SEG) for k in range(SEG)]
    for i in range(rings - 1):
        a, b = 1 + i * SEG, 1 + (i + 1) * SEG
        faces += [(a + k, b + k, b + (k + 1) % SEG, a + (k + 1) % SEG) for k in range(SEG)]
    return verts, faces if upward else [f[::-1] for f in faces]


def halves(profile):
    """Split the final profile at the rim of the lip; both halves share the same surface."""
    r_min = min(r for _, r in profile)
    z_rim = -0.38 * r_min
    r_rim = next(r1 + (r2 - r1) * (z_rim - z1) / (z2 - z1)
                 for (z1, r1), (z2, r2) in zip(profile, profile[1:]) if z1 <= z_rim < z2)
    low = [p for p in profile if p[0] < z_rim - 1e-4] + [(z_rim, r_rim)]
    high = [(z_rim, r_rim)] + [p for p in profile if p[0] > z_rim + 1e-4]
    return low, high, r_rim


args = c.parse_args()
scene = c.new_scene(680, 900, args)
steel = c.material("Specimen", "#C3CAD6", 1.0, 0.27)
rupture = c.material("Fracture", "#8E939C", 0.55, 0.72)
jaw = c.material("Jaw", "#3D4C6B", 0.25, 0.38, 0.3)
plate = c.material("Plate", "#4567A8", 0.1, 0.35, 0.4)

HALF0 = GAUGE + FILLET + HEAD
FLOOR = -HALF0 - 0.27


def grip(name):
    """Jaws around the head; the origin is the outer end of the specimen head."""
    pivot = bpy.data.objects.new(name, None)
    scene.collection.objects.link(pivot)
    c.box((-0.36, 0, 0.17), (0.46, 0.78, 0.62), jaw, 0.04, pivot)
    c.box((0.36, 0, 0.17), (0.46, 0.78, 0.62), jaw, 0.04, pivot)
    c.box((0, 0, -0.13), (1.36, 0.92, 0.26), plate, 0.05, pivot)
    return pivot


lower, upper = grip("Lower"), grip("Upper")
upper.rotation_euler[0] = math.pi
lower.location.z = -HALF0
c.shadow_floor(scene, FLOOR)
c.studio_lights(scene, (0, 0, 0.3), 1.25)
c.camera(scene, (2.6, -10.6, 2.3), (0, 0, 0.70), lens=59)

final = shape(T_BREAK)
parts = []
for f in c.frame_list(args.frames, TOTAL):
    t = f / FPS
    for obj in parts:
        mesh = obj.data
        bpy.data.objects.remove(obj)
        bpy.data.meshes.remove(mesh)
    parts = []
    profile = shape(min(t, T_BREAK))
    half = profile[-1][0]
    shift = half - HALF0  # the lower head stays still, the upper one moves up
    gap = 0.0
    if t <= T_BREAK:
        parts.append(c.add_mesh(scene, "Specimen", *lathe(profile), steel, smooth=True))
        parts[0].location.z = shift
    else:
        u = min(1.0, (t - T_BREAK) / (T_APART - T_BREAK))
        gap = 0.34 * (1 - (1 - u) ** 3)
        low, high, r_rim = halves(final)
        parts = [
            c.add_mesh(scene, "Low", *lathe(low, True, False), steel, smooth=True),
            c.add_mesh(scene, "LowCap", *fracture_cap(r_rim, True), rupture, smooth=True),
            c.add_mesh(scene, "High", *lathe(high, False, True), steel, smooth=True),
            c.add_mesh(scene, "HighCap", *fracture_cap(r_rim, False), rupture, smooth=True),
        ]
        for k, obj in enumerate(parts):
            obj.location.z = shift + (gap if k >= 2 else 0)
    upper.location.z = shift + half + gap
    c.render(scene, os.path.join(args.out, "tracao"), f)
