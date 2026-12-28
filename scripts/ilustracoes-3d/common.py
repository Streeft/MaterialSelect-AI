"""Shared Blender helpers. Didactic illustrations, not to scale, no computed results."""
import argparse
import math
import os
import sys

import bpy
from mathutils import Vector


def parse_args(**extra):
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--out", required=True)
    p.add_argument("--scale", type=float, default=1.0)
    p.add_argument("--samples", type=int, default=128)
    p.add_argument("--frames", default="all", help="'all' or a comma separated list")
    for name, default in extra.items():
        p.add_argument("--" + name, default=default)
    return p.parse_args(argv)


def frame_list(spec, total):
    return range(total) if spec == "all" else [int(x) for x in spec.split(",")]


def srgb(hex_color):
    channels = [int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return (*lin, 1.0)


def enable_gpu(scene):
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.refresh_devices()
        except Exception as exc:
            print("GPU backend unavailable:", backend, exc)
            continue
        gpus = [d for d in prefs.devices if d.type == backend]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == backend
            scene.cycles.device = "GPU"
            print("RENDER DEVICE:", backend, [d.name for d in gpus])
            return
    print("RENDER DEVICE: CPU")


def new_scene(width, height, args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    enable_gpu(scene)
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.denoising_use_gpu = True
    scene.cycles.seed = 7
    scene.render.resolution_x = int(width * args.scale) // 2 * 2
    scene.render.resolution_y = int(height * args.scale) // 2 * 2
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.use_persistent_data = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("Studio")
    scene.world = world
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    # Vertical gradient: gives metals something to reflect without an external HDRI.
    coord = nodes.new("ShaderNodeTexCoord")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    ramp = nodes.new("ShaderNodeValToRGB")
    remap = nodes.new("ShaderNodeMapRange")
    remap.inputs["From Min"].default_value = -1
    ramp.color_ramp.elements[0].color = (0.10, 0.11, 0.13, 1)
    ramp.color_ramp.elements[1].color = (0.85, 0.88, 0.95, 1)
    links.new(coord.outputs["Generated"], sep.inputs[0])
    links.new(sep.outputs["Z"], remap.inputs["Value"])
    links.new(remap.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], nodes["Background"].inputs["Color"])
    nodes["Background"].inputs["Strength"].default_value = 0.55
    return scene


def material(name, color, metallic=0.0, roughness=0.4, coat=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = srgb(color)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Coat Weight"].default_value = coat
    return mat


def look_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def camera(scene, location, target, lens=70):
    data = bpy.data.cameras.new("Camera")
    data.lens = lens
    cam = bpy.data.objects.new("Camera", data)
    cam.location = location
    look_at(cam, target)
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam


def area_light(scene, location, target, size, power):
    data = bpy.data.lights.new("Area", "AREA")
    data.size = size
    data.energy = power
    light = bpy.data.objects.new("Area", data)
    light.location = location
    look_at(light, target)
    scene.collection.objects.link(light)


def studio_lights(scene, target=(0, 0, 0), k=1.0):
    area_light(scene, (-4, -4, 6), target, 3.0, 420 * k)
    area_light(scene, (6, -3, 3), target, 4.0, 80 * k)
    area_light(scene, (-3.5, 5, 4.5), target, 2.0, 240 * k)


def shadow_floor(scene, z):
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, z))
    bpy.context.object.is_shadow_catcher = True


def add_mesh(scene, name, verts, faces, mat, parent=None, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    if smooth:
        mesh.shade_smooth()
    obj = bpy.data.objects.new(name, mesh)
    obj.parent = parent
    scene.collection.objects.link(obj)
    return obj


def cylinder_between(p, q, radius, mat, parent=None):
    p, q = Vector(p), Vector(q)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=(q - p).length,
                                        location=(p + q) / 2)
    obj = bpy.context.object
    obj.rotation_euler = (q - p).to_track_quat("Z", "Y").to_euler()
    obj.data.shade_smooth()
    obj.data.materials.append(mat)
    obj.parent = parent
    return obj


def box(center, size, mat, bevel=0.02, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 4
    obj.data.materials.append(mat)
    obj.parent = parent
    return obj


def render(scene, out_dir, frame):
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.abspath(os.path.join(out_dir, f"{frame:04d}.png"))
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("FRAME", path, flush=True)


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


TAU = math.tau
