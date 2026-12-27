"""Sandwich panel opening: face sheet, honeycomb core, face sheet. Schematic, not to scale."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import common as c

OPENING = 40  # rendered once; the encoder plays it forwards and backwards
LX, LY = 3.0, 2.0  # panel plan size
CORE_H, FACE_H = 0.42, 0.07
CELL, WALL = 0.15, 0.014  # hexagon side and wall thickness


def clip(p, q):
    """Liang-Barsky: keep the part of the wall inside the panel outline."""
    t0, t1 = 0.0, 1.0
    for start, delta, lim in ((p[0], q[0] - p[0], LX / 2), (p[1], q[1] - p[1], LY / 2)):
        for sign in (1, -1):
            a, b = sign * delta, lim - sign * start
            if abs(a) < 1e-12:
                if b < 0:
                    return None
            elif a > 0:
                t1 = min(t1, b / a)
            else:
                t0 = max(t0, b / a)
    if t1 - t0 < 1e-3:
        return None
    return tuple((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) for t in (t0, t1))


def honeycomb_walls():
    walls = {}
    dx, dy = math.sqrt(3) * CELL, 1.5 * CELL
    for j in range(-12, 13):
        for i in range(-12, 13):
            cx, cy = (i + (j % 2) / 2) * dx, j * dy
            pts = [(cx + CELL * math.cos(math.pi / 6 + k * math.pi / 3),
                    cy + CELL * math.sin(math.pi / 6 + k * math.pi / 3)) for k in range(6)]
            for k in range(6):
                p, q = pts[k], pts[(k + 1) % 6]
                key = (round((p[0] + q[0]) / 2, 4) + 0.0, round((p[1] + q[1]) / 2, 4) + 0.0)
                walls[key] = (p, q)  # a wall shared by two cells is drawn once
    return [w for w in (clip(p, q) for p, q in walls.values()) if w]


def core(scene, mat):
    verts, faces = [], []
    for (x1, y1), (x2, y2) in honeycomb_walls():
        length = math.hypot(x2 - x1, y2 - y1)
        ux, uy = (x2 - x1) / length, (y2 - y1) / length
        ex, ey = ux * WALL * 0.28, uy * WALL * 0.28  # tiny overlap closes the joints
        nx, ny = -uy * WALL / 2, ux * WALL / 2
        base = len(verts)
        for z in (-CORE_H / 2, CORE_H / 2):
            verts += [(x1 - ex + nx, y1 - ey + ny, z), (x1 - ex - nx, y1 - ey - ny, z),
                      (x2 + ex - nx, y2 + ey - ny, z), (x2 + ex + nx, y2 + ey + ny, z)]
        faces += [tuple(base + k for k in f) for f in
                  ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
    return c.add_mesh(scene, "Core", verts, faces, mat)


args = c.parse_args()
scene = c.new_scene(960, 720, args)
face_mat = c.material("Face", "#4567A8", 0.0, 0.55)
core_mat = c.material("Core", "#E2A857", 0.15, 0.42)

pivot = bpy.data.objects.new("Pivot", None)
scene.collection.objects.link(pivot)
bottom = c.box((0, 0, 0), (LX, LY, FACE_H), face_mat, 0.012, pivot)
middle = core(scene, core_mat)
middle.parent = pivot
top = c.box((0, 0, 0), (LX, LY, FACE_H), face_mat, 0.012, pivot)

c.shadow_floor(scene, -1.02)
c.studio_lights(scene, (0, 0, 0), 1.3)
c.camera(scene, (0, -9.0, 5.3), (0, 0, 0.02), lens=63)

for f in c.frame_list(args.frames, OPENING):
    u = c.smooth(f / (OPENING - 1))
    # The bottom sheet rests near the floor; core and top sheet lift off in order.
    z = -0.95 + 0.25 * (1 - u)
    gap = 0.50 * u
    bottom.location.z = z
    middle.location.z = z + FACE_H / 2 + gap + CORE_H / 2
    top.location.z = middle.location.z + CORE_H / 2 + gap * 2.1 + FACE_H / 2
    pivot.rotation_euler[2] = math.radians(24 + 12 * u)
    c.render(scene, os.path.join(args.out, "sanduiche"), f)
