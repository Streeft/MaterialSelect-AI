"""Four manufacturing processes: sand casting, closed-die forging, injection moulding, turning.

Schematic, not to scale: no temperature, pressure, speed or time is used or shown. Moulds
and dies are drawn cut in half so the inside can be seen; the part itself is whole.
"""
import bisect
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # isort: skip (bmesh only exists after bpy)
import bmesh
import common as c

FPS = 24
SEG = 96
HOT = (1.0, 0.23, 0.02)


def ramp(t, a, b):
    return c.smooth((t - a) / (b - a))


def linear(t, a, b):
    return min(1.0, max(0.0, (t - a) / (b - a)))


def lathe(profile, axis="z", seg=SEG, ring=False):
    """Solid of revolution from [(height, radius)], capped at both ends or closed into a ring."""
    pts = []
    for p in profile:
        if not pts or math.dist(p, pts[-1]) > 1e-6:
            pts.append(p)
    verts = []
    for h, r in pts:
        for k in range(seg):
            u, v = max(r, 1e-5) * math.cos(c.TAU * k / seg), max(r, 1e-5) * math.sin(c.TAU * k / seg)
            verts.append((u, v, h) if axis == "z" else (h, u, v))
    faces = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k)
             for i in range(len(pts) - 1) for k in range(seg)]
    last = (len(pts) - 1) * seg
    if ring:
        faces += [(last + k, last + (k + 1) % seg, (k + 1) % seg, k) for k in range(seg)]
    else:
        faces += [tuple(range(seg - 1, -1, -1)), tuple(last + k for k in range(seg))]
    return verts, faces


def fine(profile, step=0.02, radius=0.03):
    """Round the corners of a polyline profile and resample it."""
    out = [profile[0]]
    for a, b, d in zip(profile, profile[1:], profile[2:]):
        la, ld = math.dist(a, b), math.dist(b, d)
        q = min(radius, la * 0.45, ld * 0.45)
        p0 = tuple(b[i] + (a[i] - b[i]) * q / la for i in range(2))
        p1 = tuple(b[i] + (d[i] - b[i]) * q / ld for i in range(2))
        for k in range(7):
            u = k / 6
            out.append(tuple((1 - u) ** 2 * p0[i] + 2 * u * (1 - u) * b[i] + u * u * p1[i] for i in range(2)))
    out.append(profile[-1])
    dense = [out[0]]
    for a, b in zip(out, out[1:]):
        n = max(1, int(math.dist(a, b) / step))
        dense += [tuple(a[i] + (b[i] - a[i]) * k / n for i in range(2)) for k in range(1, n + 1)]
    return dense


def smooth_by_angle(obj, angle=0.6):
    obj.data.shade_smooth()
    obj.data.set_sharp_from_angle(angle=angle)


def solid(scene, name, profile, mat, axis="z", parent=None, ring=False):
    obj = c.add_mesh(scene, name, *lathe(profile, axis, ring=ring), mat, parent)
    fix = bmesh.new()
    fix.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(fix, faces=fix.faces)
    fix.to_mesh(obj.data)
    fix.free()
    smooth_by_angle(obj)
    return obj


def tube(scene, name, points, radius, mat, parent=None, radii=None):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 6
    curve.use_fill_caps = True
    line = curve.splines.new("POLY")
    line.points.add(len(points) - 1)
    for i, p in enumerate(points):
        line.points[i].co = (*p, 1)
        line.points[i].radius = radii[i] if radii else 1
    line.use_smooth = True
    curve.materials.append(mat)
    obj = bpy.data.objects.new(name, curve)
    obj.parent = parent
    scene.collection.objects.link(obj)
    return obj


def carve(obj, cutters):
    for cutter in cutters:
        mod = obj.modifiers.new("Cut", "BOOLEAN")
        mod.operation, mod.solver, mod.object = "DIFFERENCE", "EXACT", cutter
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    smooth_by_angle(obj, 0.5)


def drop(obj):
    data = obj.data
    bpy.data.objects.remove(obj)
    (bpy.data.meshes if isinstance(data, bpy.types.Mesh) else bpy.data.curves).remove(data)


