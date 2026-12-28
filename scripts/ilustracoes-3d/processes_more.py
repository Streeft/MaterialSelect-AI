"""Four more manufacturing processes: extrusion, rolling, MIG welding, fused filament (FDM).

Schematic, not to scale: no temperature, force, speed or time is used or shown. Volume is
kept constant in extrusion and rolling only so the motion looks right; nothing is reported.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # isort: skip
import common as c
from processes import (FPS, HOT, carve, drop, empty, fine, grain, linear, ramp, set_heat, smooth_by_angle, solid,
                       tube)


def sweep(scene, name, rings, mat, parent=None, angle=.6):
    """Closed solid from equally sized rings of 3D points, capped at both ends."""
    n = len(rings[0])
    verts = [p for ring in rings for p in ring]
    faces = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k)
             for i in range(len(rings) - 1) for k in range(n)]
    last = (len(rings) - 1) * n
    faces += [tuple(range(n - 1, -1, -1)), tuple(last + k for k in range(n))]
    obj = c.add_mesh(scene, name, verts, faces, mat, parent)
    smooth_by_angle(obj, angle)
    return obj


def prism(scene, name, section, x0, x1, mat, parent=None):
    """Constant (y, z) section along x."""
    return sweep(scene, name, [[(x, y, z) for y, z in section] for x in (x0, x1)], mat, parent)


def heat_field(name, cold, strength, near, far, metallic=1.0, roughness=.35):
    """Metal whose glow fades with distance from a movable point. A visual cue, not a temperature."""
    mat = c.material(name, cold, metallic, roughness)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes["Principled BSDF"]
    geo, sub, mul, size = (nodes.new(k) for k in ("ShaderNodeNewGeometry", *["ShaderNodeVectorMath"] * 3))
    sub.operation, mul.operation, size.operation = "SUBTRACT", "MULTIPLY", "LENGTH"
    heat = nodes.new("ShaderNodeMapRange")
    heat.inputs["To Min"].default_value, heat.inputs["To Max"].default_value = near, far
    links.new(geo.outputs["Position"], sub.inputs[0])
    links.new(sub.outputs[0], mul.inputs[0])
    links.new(mul.outputs[0], size.inputs[0])
    links.new(size.outputs["Value"], heat.inputs["Value"])
    base = c.srgb(cold)
    for socket, color in (
        ("Base Color", lambda h: [base[i] * (1 - h) ** 3 + HOT[i] * h * .6 for i in range(3)]),
        ("Emission Color", lambda h: [1.0, .03 + .27 * h ** 1.5, .01]),
    ):
        table = nodes.new("ShaderNodeValToRGB")
        for k in range(1, 5):
            table.color_ramp.elements.new(k / 5)
        for k, stop in enumerate(table.color_ramp.elements):
            stop.color = (*color(k / 5), 1)
        links.new(heat.outputs[0], table.inputs[0])
        links.new(table.outputs[0], bsdf.inputs[socket])
    for socket, slope, offset in (("Metallic", -metallic, metallic), ("Emission Strength", strength, 0)):
        line = nodes.new("ShaderNodeMath")
        line.operation = "MULTIPLY_ADD"
        line.inputs[1].default_value, line.inputs[2].default_value = slope, offset
        links.new(heat.outputs[0], line.inputs[0])
        links.new(line.outputs[0], bsdf.inputs[socket])

    def aim(center, falloff):
        sub.inputs[1].default_value = center
        mul.inputs[1].default_value = falloff

    return mat, aim


# --- extrusion -------------------------------------------------------------
def extrusion(scene):
    die_mat = c.material("Die", "#8793A8", .55, .3, .1)
    body = c.material("Container", "#3D4C6B", .25, .38, .3)
    liner = c.material("Liner", "#5C6E92", .35, .36, .2)
    chrome = c.material("Ram", "#C3CAD6", 1, .25)
    billet_mat = c.material("Billet", "#B9C0CC", 1, .4)
    set_heat(billet_mat, .8, "#B9C0CC", .95)
    out_mat, aim = heat_field("Profile", "#C6CCD6", .95, .8, .3, 1, .34)
    aim((-.2, 0, 0), (.36, 0, 0))
    a, b, w = .25, .23, .05  # I section
    section = [(-a, -b), (a, -b), (a, -b + 2 * w), (w, -b + 2 * w), (w, b - 2 * w), (a, b - 2 * w),
               (a, b), (-a, b), (-a, b - 2 * w), (-w, b - 2 * w), (-w, -b + 2 * w), (-a, -b + 2 * w)]
    area = abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(section, section[1:] + section[:1]))) / 2
    r, face, start = .42, -.2, -1.5
    travel, ratio = .62, math.pi * r * r / area

    def half(size_x, mid, outer, mat, cutter):
        block = c.box((mid, outer / 2, 0), (size_x, outer, 2 * outer), mat, 0)
        bpy.context.view_layer.update()
        carve(block, [cutter])
        drop(cutter)

    half(1.7, -1.05, .60, liner, c.cylinder_between((-3, 0, 0), (1, 0, 0), r + .004, liner))
    half(1.7, -1.05, .86, body, c.box((-1.05, .2, 0), (3, .80, 1.2), body, 0))
    grown = [(y + math.copysign(.006, y), z + math.copysign(.006, z)) for y, z in section]
    half(.30, face + .15, .60, die_mat, prism(scene, "cut", grown, -1, 1, die_mat))
    half(.30, face + .15, .86, body, c.box((face + .15, .2, 0), (1, .80, 1.2), body, 0))
    half(.24, face + .42, .86, body, c.cylinder_between((-1, 0, 0), (1, 0, 0), .44, body))
    ram = empty(scene, "Ram")
    solid(scene, "Pad", fine([(-.16, 0), (-.16, r - .006), (0, r - .006), (0, 0)], radius=.012), die_mat, "x", ram)
    solid(scene, "Stem", [(-1.7, .29), (-.16, .29)], chrome, "x", ram)
    solid(scene, "Head", fine([(-2.0, 0), (-2.0, .5), (-1.66, .5), (-1.66, 0)], radius=.04), body, "x", ram)
    for x in (.75, 1.35, 1.95, 2.55):  # run-out table
        c.cylinder_between((x, -.42, -b - .085), (x, .42, -b - .085), .08, chrome)
        for y in (-.44, .44):
            c.box((x, y, -.56), (.09, .07, .60), body, .01)
    for y in (-.44, .44):
        c.box((1.65, y, -.80), (2.1, .09, .12), body, .015)
    c.shadow_floor(scene, -.87)
    c.studio_lights(scene, (0, 0, .1), 1.3)
    c.camera(scene, (4.6, -9.2, 3.9), (-.05, .1, -.30), lens=58)
    state = {"parts": []}

    def frame(t):
        for o in state["parts"]:
            drop(o)
        push = linear(t, .6, 5.3)
        push = push * push * (3 - 2 * push) * .35 + push * .65
        contact = start + travel * push
        ram.location.x = contact - .34 * (1 - ramp(t, .05, .6))
        parts = [solid(scene, "Billet", [(contact + .002, r - .004), (face - .002, r - .004)], billet_mat, "x")]
        length = travel * push * ratio
        if length > .01:
            parts.append(prism(scene, "Profile", section, face, face + length, out_mat))
        state["parts"] = parts

    print("CHECK extruded length", round(travel * ratio, 2), "ratio", round(ratio, 2))
    return frame, 6.4


# --- rolling ---------------------------------------------------------------
def rolling(scene):
    roll_mat = c.material("Roll", "#AEB7C6", 1, .24)
    neck = c.material("Neck", "#5C6E92", .4, .35, .2)
    dark = c.material("Stand", "#3D4C6B", .25, .38, .3)
    mark = c.material("Mark", "#E0A93A", .3, .35)
    slab, aim = heat_field("Slab", "#A9AFBA", .95, .92, .38, 1, .45)
    aim((-2.4, 0, 0), (.17, 0, 0))
    radius, h1, h2, wide = .62, .45, .19, 1.15
    bite = math.sqrt(radius ** 2 - (radius - (h1 - h2) / 2) ** 2)
    axis_z = radius + h2 / 2

    def thick(x):
        if x <= -bite:
            return h1
        return h2 if x >= 0 else 2 * (axis_z - math.sqrt(radius ** 2 - x * x))

    lo, step, count = -3.2, .004, 1900
    volume = [0.0]
    for i in range(count):
        volume.append(volume[-1] + thick(lo + (i + .5) * step) * step)

    def at(x):
        i = min(count - 1, max(0, int((x - lo) / step)))
        return volume[i] + (volume[i + 1] - volume[i]) * ((x - lo) / step - i)

    def back(v):
        a, b = lo, lo + step * count
        for _ in range(40):
            m = (a + b) / 2
            a, b = (m, b) if at(m) < v else (a, m)
        return a

    rolls = []
    for sign in (-1, 1):
        pivot = empty(scene, "Roll", (0, 0, sign * axis_z))
        solid(scene, "Barrel", fine([(-.80, 0), (-.80, radius), (.80, radius), (.80, 0)], radius=.02), roll_mat, "x", pivot)
        solid(scene, "Neck", fine([(-1.02, 0), (-1.02, .27), (1.4, .27), (1.4, 0)], radius=.02), neck, "x", pivot)
        for k in range(3):  # painted marks, so the rotation can be seen
            a = c.TAU * k / 3
            dot = solid(scene, "Dot", [(0, .055), (.012, .055)], mark, "x", pivot)
            dot.location = (-.812, .44 * math.cos(a), .44 * math.sin(a))
        rolls.append((sign, pivot))
        c.box((0, 1.18, sign * axis_z), (.80, .30, .80), neck, .03)
    for x in (-.56, .56):  # housing behind the rolls
        c.box((x, 1.2, .08), (.26, .42, 3.0), dark, .03)
    c.box((0, 1.2, 1.62), (1.38, .44, .28), dark, .03)
    c.box((0, 1.2, -1.47), (1.7, .6, .16), dark, .03)
    for x, h in ((-2.45, h1), (-1.9, h1), (-1.35, h1), (1.35, h2), (1.9, h2), (2.45, h2), (3.0, h2)):  # tables
        c.cylinder_between((x, -.68, -h / 2 - .115), (x, .68, -h / 2 - .115), .11, roll_mat)
    for x, size in ((-1.9, 1.5), (2.18, 2.05)):
        for y in (-.74, .74):
            c.box((x, y, -.30), (size, .08, .26), dark, .02)
            for dx in (-size / 2 + .12, size / 2 - .12):
                c.box((x + dx, y, -.95), (.12, .08, 1.12), dark, .01)
    c.shadow_floor(scene, -1.55)
    c.studio_lights(scene, (0, 0, .1), 1.6)
    c.camera(scene, (2.3, -11.2, 4.3), (.27, .1, -.03), lens=59)
    corner, state = .03, {}
    tail0, long0 = -2.72, 1.24
    amount = h1 * long0
    tail1 = .36  # the whole slab has left the rolls
    v0, v1 = at(tail0), at(tail1)

    def ring(x, inset):
        y, z = wide / 2 - inset, thick(x) / 2 - inset
        out = []
        for sy, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for k in range(5):
                a = math.radians(a0 + 22.5 * k)
                out.append((x, sy * (y - corner) + corner * math.cos(a), sz * (z - corner) + corner * math.sin(a)))
        return out

    def frame(t):
        q = linear(t, .15, 5.7)
        rear_v = v0 + (v1 - v0) * q
        rear, front = back(rear_v), back(rear_v + amount)
        if "obj" in state:
            drop(state["obj"])
        n = 220
        xs = [rear + (front - rear) * i / n for i in range(n + 1)]
        rings = [ring(rear, .02)] + [ring(x, 0) for x in [rear + .02, *[x for x in xs if rear + .02 < x < front - .02], front - .02]]
        rings.append([(front, y, z) for _, y, z in ring(front, .02)])
        state["obj"] = sweep(scene, "Slab", rings, slab, angle=.5)
        # Surface speed of the rolls equals the exit speed of the sheet; they never stop.
        turn = (v1 - v0) / (5.7 - .15) / h2 / radius * t
        for sign, pivot in rolls:
            pivot.rotation_euler = (-sign * turn, 0, math.pi / 2)  # barrel axis: local x, world y

    return frame, 6.6


# --- MIG welding -----------------------------------------------------------
def welding(scene):
    plate, aim_plate = heat_field("Plate", "#8E98A8", 1.6, .55, 0, 1, .42)
    bead, aim_bead = heat_field("Bead", "#A9B1BE", 2.6, 1, 0, 1, .48)
    copper = c.material("Copper", "#C9814F", 1, .28)
    dark = c.material("Torch", "#3D4C6B", .15, .38, .3)
    black = c.material("Handle", "#2A3142", 0, .5, .2)
    wire_mat = c.material("Wire", "#D8A070", 1, .3)
    bench = c.material("Bench", "#5C6E92", .3, .42, .2)
    drop_mat = c.material("Drop", "#FFB060", 0, .4)
    arc = c.material("Arc", "#FFFFFF", 0, .5)
    for mat, color, power in ((drop_mat, (1, .45, .1, 1), 5), (arc, (.62, .80, 1, 1), 9)):
        node = mat.node_tree.nodes["Principled BSDF"]
        node.inputs["Emission Color"].default_value = color
        node.inputs["Emission Strength"].default_value = power
    gas = c.material("Gas", "#7FB2F0", 0, 1)
    gas.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = .16
    x0, x1, deep, top, root = -1.65, 1.65, .36, .23, .035
    for s in (-1, 1):
        side = [(s * root, -deep), (s * 1.05, -deep), (s * 1.05, 0), (s * top, 0)]
        obj = prism(scene, "Plate", side if s > 0 else side[::-1], x0, x1, plate)
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width, mod.segments = .008, 2
    c.box((0, 0, -deep - .13), (3.6, 2.4, .22), bench, .03)
    torch = empty(scene, "Torch")
    lean = empty(scene, "Lean")
    lean.parent = torch
    lean.rotation_euler = (math.radians(-10), math.radians(18), 0)
    nozzle = solid(scene, "Nozzle", [(.34, .125), (.50, .165), (.98, .165), (.98, .135), (.50, .135), (.34, .10)], copper,
                   parent=lean, ring=True)
    nozzle.data.materials[0] = copper
    solid(scene, "Tip", [(.38, .045), (.62, .06), (.9, .06)], copper, parent=lean)
    solid(scene, "Collar", fine([(.96, 0), (.96, .185), (1.14, .185), (1.14, 0)], radius=.02), dark, parent=lean)
    neck = [(.62 * (1 - math.cos(a)), 0, 1.12 + .62 * math.sin(a)) for a in (math.radians(62) * k / 20 for k in range(21))]
    dx, dz = math.sin(math.radians(62)), math.cos(math.radians(62))
    ex, _, ez = neck[-1]
    tube(scene, "Neck", neck, .085, dark, lean)
    tube(scene, "Grip", [(ex + dx * k * .1, 0, ez + dz * k * .1) for k in range(9)], .15, black, lean)
    tube(scene, "Wire", [(0, 0, .13), (0, 0, .5)], .022, wire_mat, lean)
    spark = solid(scene, "Arc", [(-.02, .075), (.05, .05), (.135, .018)], arc, parent=lean)
    shroud = solid(scene, "Gas", [(.0, .30), (.12, .20), (.34, .115)], gas, parent=lean)
    shroud.visible_shadow = False
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=.034)
    ball = bpy.context.object
    ball.data.shade_smooth()
    ball.data.materials.append(drop_mat)
    ball.parent = lean
    data = bpy.data.lights.new("ArcLight", "POINT")
    data.color, data.shadow_soft_size = (.72, .85, 1), .06
    glow = bpy.data.objects.new("ArcLight", data)
    glow.location = (0, 0, .11)
    glow.parent = lean
    scene.collection.objects.link(glow)
    c.shadow_floor(scene, -deep - .245)
    c.studio_lights(scene, (0, 0, .1), 1.05)
    c.camera(scene, (-4.7, -8.4, 5.0), (.16, 0, .30), lens=66)
    crown, pool, m = .075, .34, 14
    state = {}
    t0, t1 = .7, 5.4

    def seam(front):
        rings, n = [], max(3, int((front - x0) / .012))
        for i in range(n + 1):
            x = x0 + .004 + (front - x0 - .004) * i / n
            d = min(1, (front - x) / pool)
            s = math.sqrt(max(0, 1 - (1 - d) ** 2))
            level = -deep + .03 + (deep - .03 + crown) * s  # the pool is filled from the root up
            edge = root + (top - root) * min(1, (level + deep) / deep)
            half = edge + .045 * s ** 4
            calm = c.smooth((front - x) / pool - .75)
            line = []
            for k in range(m + 1):
                u = 1 - 2 * k / m
                arch = crown * s * (1 - u * u) + (level - crown * s if level < crown * s else 0)
                z = min(level, arch) if s < 1 else crown * (1 - u * u)
                z += .007 * calm * (1 - u ** 4) * math.sin(c.TAU * (x + .16 * u * u) / .085)
                line.append((x, half * u, max(z, -deep + .02)))
            line += [(x, -min(edge, top) + .004, min(line[-1][2], 0) - .012), (x, -root * .9, -deep - .004),
                     (x, root * .9, -deep - .004), (x, min(edge, top) - .004, min(line[0][2], 0) - .012)]
            rings.append(line)
        return sweep(scene, "Bead", rings, bead, angle=.9)

    def frame(t):
        if "obj" in state:
            drop(state.pop("obj"))
        run = linear(t, t0, t1)
        x = x0 + .12 + (x1 - x0 - .22) * run
        on = ramp(t, t0 - .15, t0 + .05) * (1 - ramp(t, t1, t1 + .15))
        away = 1 - ramp(t, 0, t0 - .15) + ramp(t, t1 + .2, t1 + .9)
        torch.location = (x + .10 * away, 0, .08 + .42 * away)
        for o in (spark, shroud, glow, ball):
            o.hide_render = on < .02
        # Slow, shallow variation: no strobing.
        data.energy = 34 * on * (1 + .06 * math.sin(9 * t) + .04 * math.sin(14.3 * t))
        spark.scale = (on, on, max(on, .01))
        fall = (t / .29) % 1
        ball.location = (0, 0, .125 - .125 * fall * fall)
        ball.scale = (min(1, .35 + 2 * fall),) * 3
        cool = 1 + 2.6 * ramp(t, t1, t1 + 1.2) + 30 * (1 - ramp(t, t0 - .15, t0 + .3))
        aim_bead((x, 0, 0), (1.25 * cool, 0, 0))
        aim_plate((x, 0, 0), (1.5 * cool, 2.2 * cool, 1.2))
        if t > t0 - .1:
            grow = linear(t, t0 - .1, t0 + .25)
            state["obj"] = seam(x0 + .02 + (x + .13 - x0 - .02) * max(.15, grow))

    return frame, 6.9


# --- fused filament fabrication --------------------------------------------
def filament(scene):
    plastic = c.material("Plastic", "#F2803A", 0, .38, .3)
    brass = c.material("Brass", "#D9A441", 1, .25)
    alu = c.material("Alu", "#C3CAD6", 1, .3)
    dark = c.material("Frame", "#3D4C6B", .25, .38, .3)
    bed_mat = c.material("Bed", "#59667F", .1, .35, .3)
    chrome = c.material("Rod", "#C3CAD6", 1, .22)
    floor = -.22
    c.box((0, 0, -.04), (2.7, 2.3, .08), bed_mat, .03)
    c.box((0, 0, -.13), (2.3, 1.9, .10), dark, .03)
    head = empty(scene, "Head")
    solid(scene, "Tip", [(0, .035), (.13, .13), (.20, .13)], brass, parent=head)
    solid(scene, "Hex", [(.20, .10), (.26, .10)], brass, parent=head)
    c.box((.05, 0, .37), (.42, .34, .24), alu, .02, head)
    solid(scene, "Break", [(.48, .06), (.60, .06)], alu, parent=head)
    solid(scene, "Core", [(.60, .10), (1.30, .10)], alu, parent=head)
    for k in range(7):
        solid(scene, "Fin", fine([(.62 + .1 * k, 0), (.62 + .1 * k, .235), (.665 + .1 * k, .235), (.665 + .1 * k, 0)],
                                 radius=.008), alu, parent=head)
    tube(scene, "Filament", [(0, 0, 1.2), (0, 0, 3.4)], .04, plastic, head)
    rail = empty(scene, "Rail")
    for z in (.78, 1.12):
        c.cylinder_between((-6, .40, z), (6, .40, z), .045, chrome, rail)
    c.box((0, .40, .95), (.52, .16, .56), dark, .03, head)
    c.shadow_floor(scene, floor)
    c.studio_lights(scene, (0, 0, .6), 1.25)
    c.camera(scene, (1.9, -8.6, 4.3), (0, 0, .92), lens=62)
    layers, high, steps, t0, each = 11, .125, 150, .45, .52

    def spot(k, q):
        a = c.TAU * q + math.radians(140)
        r = (.66 + .15 * math.sin(k / (layers - 1) * 4.2 - .5)) * (1 + .075 * math.cos(6 * a))
        return r * math.cos(a), r * math.sin(a), 0

    state = {"done": [], "now": None}
    end = t0 + layers * each

    def bead(k, q):
        n = max(2, round(steps * q))
        points = [spot(k, q * i / n) for i in range(n + 1)]
        obj = tube(scene, "Layer", points, .088, plastic)
        obj.scale.z = .80
        obj.location.z = high * (k + .5)
        return obj

    def frame(t):
        s = min(max(0, (t - t0) / each), layers)
        whole = min(int(s), layers)
        while len(state["done"]) > whole:
            drop(state["done"].pop())
        while len(state["done"]) < whole:
            state["done"].append(bead(len(state["done"]), 1))
        if state["now"]:
            drop(state["now"])
            state["now"] = None
        q = s - whole
        if whole < layers and q > .01:
            state["now"] = bead(whole, q)
        k = min(whole, layers - 1)
        x, y, _ = spot(k, q if whole < layers else 1)
        climb = min(1, q / .06) if k and whole < layers else 1
        lift = high * (k + climb)
        out = ramp(t, end + .05, end + .8)
        start = 1 - ramp(t, 0, t0)
        head.location = (x + 1.5 * out - .5 * start, y + .5 * out, lift + .5 * out + .4 * start)
        rail.location = (0, head.location.y, head.location.z)

    return frame, 7.2


KINDS = {"extrusao": (extrusion, 960, 720), "laminacao": (rolling, 960, 720),
         "solda": (welding, 960, 720), "filamento": (filament, 960, 720)}

if __name__ == "__main__":
    args = c.parse_args(kind="extrusao")
    build, width, height = KINDS[args.kind]
    scene = c.new_scene(width, height, args)
    pose, seconds = build(scene)
    total = round(seconds * FPS)
    print("CHECK", args.kind, "frames", total)
    for f in c.frame_list(args.frames, total):
        pose(f / FPS)
        c.render(scene, os.path.join(args.out, args.kind), f)
