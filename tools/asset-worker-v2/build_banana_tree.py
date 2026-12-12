#!/usr/bin/env python3
"""Build a CPU-only volumetric banana-tree candidate from the existing HD source PNG.

Run through Blender:
  blender --background --factory-startup --python build_banana_tree.py -- \
    --source <repo>/game-assets/masters/psl02/candidates/banana-01.png \
    --output-dir <repo>/experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree

The full-resolution source image is embedded unchanged as a curved front detail
surface. Independent procedural meshes provide the pseudostem, petioles, leaf
blades, fruit bunch, and blossom for actual depth and 360-degree inspection.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector, Quaternion


HEIGHT = 3.0
CAMERA_ELEVATION_DEG = 25.0
SOURCE_GRID_X = 64
SOURCE_GRID_Y = 58


def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--height", type=float, default=HEIGHT)
    parser.add_argument("--grid-x", type=int, default=SOURCE_GRID_X)
    parser.add_argument("--grid-y", type=int, default=SOURCE_GRID_Y)
    return parser.parse_args(argv)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def srgb(hex_value: str):
    value = hex_value.lstrip("#")
    rgb = [int(value[index : index + 2], 16) / 255.0 for index in (0, 2, 4)]
    return tuple(
        component / 12.92 if component <= 0.04045 else ((component + 0.055) / 1.055) ** 2.4
        for component in rgb
    )


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for collection in list(bpy.data.collections):
        if collection.name != "Collection":
            bpy.data.collections.remove(collection)
    root = bpy.context.scene.collection
    for collection in list(root.children):
        root.children.unlink(collection)
    return root


def make_collection(name: str):
    collection = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)
    return collection


def move_to_collection(obj, collection):
    for existing in list(obj.users_collection):
        existing.objects.unlink(obj)
    collection.objects.link(obj)
    return obj


def make_color_material(name: str, color, roughness=0.72, subsurface=0.0):
    material = bpy.data.materials.new(name)
    material.diffuse_color = (*color, 1.0)
    material.use_nodes = True
    principled = material.node_tree.nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value = (*color, 1.0)
    principled.inputs["Roughness"].default_value = roughness
    principled.inputs["Subsurface Weight"].default_value = subsurface
    noise = material.node_tree.nodes.new("ShaderNodeTexNoise")
    noise.name = name + "_Fine_Surface"
    noise.inputs["Scale"].default_value = 92.0
    noise.inputs["Detail"].default_value = 2.0
    bump = material.node_tree.nodes.new("ShaderNodeBump")
    bump.name = name + "_Micro_Relief"
    bump.inputs["Strength"].default_value = 0.11
    bump.inputs["Distance"].default_value = 0.012
    material.node_tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    material.node_tree.links.new(bump.outputs["Normal"], principled.inputs["Normal"])
    return material


def create_source_material(image):
    material = bpy.data.materials.new("BANANA_TREE_V2_Source_Texture_Unchanged")
    material.use_nodes = True
    material.use_backface_culling = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    principled = nodes.get("Principled BSDF")
    principled.inputs["Roughness"].default_value = 0.92
    principled.inputs["Metallic"].default_value = 0.0
    principled.inputs["Emission Strength"].default_value = 0.22
    texture = nodes.new("ShaderNodeTexImage")
    texture.name = "Original Banana Master PNG"
    texture.label = "Original PNG; embedded without pixel edits"
    texture.image = image
    texture.interpolation = "Linear"
    links.new(texture.outputs["Color"], principled.inputs["Base Color"])
    links.new(texture.outputs["Color"], principled.inputs["Emission Color"])
    links.new(texture.outputs["Alpha"], principled.inputs["Alpha"])
    try:
        material.surface_render_method = "DITHERED"
    except Exception:
        pass
    return material


def create_curved_source_shell(image, collection, width, height, grid_x, grid_y, material):
    vertices = []
    uv_by_vertex = []
    faces = []
    for row in range(grid_y + 1):
        v = 1.0 - row / grid_y
        for column in range(grid_x + 1):
            u = column / grid_x
            x = (u - 0.5) * width
            z = (1.0 - row / grid_y) * height
            canopy_bow = -0.15 * math.cos((u - 0.5) * math.pi)
            lateral_wave = 0.025 * math.sin(5.0 * math.pi * u) * math.sin(math.pi * v)
            trunk_relief = 0.035 if (0.39 < u < 0.62 and v < 0.53) else 0.0
            fruit_relief = -0.07 if (0.54 < u < 0.72 and 0.39 < v < 0.75) else 0.0
            y = -0.24 + canopy_bow + lateral_wave + trunk_relief + fruit_relief
            vertices.append((x, y, z))
            uv_by_vertex.append((u, v))
    for row in range(grid_y):
        for column in range(grid_x):
            top_left = row * (grid_x + 1) + column
            top_right = top_left + 1
            bottom_left = top_left + grid_x + 1
            bottom_right = bottom_left + 1
            # Reverse winding so the visible side faces the camera at azimuth 0.
            faces.append((top_left, bottom_left, bottom_right, top_right))

    mesh = bpy.data.meshes.new("BANANA_TREE_V2_Source_Relief_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for polygon in mesh.polygons:
        polygon.use_smooth = True
        for loop_index in polygon.loop_indices:
            vertex_index = mesh.loops[loop_index].vertex_index
            uv_layer.data[loop_index].uv = uv_by_vertex[vertex_index]
    obj = bpy.data.objects.new("BANANA_TREE_V2_Source_Detail_Relief", mesh)
    collection.objects.link(obj)
    obj.data.materials.append(material)
    obj["assetId"] = "PSL02-BANANA-01"
    obj["sourceTexture"] = "game-assets/masters/psl02/candidates/banana-01.png"
    obj["role"] = "curved source-detail relief; not the only 3D geometry"
    return obj


def make_mesh_object(name, vertices, faces, collection, material, smooth=True):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    if material:
        obj.data.materials.append(material)
    if smooth:
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    return obj


def tube_mesh(name, path_points, radii, collection, material, sides=12):
    points = [Vector(point) for point in path_points]
    vertices = []
    faces = []
    for index, point in enumerate(points):
        previous = points[max(0, index - 1)]
        following = points[min(len(points) - 1, index + 1)]
        tangent = (following - previous).normalized()
        reference = Vector((0.0, 1.0, 0.0)) if abs(tangent.z) > 0.92 else Vector((0.0, 0.0, 1.0))
        axis_a = tangent.cross(reference).normalized()
        axis_b = tangent.cross(axis_a).normalized()
        for side in range(sides):
            angle = 2.0 * math.pi * side / sides
            radial = axis_a * math.cos(angle) + axis_b * math.sin(angle)
            vertex = point + radial * radii[index]
            vertices.append(tuple(vertex))
    for ring in range(len(points) - 1):
        for side in range(sides):
            a = ring * sides + side
            b = ring * sides + (side + 1) % sides
            c = (ring + 1) * sides + (side + 1) % sides
            d = (ring + 1) * sides + side
            faces.append((a, b, c, d))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple((len(points) - 1) * sides + side for side in range(sides)))
    return make_mesh_object(name, vertices, faces, collection, material)


def create_leaf(name, start_xz, end_xz, max_width, center_y, collection, material, midrib_material, seed):
    start = Vector((start_xz[0], start_xz[1]))
    end = Vector((end_xz[0], end_xz[1]))
    direction = (end - start).normalized()
    perpendicular = Vector((-direction.y, direction.x))
    rows = 30
    columns = 20
    vertices = []
    faces = []
    for row in range(rows + 1):
        t = 0.025 + 0.97 * row / rows
        width = max_width * (math.sin(math.pi * t) ** 0.62)
        if t > 0.55:
            tear = 0.09 * max(0.0, math.sin((t - 0.55) * 28.0 * math.pi + seed))
            width *= 1.0 - tear
        center = start.lerp(end, t)
        center.y += 0.08 * math.sin(math.pi * t) * math.sin(seed)
        for column in range(columns + 1):
            s = -1.0 + 2.0 * column / columns
            xy = center + perpendicular * (s * width)
            cup = 0.12 * (1.0 - s * s) * math.sin(math.pi * t)
            rib = 0.025 * math.exp(-((s / 0.075) ** 2)) * math.sin(math.pi * t)
            wave = 0.018 * math.sin(4.0 * math.pi * t + seed) * s
            y = center_y - cup - rib + wave
            vertices.append((xy.x, y, xy.y))
    for row in range(rows):
        for column in range(columns):
            a = row * (columns + 1) + column
            b = (row + 1) * (columns + 1) + column
            c = b + 1
            d = a + 1
            faces.append((a, b, c, d))
    obj = make_mesh_object(name, vertices, faces, collection, material)
    obj.data.materials.append(midrib_material)
    for polygon_index, polygon in enumerate(obj.data.polygons):
        column = polygon_index % columns
        if column in (columns // 2 - 1, columns // 2):
            polygon.material_index = 1
    obj["part"] = "leaf blade"
    return obj


def make_banana(name, center, length, bend, rotation_y, collection, material, tip_material):
    x, y, z = center
    samples = 16
    path = []
    radii = []
    for index in range(samples):
        t = index / (samples - 1)
        curve = math.sin(math.pi * t)
        local_x = bend * curve * (0.55 + 0.45 * t)
        local_z = length * (0.5 - t)
        local_y = 0.025 * math.sin(math.pi * t)
        point = Vector((local_x, local_y, local_z))
        point.rotate(Quaternion(Vector((0.0, 1.0, 0.0)), rotation_y))
        path.append((x + point.x, y + point.y, z + point.z))
        radii.append(0.008 + 0.065 * (math.sin(math.pi * (0.04 + 0.92 * t)) ** 0.55))
    obj = tube_mesh(name, path, radii, collection, material, sides=10)
    obj["part"] = "individual banana fruit"
    for end_index, endpoint in enumerate((path[0], path[-1])):
        tip = Vector(endpoint)
        tip_radius = 0.014
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=tip_radius, location=tip)
        cap = bpy.context.object
        cap.name = f"{name}_Tip_{end_index + 1}"
        cap.data.materials.append(tip_material)
        move_to_collection(cap, collection)
    return obj


def create_model(source_path: Path, out_dir: Path, height: float, grid_x: int, grid_y: int):
    if not source_path.is_file():
        raise FileNotFoundError(source_path)
    out_dir.mkdir(parents=True, exist_ok=True)
    clear_scene()
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0

    model = make_collection("BANANA_TREE_V2")
    stems = make_collection("01_Pseudostem_And_Petioles")
    leaves = make_collection("02_Leaves")
    fruit = make_collection("03_Fruit_And_Blossom")
    source_detail = make_collection("00_Source_Texture_Relief")

    source_image = bpy.data.images.load(str(source_path.resolve()), check_existing=False)
    source_image.alpha_mode = "STRAIGHT"
    source_image.pack()
    source_hash = sha256_file(source_path)
    source_width, source_height = source_image.size
    width = height * (source_width / source_height)

    leaf_green = make_color_material("Leaf_Green", srgb("#68962A"), 0.72, 0.035)
    leaf_light = make_color_material("Leaf_Light_Green", srgb("#A4C43B"), 0.68, 0.04)
    leaf_dark = make_color_material("Leaf_Shadow_Green", srgb("#477126"), 0.76, 0.025)
    midrib = make_color_material("Leaf_Midrib_Warm_Green", srgb("#A6BC48"), 0.7, 0.02)
    pseudostem_mat = make_color_material("Pseudostem_Green", srgb("#8D8B34"), 0.8, 0.035)
    sheath_mat = make_color_material("Pseudostem_Dried_Sheath", srgb("#9A6335"), 0.82, 0.01)
    banana_mat = make_color_material("Banana_Fruit_Unripe", srgb("#B2C633"), 0.57, 0.015)
    banana_shadow = make_color_material("Banana_Fruit_Shadow", srgb("#76851F"), 0.62, 0.01)
    banana_tip = make_color_material("Banana_Fruit_Tip", srgb("#74522D"), 0.76, 0.0)
    blossom_mat = make_color_material("Banana_Blossom_Red_Purple", srgb("#9D3347"), 0.64, 0.015)
    blossom_bract = make_color_material("Banana_Blossom_Bract", srgb("#6F6B2A"), 0.7, 0.0)

    source_material = create_source_material(source_image)
    shell = create_curved_source_shell(source_image, source_detail, width, height, grid_x, grid_y, source_material)

    # Put every model part beneath one named root for reliable selection and GLB export.
    root = bpy.data.objects.new("BANANA_TREE_V2_ROOT", None)
    model.objects.link(root)
    root["assetId"] = "PSL02-BANANA-01"
    root["sourceSHA256"] = source_hash
    root["sourceFile"] = "game-assets/masters/psl02/candidates/banana-01.png"
    root["cameraElevationDeg"] = CAMERA_ELEVATION_DEG
    root["reconstructionMethod"] = "curved source texture relief plus separate CPU-generated 3D meshes"
    shell.parent = root

    # Volumetric pseudostem, papery sheaths, and basal root flares.
    stem_path = [
        (0.02, 0.12, 0.00), (0.00, 0.10, 0.18), (-0.02, 0.08, 0.45),
        (-0.03, 0.06, 0.78), (-0.01, 0.06, 1.10), (0.03, 0.05, 1.42),
        (0.04, 0.06, 1.72), (0.02, 0.08, 1.98), (0.00, 0.10, 2.18),
    ]
    stem_radii = [0.25, 0.23, 0.19, 0.16, 0.145, 0.13, 0.12, 0.11, 0.10]
    trunk = tube_mesh("BANANA_TREE_V2_Pseudostem", stem_path, stem_radii, stems, pseudostem_mat, sides=20)
    trunk["part"] = "pseudostem"
    for index, side in enumerate((-1.0, -0.45, 0.3, 0.78, 1.0)):
        start = (side * 0.07, 0.10 + 0.02 * index, 0.10)
        end = (side * 0.43, 0.12 + 0.08 * math.cos(index), 0.00)
        path = [start, (start[0] * 0.75 + end[0] * 0.25, start[1], 0.065), end]
        tube_mesh(f"BANANA_TREE_V2_RootFlare_{index + 1}", path, [0.08, 0.055, 0.014], stems, sheath_mat, sides=9)

    # Curved petioles connect the pseudostem to each leaf base.
    leaf_specs = [
        ("Leaf_01_Upper_Left", (0.00, 2.02), (-1.42, 2.78), 0.30, 0.12, leaf_light, 0.4),
        ("Leaf_02_Left_Wide", (-0.04, 1.96), (-1.58, 2.06), 0.34, 0.15, leaf_green, 1.2),
        ("Leaf_03_Left_Droop", (-0.02, 1.92), (-1.24, 1.38), 0.30, -0.05, leaf_dark, 2.1),
        ("Leaf_04_Crown_Top", (-0.03, 2.10), (-0.18, 2.96), 0.28, 0.32, leaf_light, 2.8),
        ("Leaf_05_Upper_Right", (0.06, 2.02), (1.48, 2.64), 0.31, 0.34, leaf_green, 3.5),
        ("Leaf_06_Right_Wide", (0.08, 1.95), (1.62, 2.08), 0.34, 0.02, leaf_light, 4.2),
        ("Leaf_07_Right_Droop", (0.10, 1.91), (1.42, 1.47), 0.31, 0.24, leaf_dark, 4.9),
        ("Leaf_08_Rear_Crown", (0.00, 2.10), (0.70, 2.88), 0.27, 0.58, leaf_dark, 5.6),
        ("Leaf_09_Rear_Left", (-0.03, 1.96), (-1.10, 2.48), 0.26, 0.56, leaf_dark, 6.3),
    ]
    for index, (name, start, end, width_max, depth, material, seed) in enumerate(leaf_specs):
        base = (start[0], depth + 0.08, start[1])
        tip = (end[0], depth, end[1])
        petiole_points = [
            (0.02, 0.06, 1.92 + 0.025 * index),
            (base[0] * 0.25, depth + 0.04, base[2] * 0.80 + 0.38),
            base,
        ]
        tube_mesh(f"BANANA_TREE_V2_Petiole_{index + 1:02d}", petiole_points, [0.065, 0.042, 0.018], stems, midrib, sides=8)
        create_leaf(name, start, end, width_max, depth, leaves, material, midrib, seed)

    # Dried outer pseudostem sheaths preserve the warm ochre/brown detail in the source.
    for index, (side, rise, lean) in enumerate(((-1, 0.42, -0.35), (1, 0.55, 0.38), (-1, 0.82, -0.25), (1, 0.76, 0.30))):
        start = (side * 0.02, 0.015, rise)
        end = (side * (0.35 + index * 0.025), 0.00, rise - 0.42 + 0.05 * index)
        tube_mesh(
            f"BANANA_TREE_V2_Dried_Sheath_{index + 1}",
            [start, (start[0] + lean * 0.18, -0.02, rise - 0.12), end],
            [0.10, 0.07, 0.012],
            stems,
            sheath_mat,
            sides=9,
        )

    # Peduncle and individual curved bananas form a real volumetric bunch.
    bunch_x, bunch_y, bunch_z = 0.39, -0.015, 1.43
    peduncle_points = [(0.15, 0.04, 2.08), (0.30, 0.01, 1.95), (0.39, -0.01, 1.78), (bunch_x, bunch_y, bunch_z + 0.22)]
    tube_mesh("BANANA_TREE_V2_Fruit_Peduncle", peduncle_points, [0.08, 0.06, 0.045, 0.038], fruit, pseudostem_mat, sides=10)
    for row, count in enumerate((7, 6)):
        row_z = bunch_z + (0.13 if row == 0 else -0.12)
        row_width = 0.61 if row == 0 else 0.54
        for index in range(count):
            fraction = (index / (count - 1)) - 0.5 if count > 1 else 0.0
            x = bunch_x + fraction * row_width
            z = row_z - 0.03 * abs(fraction)
            y = bunch_y - 0.10 * (1.0 - 2.0 * abs(fraction)) + 0.04 * row
            length = 0.39 + 0.04 * (1.0 - abs(fraction))
            bend = (-1.0 if index % 2 else 1.0) * (0.07 + 0.035 * abs(fraction))
            fruit_material = banana_mat if (index + row) % 3 else banana_shadow
            make_banana(
                f"BANANA_TREE_V2_Fruit_{row + 1}_{index + 1:02d}",
                (x, y, z),
                length,
                bend,
                (fraction * 0.65),
                fruit,
                fruit_material,
                banana_tip,
            )

    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=1.0, location=(bunch_x, bunch_y + 0.02, 0.94))
    blossom = bpy.context.object
    blossom.name = "BANANA_TREE_V2_Blossom_Heart"
    blossom.scale = (0.16, 0.14, 0.25)
    blossom.rotation_euler[1] = -0.12
    blossom.data.materials.append(blossom_mat)
    move_to_collection(blossom, fruit)
    blossom["part"] = "banana blossom / heart"
    for bract_index in range(3):
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=10,
            ring_count=6,
            radius=1.0,
            location=(bunch_x + (bract_index - 1) * 0.09, bunch_y - 0.02, 1.08 - bract_index * 0.06),
        )
        bract = bpy.context.object
        bract.name = f"BANANA_TREE_V2_Blossom_Bract_{bract_index + 1}"
        bract.scale = (0.08, 0.055, 0.12)
        bract.data.materials.append(blossom_bract)
        move_to_collection(bract, fruit)

    for collection in (stems, leaves, fruit):
        for obj in list(collection.objects):
            obj.parent = root
            obj["assetId"] = "PSL02-BANANA-01"
    root["sourceSHA256"] = source_hash
    root["sourceCanvas"] = [source_width, source_height]
    root["worldHeight"] = height
    root["worldWidth"] = width
    root["partGroups"] = ["Pseudostem", "Petioles", "Leaves", "Fruit", "Blossom"]
    root["cpuOnly"] = True

    # Separate render rig from the exported asset collection.
    scene_collection = bpy.context.scene.collection
    camera_data = bpy.data.cameras.new("BananaTree_Orthographic_25deg")
    camera = bpy.data.objects.new("BananaTree_Orthographic_25deg", camera_data)
    scene_collection.objects.link(camera)
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = height * 1.28
    camera_data.lens = 50
    camera.data.dof.use_dof = False
    scene.camera = camera

    def point_camera(azimuth_deg: float, distance: float = 9.0):
        azimuth = math.radians(azimuth_deg)
        elevation = math.radians(CAMERA_ELEVATION_DEG)
        target = Vector((0.0, 0.0, height * 0.49))
        camera.location = (
            target.x + math.sin(azimuth) * distance,
            target.y - math.cos(azimuth) * distance,
            target.z + math.tan(elevation) * distance,
        )
        direction = target - camera.location
        camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    point_camera(0)
    camera["projection"] = "orthographic"
    camera["cameraElevationDeg"] = CAMERA_ELEVATION_DEG

    def area_light(name, location, energy, size, color):
        light_data = bpy.data.lights.new(name, "AREA")
        light_data.energy = energy
        light_data.shape = "DISK"
        light_data.size = size
        light_data.color = color
        light = bpy.data.objects.new(name, light_data)
        scene_collection.objects.link(light)
        light.location = location
        direction = Vector((0.0, 0.0, 1.45)) - light.location
        light.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return light

    area_light("Warm_Key_Upper_Left", (-4.0, -5.0, 7.0), 430.0, 4.0, (1.0, 0.88, 0.68))
    area_light("Soft_Fill_Right", (4.0, -3.0, 4.8), 220.0, 3.6, (0.73, 0.86, 1.0))
    area_light("Rim_Back", (0.5, 3.0, 5.5), 300.0, 3.0, (1.0, 0.78, 0.45))

    world = bpy.data.worlds.new("BananaTree_Soft_World")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.42, 0.47, 0.34, 1.0)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.22
    scene.world = world

    # Keep the asset itself in its own collection, with the render rig outside it.
    scene.render.filepath = str(out_dir / "preview.png")
    bpy.context.view_layer.objects.active = root
    for obj in bpy.context.selected_objects:
        obj.select_set(False)
    root.select_set(True)

    blend_path = out_dir / "banana-tree-v2-master.blend"
    glb_path = out_dir / "banana-tree-v2-master.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    export_objects = []
    for collection in (source_detail, stems, leaves, fruit):
        export_objects.extend(list(collection.objects))
    export_objects.append(root)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in export_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_materials="EXPORT",
        export_texcoords=True,
        export_normals=True,
        export_animations=False,
        export_image_format="AUTO",
    )

    manifest = {
        "schemaVersion": 1,
        "assetId": "PSL02-BANANA-01",
        "status": "TESTER_CANDIDATE_NOT_PRODUCTION_APPROVED",
        "sourceFile": "game-assets/masters/psl02/candidates/banana-01.png",
        "sourceSHA256": source_hash,
        "sourceCanvas": [source_width, source_height],
        "sourceAlphaBBox": [37, 12, 1275, 1183],
        "masterBlend": blend_path.name,
        "masterGlb": glb_path.name,
        "heightWorldUnits": height,
        "widthWorldUnits": round(width, 4),
        "camera": {
            "projection": "ORTHO",
            "elevationDeg": CAMERA_ELEVATION_DEG,
            "azimuthsDeg": [0, 45, 90, 135, 180, 225, 270, 315],
        },
        "geometryGroups": {
            "pseudostem": 1,
            "petioles": len(leaf_specs),
            "leaves": len(leaf_specs),
            "bananaFruits": 13,
            "blossom": 1,
            "sourceTextureRelief": 1,
        },
        "processing": {
            "renderer": "Blender Cycles",
            "device": "CPU",
            "externalAI": False,
            "cuda": False,
            "sourceModified": False,
        },
    }
    (out_dir / "model-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"blend": str(blend_path), "glb": str(glb_path), "sourceSHA256": source_hash}, indent=2))


def main():
    args = cli_args()
    source = args.source.resolve()
    out_dir = args.output_dir.resolve()
    create_model(source, out_dir, args.height, args.grid_x, args.grid_y)


if __name__ == "__main__":
    main()