def empty(scene, name, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    obj.location = location
    scene.collection.objects.link(obj)
    return obj


def set_heat(mat, heat, cold, strength=1.0):
    """0 = solid grey metal, 1 = glowing metal. Only a visual cue, not a temperature."""
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    base, cool = c.srgb(cold), (1 - heat) ** 1.6
    bsdf.inputs["Base Color"].default_value = (*(base[i] * cool + HOT[i] * heat * 0.6 for i in range(3)), 1)
    bsdf.inputs["Metallic"].default_value = 1 - heat
    bsdf.inputs["Emission Color"].default_value = (1.0, 0.03 + 0.27 * heat ** 1.5, 0.01, 1)
    bsdf.inputs["Emission Strength"].default_value = strength * heat


def grain(mat, scale, amount):
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    noise, bump = nodes.new("ShaderNodeTexNoise"), nodes.new("ShaderNodeBump")
    coord = nodes.new("ShaderNodeTexCoord")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 6
    bump.inputs["Strength"].default_value = amount
    bump.inputs["Distance"].default_value = 0.02
    links.new(coord.outputs["Object"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], nodes["Principled BSDF"].inputs["Normal"])


# --- sand casting ----------------------------------------------------------
def casting(scene):
    steel = c.material("Flask", "#3D4C6B", 0.25, 0.4, 0.3)
    sand = c.material("Sand", "#D9B27C", 0, 0.95)
    grain(sand, 60, 0.55)
    pot = c.material("Ladle", "#59606E", 0.6, 0.45)
    metal = c.material("Metal", "#B9C0CC", 1, 0.32)
    x_in, top, bottom, depth = -1.0, 0.78, -0.78, 0.85
    part = fine([(-.5, 0), (-.5, .27), (-.21, .31), (-.19, .62), (0, .66), (.13, .62), (.15, .30),
                 (.36, .26), (.36, .13), (top, .15)], radius=0.035)
    sprue = [(-.07, .085), (.52, .10), (top, .24)]
    left, right = -1.42, 0.98
    width, mid = right - left, (right + left) / 2
    halves = {}
    for name, z0, z1 in (("Cope", 0.0, top), ("Drag", bottom, 0.0)):
        pivot = empty(scene, name)
        block = c.box((mid, depth / 2, (z0 + z1) / 2), (width, depth, z1 - z0), sand, 0, pivot)
        cut_part = solid(scene, "cut", part + [(top + .05, .15)], sand)
        cut_sprue = solid(scene, "cut", sprue + [(top + .05, .25)], sand)
        cut_sprue.location.x = x_in
        cut_run = c.cylinder_between((x_in, 0, 0), (-.55, 0, 0), .065, sand)
        bpy.context.view_layer.update()
        carve(block, [cut_part, cut_sprue, cut_run])
        for o in (cut_part, cut_sprue, cut_run):
            drop(o)
        h, z = z1 - z0 - .02, (z0 + z1) / 2
        c.box((left - .035, depth / 2, z), (.07, depth + .02, h), steel, .015, pivot)
        c.box((right + .035, depth / 2, z), (.07, depth + .02, h), steel, .015, pivot)
        c.box((mid, depth + .035, z), (width + .14, .07, h), steel, .015, pivot)
        halves[name] = pivot
    ladle = empty(scene, "Ladle")
    shell = [(0, 0), (0, .22), (.5, .28), (.5, .25), (.04, .19), (.04, 0)]
    body = solid(scene, "Pot", shell, pot, parent=ladle)
    body.location = (-.28, 0, -.5)
    bath = solid(scene, "Bath", [(.05, 0), (.05, .19), (.40, .23), (.40, 0)], metal, parent=ladle)
    bath.location = body.location
    cast = empty(scene, "Cast")
    glow = c.material("Pour", "#B9C0CC", 1, 0.3)
    set_heat(glow, 1, "#B9C0CC")
    c.shadow_floor(scene, bottom - .01)
    c.studio_lights(scene, (0, 0, .2), 1.15)
    c.camera(scene, (1.7, -9.2, 3.3), (-.22, .2, .46), lens=74)

    # Constant pouring rate: the level follows from the volume already poured.
    heights = [bottom + .28 + i * (top - .06 + .5) / 400 for i in range(401)]
    area = lambda h: (max(r for (z0, r0), (z1, r1) in zip(part, part[1:]) if z0 <= h <= z1 + 1e-9
                          for r in [r0 + (r1 - r0) * ((h - z0) / (z1 - z0) if z1 > z0 else 0)]) ** 2
                      + (.01 if h > 0 else 0))
    volume = [0.0]
    for h in heights[1:]:
        volume.append(volume[-1] + area(h))
    start, end = 0.75, 3.1

    def frame(t):
        old = list(cast.children)
        for o in old:
            drop(o)
        v = linear(t, start + .18, end) * volume[-1]
        level = heights[min(400, bisect.bisect_left(volume, v))]
        pouring = start <= t <= end
        tilt = ramp(t, .15, start) - ramp(t, end, end + .45)
        away = ramp(t, end + .3, end + .9)
        ladle.rotation_euler[1] = math.radians(68) * tilt
        ladle.location = (x_in - .02 - .45 * away, 0, 1.12 + .2 * away)
        ladle.scale = (max(.001, 1 - away),) * 3
        for o in (body, bath):
            o.hide_render = away > .99
        heat = 1 - ramp(t, end + .1, 4.9)
        set_heat(metal, heat, "#B9C0CC")
        if v > 0:
            clipped = [p for p in part if p[0] < level] + [(level, math.sqrt(max(1e-4, area(level) - (.01 if level > 0 else 0))))]
            if len(clipped) > 2:
                solid(scene, "Part", clipped, metal, parent=cast)
        if level > .0:
            filled = [p for p in fine(sprue) if p[0] < level]
            if len(filled) > 1:
                solid(scene, "Sprue", filled, metal, parent=cast).location.x = x_in
        if t > start:
            q = linear(t, start + .08, start + .2)
            tube(scene, "Runner", [(x_in, 0, 0), (x_in + .43 * max(q, .02), 0, 0)], .063, metal, cast)
            if pouring and level < -.02:
                tube(scene, "Flow", [(-.62, -.02, -.02), (-.60, -.02, -.12), (-.53, -.02, -.165), (-.33, -.02, -.175),
                                     (-.27, -.02, -.23), (-.25, -.02, max(level, -.48))], .034, metal, cast)
        if pouring:
            fall = linear(t, start, start + .12)
            tube(scene, "Stream", [(x_in, 0, 1.12), (x_in + .015, 0, 1.0), (x_in + .015, 0, 1.12 - 1.14 * max(fall, .12))],
                 .042, glow, cast)
        apart = ramp(t, 4.7, 5.8)
        halves["Cope"].location.z = 1.02 * apart
        cast.location.z = .44 * apart

    return frame, 7.2


# --- closed-die forging ----------------------------------------------------
LOW = [(0, -.32), (.24, -.32), (.31, -.10), (.60, -.10), (.66, 0), (3, 0)]
UP = [(0, .36), (.20, .36), (.27, .12), (.60, .12), (.66, 0), (3, 0)]


def rounded(table):
    return fine(table, 0.01, 0.03)


def value(table, r):
    i = min(len(table) - 1, max(1, bisect.bisect_left(table, (r, -9))))
    (r0, z0), (r1, z1) = table[i - 1], table[i]
    return z0 if r1 == r0 else z0 + (z1 - z0) * min(1, max(0, (r - r0) / (r1 - r0)))


def forging(scene):
    low, up = rounded(LOW), rounded(UP)
    die = c.material("Die", "#5C6E92", 0.35, 0.36, 0.2)
    holder = c.material("Holder", "#303B54", 0.25, 0.4, 0.3)
    work = c.material("Work", "#A9AFBA", 1, 0.42)
    flash_gap, r_billet, r_end = .035, .36, .80
    n = 260

    def spread(radius, gap, s):
        """Material between the dies out to `radius`; it never enters either die."""
        base = max(value(low, r) for r in (0, .33, min(radius, .58)))
        roof = min(value(up, r) for r in (0, .33, min(radius, .58))) + gap
        bot, top_ = [], []
        for i in range(n + 1):
            r = radius * i / n
            a, b = value(low, r), value(up, r) + gap
            bot.append((max(a, base + (a - base) * s), r))
            top_.append((min(b, roof + (b - roof) * s), r))
        vol = sum((top_[i][0] - bot[i][0]) * bot[i][1] * radius / n for i in range(n + 1)) * c.TAU
        return bot, top_, vol

    target = spread(r_end, flash_gap, 1)[2]
    height = target / (math.pi * r_billet ** 2)
    gap0 = height - .10 - .12  # upper die just touching the billet
    print("CHECK billet height", round(height, 3), "first contact gap", round(gap0, 3))

    def workpiece(gap):
        s = 1 - max(0, (gap - flash_gap) / (gap0 - flash_gap))
        lo, hi = .2, 1.2
        for _ in range(40):
            m = (lo + hi) / 2
            lo, hi = (m, hi) if spread(m, gap, s ** 1.6)[2] < target else (lo, m)
        bot, top_, vol = spread(lo, gap, s ** 1.6)
        assert abs(vol / target - 1) < .01
        thick = top_[-1][0] - bot[-1][0]
        bulge = min(.05, thick * .12) * (0.25 + min(1, 4 * s))
        side = [(bot[-1][0] + thick * k / 16, lo + bulge * math.sin(math.pi * k / 16)) for k in range(1, 16)]
        return bot + side + top_[::-1]

    pivots = []
    for sign, table in ((-1, low), (1, up)):
        pivot = empty(scene, "Die")
        block = c.box((0, .475, sign * .3), (2.3, .95, .6), die, 0, pivot)
        prof = [(-sign * .05, .68)] + [(z, r) for r, z in reversed([q for q in table if q[0] <= .67])]
        cutter = solid(scene, "cut", prof, die)
        bpy.context.view_layer.update()
        carve(block, [cutter])
        drop(cutter)
        c.box((0, .475, sign * .69), (2.6, 1.1, .18), holder, .03, pivot)
        pivots.append(pivot)
    ram = c.box((0, .475, .98), (1.0, .7, .42), holder, .03, pivots[1])
    pin = solid(scene, "Pin", [(-.6, .10), (-.322, .10)], holder)
    c.shadow_floor(scene, -.78)
    c.studio_lights(scene, (0, 0, .3), 1.15)
    c.camera(scene, (1.6, -9.2, 3.0), (0, .15, .74), lens=61)
    clear = .38
    state = {}

    def frame(t):
        gap = gap0 + clear - clear * ramp(t, .35, 1.0)
        press = linear(t, 1.0, 2.7)
        gap -= (gap0 - flash_gap) * (1 - (1 - press) ** 1.5)
        shape_gap = min(gap0, gap)
        lift = ramp(t, 3.15, 4.2)
        gap = gap + (gap0 + clear - flash_gap) * lift
        if state.get("gap") != shape_gap:
            if "obj" in state:
                drop(state["obj"])
            state["obj"] = solid(scene, "Work", workpiece(shape_gap), work)
            state["gap"] = shape_gap
        pivots[1].location.z = gap
        eject = .40 * ramp(t, 4.0, 4.8)
        state["obj"].location.z = eject
        pin.location.z = eject
        set_heat(work, 1 - .55 * ramp(t, 3.0, 6.3), "#A9AFBA", .95)

    return frame, 6.4


# --- injection moulding ----------------------------------------------------
def moulding(scene):
    steel = c.material("Mould", "#8793A8", 0.45, 0.34, 0.1)
    dark = c.material("Machine", "#3D4C6B", 0.25, 0.38, 0.3)
    chrome = c.material("Screw", "#C3CAD6", 1.0, 0.25)
    plastic = c.material("Plastic", "#F2803A", 0, 0.32, 0.4)
    x0, x1, wall = -.25, .36, .055
    outer = [(x0, 0), (x0, .40), (x1, .49)]
    inner = [(x0 + wall, 0), (x0 + wall, .40 - wall), (x1, .49 - wall)]
    fo, fi = fine(outer, .012, .09), fine(inner, .012, .05)

    def cup(q):
        """Cup wall filled from the gate at the centre of the base towards the rim."""
        def upto(line):
            total = sum(math.dist(a, b) for a, b in zip(line, line[1:])) * q
            out = [line[0]]
            for a, b in zip(line, line[1:]):
                d = math.dist(a, b)
                if d >= total:
                    out.append(tuple(a[i] + (b[i] - a[i]) * total / d for i in range(2)))
                    break
                out.append(b)
                total -= d
            return out
        return upto(fo) + upto(fi)[::-1]

    fixed = c.box((-.045, .45, 0), (.81, .9, 1.5), steel, 0)
    cut = solid(scene, "cut", fo + [(x1 + .05, fo[-1][1] + .006), (x1 + .05, 0)], steel, "x")
    cut2 = solid(scene, "cut", [(-.6, .03), (x0 + .02, .045)], steel, "x")
    bpy.context.view_layer.update()
    carve(fixed, [cut, cut2])
    drop(cut), drop(cut2)
    c.box((-.53, .45, 0), (.16, 1.05, 1.72), dark, .02)
    moving = empty(scene, "Moving")
    c.box((x1 + .16, .45, 0), (.32, .9, 1.5), steel, 0, moving)
    solid(scene, "Core", fi + [(x1 + .02, fi[-1][1])], steel, "x", moving)
    c.box((x1 + .40, .45, 0), (.16, 1.05, 1.72), dark, .02, moving)
    c.cylinder_between((x1 + .48, .45, 0), (x1 + 1.0, .45, 0), .16, chrome, moving)
    # tie bars behind the mould
    for z in (-.66, .66):
        c.cylinder_between((-.6, .80, z), (2.45, .80, z), .05, chrome)
    c.box((2.5, .45, 0), (.16, 1.05, 1.72), dark, .02)

    # barrel, cut along its axis
    bx0, bx1, ri, ro = -2.95, -.95, .20, .31
    barrel = solid(scene, "Barrel", [(bx0, ro), (bx1, ro), (-.62, .12)], dark, "x")
    bore = solid(scene, "cut", [(bx0 - .1, ri), (bx1 - .02, ri), (-.80, .035), (-.4, .035)], dark, "x")
    front = c.box((-1.8, -1, 0), (4, 2, 2), dark, 0)
    throat = c.cylinder_between((-2.45, 0, 0), (-2.45, 0, 1), .13, dark)
    bpy.context.view_layer.update()
    carve(barrel, [bore, front, throat])
    drop(bore), drop(throat)
    hopper = solid(scene, "Hopper", [(.25, .15), (.52, .15), (1.0, .46), (1.0, .43), (.53, .13), (.25, .13)], dark, ring=True)
    hopper.location.x = -2.45
    bpy.context.view_layer.update()
    front.location.y = -1
    carve(hopper, [front])
    drop(front)
    c.box((-2.25, .25, -.62), (2.2, .5, .60), dark, .04)
    c.box((-3.14, .05, 0), (.46, .82, .84), dark, .05)  # drive housing
    band_mat = c.material("Band", "#8793A8", .6, .35)
    for x in (-1.95, -1.6, -1.25):  # heater bands
        band = solid(scene, "Band", [(x - .11, ro + .001), (x - .11, ro + .035), (x + .11, ro + .035), (x + .11, ro + .001)],
                     band_mat, "x", ring=True)
        half = c.box((-1.8, -1, 0), (4, 2, 2), dark, 0)
        bpy.context.view_layer.update()
        carve(band, [half])
        drop(half)

    # screw: origin at the tip
    screw = empty(scene, "Screw")
    solid(scene, "Core", [(-1.78, .105), (-.10, .105), (0, .02)], chrome, "x", screw)
    verts, faces = [], []
    turns, pitch, m = 6, .25, 48
    count = turns * m
    for i in range(count + 1):
        a, x = c.TAU * i / m, -.12 - pitch * i / m
        for dx, r in ((-.02, .09), (-.014, .192), (.014, .192), (.02, .09)):
            verts.append((x + dx, r * math.cos(a), r * math.sin(a)))
    for i in range(count):
        for k in range(4):
            faces.append((4 * i + k, 4 * i + (k + 1) % 4, 4 * i + 4 + (k + 1) % 4, 4 * i + 4 + k))
    smooth_by_angle(c.add_mesh(scene, "Flight", verts, faces, chrome, screw), .8)
    lining = solid(scene, "Lining", [(-2.75, .199), (-.96, .199), (-.96, .165), (-2.75, .165)], plastic, "x", ring=True)
    half = c.box((-1.8, -1, 0), (4, 2, 2), dark, 0)
    bpy.context.view_layer.update()
    carve(lining, [half])
    drop(half)

    rng = random.Random(4)
    pellets = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=.034)
    seed = bpy.context.object
    seed.data.shade_smooth()
    seed.data.materials.append(plastic)
    tries = 0
    while len(pellets) < 330 and tries < 60000:
        tries += 1
        z = rng.uniform(.24, .93)
        r = .10 if z < .53 else .10 + (z - .53) / .47 * .30
        a, d = rng.uniform(0, c.TAU), r * math.sqrt(rng.random())
        p = (d * math.cos(a), abs(d * math.sin(a)) - .02, z)
        if all(math.dist(p, q[0]) > .056 for q in pellets):
            o = bpy.data.objects.new("Pellet", seed.data)
            o.scale = (1, 1, rng.uniform(.75, 1.2))
            scene.collection.objects.link(o)
            pellets.append((p, o))
    seed.hide_render = True
    c.shadow_floor(scene, -.93)
    c.studio_lights(scene, (-.3, 0, .2), 1.5)
    c.camera(scene, (.9, -11.5, 3.0), (-.30, .2, .04), lens=64)
    back, ahead = -1.45, -.97
    state = {"parts": []}

    def frame(t):
        inject = ramp(t, .4, 1.9)
        refill = linear(t, 2.3, 4.0)
        tip = back + (ahead - back) * (inject - c.smooth(refill))
        screw.location.x = tip
        screw.rotation_euler[0] = -c.TAU * 4 * refill
        for o in state["parts"]:
            drop(o)
        parts = [solid(scene, "Melt", [(tip - .02, .195), (bx1 - .02, .195), (-.80, .034), (-.45, .034)], plastic, "x")]
        q = linear(t, .55, 1.85)
        opening = 1.25 * ramp(t, 4.15, 5.1)
        moving.location.x = opening
        if t > .4:
            parts.append(solid(scene, "Gate", [(-.6, .028), (x0 + .01, .042)], plastic, "x"))
            parts[-1].hide_render = opening > .02
        if q > 0.01:
            piece = solid(scene, "Cup", cup(q), plastic, "x")
            off = .72 * ramp(t, 5.15, 5.6)
            fall = max(0, t - 5.6)
            z = max(-.43, -3.2 * fall * fall)
            piece.location = (opening - off, -.45 * min(1, fall / .37) * 1.0, z)
            piece.rotation_euler[1] = -.17 * min(1, fall / .37)
            parts.append(piece)
        state["parts"] = parts
        sink = .22 * refill
        for (x, y, z), o in pellets:
            pos = z - sink
            squeeze = 1 if z < .53 else (.10 + max(0, pos - .53) / .47 * .30) / (.10 + (z - .53) / .47 * .30)
            o.location = (-2.45 + x * squeeze, y * squeeze, pos)
            o.hide_render = pos < .17

    return frame, 7.0


