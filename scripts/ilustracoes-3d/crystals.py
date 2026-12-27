"""Ideal unit cells turning about the vertical axis: bcc, fcc, hcp and diamond.

Positions come from the lattice definition, and the script checks the number of
nearest neighbours in the infinite crystal before rendering (8, 12, 12 and 4).
"""
import itertools
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import common as c

FULL_TURN = 192  # 8 s at 24 fps
FCC = [(0, 0, 0), (0, .5, .5), (.5, 0, .5), (.5, .5, 0)]
CUBE = [(1, 0, 0), (0, 1, 0), (0, 0, 1)]
HCP_C = math.sqrt(8 / 3)  # ideal c/a for touching spheres
HEX = [(1, 0, 0), (-.5, math.sqrt(3) / 2, 0), (0, 0, HCP_C)]

# basis, lattice vectors, expected neighbours, rotational symmetry about the axis
STRUCTURES = {
    "ccc": ([(0, 0, 0), (.5, .5, .5)], CUBE, 8, 4),
    "cfc": (FCC, CUBE, 12, 4),
    "hc": ([(0, 0, 0), (1 / 3, 2 / 3, .5)], HEX, 12, 3),
    "diamante": (FCC + [tuple(x + .25 for x in p) for p in FCC], CUBE, 4, 2),
}


def crystal(basis, vectors, n=2):
    for cell in itertools.product(range(-n, n + 1), repeat=3):
        for b in basis:
            f = [cell[i] + b[i] for i in range(3)]
            yield tuple(sum(f[i] * vectors[i][k] for i in range(3)) for k in range(3))


def inside_cell(kind, p, eps=1e-6):
    x, y, z = p
    if kind != "hc":
        return all(-eps <= v <= 1 + eps for v in p)
    if not -eps <= z <= HCP_C + eps:
        return False
    # Hexagon of side a with vertices on the lattice points.
    apothem = math.sqrt(3) / 2
    return all(abs(x * math.cos(a) + y * math.sin(a)) <= apothem + eps
               for a in (math.pi / 6, math.pi / 2, 5 * math.pi / 6))


def build(kind, scene):
    basis, vectors, expected, _ = STRUCTURES[kind]
    everything = list(crystal(basis, vectors))
    for b in basis:
        origin = tuple(sum(b[i] * vectors[i][k] for i in range(3)) for k in range(3))
        dists = sorted(math.dist(origin, q) for q in everything)
        d = dists[1]
        found = sum(abs(v - d) < 1e-6 for v in dists)
        assert found == expected, (kind, found, expected)
    atoms = [p for p in everything if inside_cell(kind, p)]
    counts = {"ccc": 9, "cfc": 14, "hc": 17, "diamante": 18}
    assert len(atoms) == counts[kind], (kind, len(atoms))
    print("CHECK", kind, "neighbours", expected, "atoms drawn", len(atoms))

    if kind == "hc":
        center, size = (0, 0, HCP_C / 2), 0.90
        ring = [(math.cos(k * math.pi / 3), math.sin(k * math.pi / 3)) for k in range(6)]
        edges = [((*ring[k], z), (*ring[(k + 1) % 6], z)) for k in range(6) for z in (0, HCP_C)]
        edges += [((*r, 0), (*r, HCP_C)) for r in ring]
    else:
        center, size = (.5, .5, .5), 1.5
        corners = list(itertools.product((0, 1), repeat=3))
        edges = [(p, q) for p, q in itertools.combinations(corners, 2) if math.dist(p, q) == 1]

    def place(p):
        return tuple((p[k] - center[k]) * size for k in range(3))

    pivot = bpy.data.objects.new("Pivot", None)
    scene.collection.objects.link(pivot)
    outer = c.material("Outer", "#4567A8", 0.0, 0.28, 0.6)
    inner = c.material("Inner", "#E08A2E", 0.0, 0.28, 0.6)
    bond = c.material("Bond", "#B4BCCB", 0.0, 0.45)
    edge = c.material("Edge", "#6B7488", 0.0, 0.5)

    vertices = {tuple(round(v, 5) for v in p) for e in edges for p in e}
    radius = d * size * (0.20 if kind != "diamante" else 0.24)
    for p in atoms:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=radius,
                                             location=place(p))
        ball = bpy.context.object
        ball.data.shade_smooth()
        is_vertex = tuple(round(v, 5) for v in p) in vertices
        ball.data.materials.append(outer if is_vertex else inner)
        ball.parent = pivot
    for p, q in edges:
        c.cylinder_between(place(p), place(q), 0.011, edge, pivot)
    for p, q in itertools.combinations(atoms, 2):
        if abs(math.dist(p, q) - d) < 1e-6:
            c.cylinder_between(place(p), place(q), 0.026, bond, pivot)
    half_height = (HCP_C if kind == "hc" else 1) * size / 2
    c.shadow_floor(scene, -half_height - radius - 0.12)
    return pivot


args = c.parse_args(kind="ccc")
kinds = list(STRUCTURES) if args.kind == "all" else [args.kind]
for kind in kinds:
    scene = c.new_scene(720, 720, args)
    pivot = build(kind, scene)
    c.studio_lights(scene)
    c.camera(scene, (0, -7.6, 2.5), (0, 0, -0.08), lens=78)
    # The cell repeats itself after 1/symmetry of a turn, so only that part is rendered.
    total = FULL_TURN // STRUCTURES[kind][3]
    for f in c.frame_list(args.frames, total):
        pivot.rotation_euler[2] = math.radians(17) + c.TAU * f / FULL_TURN
        c.render(scene, os.path.join(args.out, kind), f)