# --- turning ---------------------------------------------------------------
def turning(scene):
    dark = c.material("Chuck", "#3D4C6B", 0.3, 0.36, 0.3)
    jaw = c.material("Jaw", "#8793A8", 0.7, 0.3)
    raw = c.material("Raw", "#7C8493", 0.7, 0.55)
    grain(raw, 40, .15)
    done = c.material("Turned", "#D3D9E3", 1, 0.2)
    shank = c.material("Shank", "#4567A8", 0.2, 0.36, 0.3)
    insert = c.material("Insert", "#E0A93A", 0.7, 0.3)
    chip_mat = c.material("Chip", "#C9CFDA", 1, 0.25)
    r0, r1, floor = .36, .25, -.86
    spin = empty(scene, "Spin")
    solid(scene, "Body", fine([(-2.0, 0), (-2.0, .78), (-1.45, .78), (-1.45, 0)], radius=.05), dark, "x", spin)
    for k in range(3):
        arm = empty(scene, "Arm")
        arm.parent = spin
        arm.rotation_euler[0] = c.TAU * k / 3 + .3
        c.box((-1.36, 0, .56), (.22, .26, .40), jaw, .02, arm)
        c.box((-1.24, 0, .46), (.46, .22, .20), jaw, .02, arm)
    c.box((-2.2, 0, -.05), (.5, 1.3, 1.62), dark, .06)
    tool = empty(scene, "Tool")
    c.box((.17, -.86, -.13), (.24, 1.0, .22), shank, .02, tool)
    c.box((.17, -1.25, -.16), (.62, .62, .50), dark, .04, tool)
    c.box((.17, -1.25, -.63), (.86, .84, .43), jaw, .03, tool)
    # insert: a rhombus whose sharp corner is the cutting point
    tip = [(0, 0), (.27, -.07), (.30, -.36), (.035, -.29)]
    v = [(x, y, z) for z in (-.07, .004) for x, y in tip]
    c.add_mesh(scene, "Insert", v, [(3, 2, 1, 0), (4, 5, 6, 7)] + [(k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k) for k in range(4)],
               insert, tool)
    c.shadow_floor(scene, floor)
    c.studio_lights(scene, (-.2, 0, 0), 1.3)
    c.camera(scene, (2.7, -8.0, 5.3), (-.22, -.46, -.22), lens=59)
    end, begin, finish = 1.35, 1.42, -.72
    axis = (.52, -.50, .70)
    norm = math.hypot(*axis)
    ax = tuple(a / norm for a in axis)
    e1 = (ax[1], -ax[0], 0)
    ln = math.hypot(*e1)
    e1 = tuple(a / ln for a in e1)
    e2 = tuple(ax[(i + 1) % 3] * e1[(i + 2) % 3] - ax[(i + 2) % 3] * e1[(i + 1) % 3] for i in range(3))
    period, t0, t1 = .95, .75, 4.75
    state = {"parts": []}

    def curl(length, name):
        """Helical chip: it starts at the cutting point and corkscrews away from it."""
        steps = max(8, int(length * 200))
        verts, faces = [], []
        for i in range(steps + 1):
            s = length * i / steps
            a = 21 * (s - length) + 1
            r = .13 * c.smooth(s / .30)
            for w in (0, .062):
                verts.append(tuple(ax[j] * (s * .8 + w) + r * (math.cos(a) * e1[j] + math.sin(a) * e2[j]) for j in range(3)))
        faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(steps)]
        obj = c.add_mesh(scene, name, verts, faces, chip_mat, smooth=True)
        mod = obj.modifiers.new("Thick", "SOLIDIFY")
        mod.thickness = .011
        return obj

    def frame(t):
        for o in state["parts"]:
            drop(o)
        cut = linear(t, t0, t1)
        x = begin + (finish - begin) * cut
        back = ramp(t, t1 + .05, t1 + .7)
        enter = 1 - ramp(t, 0, t0 - .1)
        tool.location = (x, -r1 - .55 * back - .14 * enter, 0)
        spin.rotation_euler[0] = c.TAU * 1.1 * t
        xs = min(end, x)
        parts = [solid(scene, "Raw", [(-1.45, r0), (xs - (0 if x < end else .02), r0), (xs, r0 - (.0 if x < end else .02))], raw, "x")]
        if x < end - .01:
            parts.append(solid(scene, "Turned", [(xs - .02, r1), (end - .02, r1), (end, r1 - .02)], done, "x"))
            # freshly cut shoulder
            parts.append(solid(scene, "Shoulder", [(xs - .001, r0 - .001), (xs + .012, r0 - .012), (xs + .015, r1)], done, "x"))
        parts[0].rotation_euler[0] = spin.rotation_euler[0]
        first = t0 + (begin - end) / (begin - finish) * (t1 - t0)
        k = 0
        while first + k * period < min(t, t1):
            born = first + k * period
            gone = min(born + period, t1)
            length = .95 * linear(min(t, gone), born, born + period)
            if length > .03:
                o = curl(length, "Chip")
                bx = begin + (finish - begin) * linear(min(t, gone), t0, t1)
                o.location = (bx, -r1, .01)
                if t > gone:
                    f = t - gone
                    rest = floor + .14
                    o.location = (bx + .35 * min(f, .6), -r1 - 1.15 * min(f, .6), max(rest, .01 + .5 * f - 4.2 * f * f))
                    o.rotation_euler = (0, .72 * min(1, f / .45), .5 * k * min(1, f / .45))
                parts.append(o)
            k += 1
        state["parts"] = parts

    return frame, 6.0


KINDS = {"fundicao": (casting, 960, 720), "forjamento": (forging, 960, 720),
         "injecao": (moulding, 1120, 630), "torneamento": (turning, 960, 720)}

if __name__ == "__main__":
    args = c.parse_args(kind="fundicao")
    build, width, height = KINDS[args.kind]
    scene = c.new_scene(width, height, args)
    pose, seconds = build(scene)
    total = round(seconds * FPS)
    print("CHECK", args.kind, "frames", total)
    for f in c.frame_list(args.frames, total):
        pose(f / FPS)
        c.render(scene, os.path.join(args.out, args.kind), f)
