#!/usr/bin/env python3
"""Build isolated YZ Asset Worker V3.1 banana-tree refinement candidates."""
from __future__ import annotations
import argparse
import bmesh
import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

SCREEN_HEIGHT = 2.72
BASE_PIXEL_Y = 1186.0
CAMERA_ELEVATION = math.radians(25.0)
PIXEL_SCALE = SCREEN_HEIGHT / BASE_PIXEL_Y
BASE_OFFSET_Z = -0.25 * math.tan(CAMERA_ELEVATION)
CENTER_X = 640.0
CAMERA_TARGET_Z = 1.48

LEAVES = {
    "leaf_left_upper":       {"anchor": (620, 420), "tip": (28, 356), "base": -0.22, "radial": 0.36, "camber": 0.21, "twist": 0.22, "halfWidth": 170},
    "leaf_upper_center":     {"anchor": (612, 405), "tip": (410, 6),  "base": -0.05, "radial": 0.42, "camber": 0.23, "twist": 0.12, "halfWidth": 125},
    "leaf_upper_right":      {"anchor": (646, 420), "tip": (1262, 160), "base": 0.06, "radial": -0.78, "camber": 0.20, "twist": -0.20, "halfWidth": 145},
    "leaf_right_middle":     {"anchor": (651, 470), "tip": (1300, 620), "base": -0.10, "radial": 0.78, "camber": 0.21, "twist": 0.23, "halfWidth": 150},
    "leaf_low_left":         {"anchor": (600, 565), "tip": (70, 782), "base": 0.10, "radial": -0.65, "camber": 0.19, "twist": -0.20, "halfWidth": 150},
    "leaf_small_low_left":   {"anchor": (585, 750), "tip": (376, 805), "base": -0.14, "radial": 0.50, "camber": 0.12, "twist": 0.16, "halfWidth": 55},
}

FRONT_DEPTH = {
    "trunk_core": -0.18,
    "sheath_left": -0.26,
    "sheath_center": -0.29,
    "sheath_right": -0.24,
    "fruit_cluster_details": -0.38,
    "fruit_crown": -0.08,
    "fruit_calyx": 0.02,
    "blossom": 0.08,
}

COLLECTIONS = [
    "00_ROOT_PIVOT",
    "01_TRUNK_VOLUME",
    "02_TEXTURED_SHEATHS",
    "03_PETIOLES_AND_STEMS",
    "04_INDIVIDUAL_LEAF_BLADE_SURFACES",
    "05_SEPARATE_LEAF_VEINS",
    "06_INDIVIDUAL_BANANA_FRUIT",
    "07_BLOSSOM",
    "90_RENDER_CAMERA_AND_LIGHTS",
]

def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", type=Path, required=True)
    ap.add_argument("--asset-dir", type=Path, required=True)
    ap.add_argument("--height", type=float, default=3.0)
    ap.add_argument("--leaf-profile", type=Path, required=True)
    return ap.parse_args(argv)

def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        if col.name != "Collection":
            bpy.data.collections.remove(col)
    root = bpy.context.scene.collection
    for col in list(root.children):
        root.children.unlink(col)

def collection(name):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c

def move_obj(obj, col):
    for prior in list(obj.users_collection):
        prior.objects.unlink(obj)
    col.objects.link(obj)
    return obj

def link_to_root(obj, root):
    obj.parent = root
    obj.matrix_parent_inverse = root.matrix_world.inverted()

def material_color(name, rgb, roughness=0.78, bump_strength=0.08):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1.0)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 62.0
    noise.inputs["Detail"].default_value = 2.0
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.008
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

def material_texture(name, image_path: Path, one_sided=False):
    img = bpy.data.images.load(str(image_path), check_existing=True)
    img.name = f"V3_SourceIsland_{name}"
    img.alpha_mode = "STRAIGHT"
    img.pack()
    mat = bpy.data.materials.new(f"V3_PreservedHD_{name}")
    mat.use_nodes = True
    mat.diffuse_color = (0.42, 0.56, 0.13, 1.0)
    nodes = mat.node_tree.nodes
    nodes.clear()
    links = mat.node_tree.links
    output = nodes.new("ShaderNodeOutputMaterial")
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Linear"
    tex.extension = "CLIP"
    tex.name = f"ExactSourcePixels_{name}"
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Strength"].default_value = 1.0
    links.new(tex.outputs["Color"], emission.inputs["Color"])
    transparent = nodes.new("ShaderNodeBsdfTransparent")
    mix = nodes.new("ShaderNodeMixShader")
    alpha_socket = tex.outputs["Alpha"]
    if one_sided:
        geometry = nodes.new("ShaderNodeNewGeometry")
        front_only = nodes.new("ShaderNodeMath")
        front_only.operation = "SUBTRACT"
        front_only.inputs[0].default_value = 1.0
        links.new(geometry.outputs["Backfacing"], front_only.inputs[1])
        alpha_gate = nodes.new("ShaderNodeMath")
        alpha_gate.operation = "MULTIPLY"
        links.new(alpha_socket, alpha_gate.inputs[0])
        links.new(front_only.outputs[0], alpha_gate.inputs[1])
        alpha_socket = alpha_gate.outputs[0]
        mat.use_backface_culling = True
    links.new(alpha_socket, mix.inputs["Fac"])
    links.new(transparent.outputs["BSDF"], mix.inputs[1])
    links.new(emission.outputs["Emission"], mix.inputs[2])
    links.new(mix.outputs["Shader"], output.inputs["Surface"])
    try:
        mat.surface_render_method = "DITHERED"
    except Exception:
        pass
    mat["sourceTexture"] = str(image_path.name)
    mat["colorPolicy"] = "unmodified source pixels, explicit transparent shader mix prevents opaque crop rectangles"
    return mat

def material_texture_opaque(name, image_path: Path):
    img=bpy.data.images.load(str(image_path),check_existing=True)
    img.name=f"V3_SourceIsland_{name}_OpaqueSurface"
    img.alpha_mode="STRAIGHT"
    img.pack()
    mat=bpy.data.materials.new(f"V3_PreservedPixels_{name}")
    mat.use_nodes=True
    mat.node_tree.nodes.clear()
    tex=mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image=img
    tex.interpolation="Linear"
    tex.extension="CLIP"
    emission=mat.node_tree.nodes.new("ShaderNodeEmission")
    emission.inputs["Strength"].default_value=1.0
    output=mat.node_tree.nodes.new("ShaderNodeOutputMaterial")
    mat.node_tree.links.new(tex.outputs["Color"],emission.inputs["Color"])
    mat.node_tree.links.new(emission.outputs["Emission"],output.inputs["Surface"])
    mat["sourceTexture"]=image_path.name
    mat["colorPolicy"]="source RGB retained on silhouette-matched front geometry; alpha defines mesh, not a floating cutout"
    return mat

def map_source(px, py, depth):
    x = (float(px) - CENTER_X) * PIXEL_SCALE
    screen_z = (BASE_PIXEL_Y - float(py)) * PIXEL_SCALE
    z = (screen_z - float(depth) * math.sin(CAMERA_ELEVATION)) / math.cos(CAMERA_ELEVATION)
    return (x, float(depth), z + BASE_OFFSET_Z)

def leaf_depth(name, px, py):
    cfg = LEAVES[name]
    ax, ay = cfg["anchor"]
    tx, ty = cfg["tip"]
    dx, dy = tx - ax, ty - ay
    length2 = max(1.0, float(dx*dx + dy*dy))
    rx, ry = px - ax, py - ay
    u = max(-0.18, min(1.18, (rx*dx + ry*dy) / length2))
    perp = (dx * ry - dy * rx) / math.sqrt(length2)
    v = max(-1.25, min(1.25, perp / cfg["halfWidth"]))
    fold = max(0.0, math.sin(math.pi * max(0.0, min(1.0, u))))
    center = cfg["base"] + cfg["radial"] * (u - 0.4) + cfg["twist"] * v
    return center + cfg["camber"] * fold * (1.0 - 0.78 * v*v) + 0.075 * v*v * fold

def source_mesh_depth(name, px, py, info=None):
    if name in LEAVES:
        return leaf_depth(name, px, py)
    if name.startswith("fruit_") and name not in {"fruit_crown", "fruit_calyx", "fruit_cluster_details"} and info:
        left, top, right, bottom = info["bbox"]
        cx=(left+right)*0.5
        row=0 if name in {f"fruit_{i:02d}" for i in range(1,8)} else 1
        cy=0.04 - 0.18*math.cos((cx-810.0)/122.0*math.pi/2.0) + row*0.055
        radius=max(0.028,(right-left)*PIXEL_SCALE*0.43)
        dx=(px-cx)*PIXEL_SCALE
        return cy-math.sqrt(max(0.0005,radius*radius-min(radius*radius,dx*dx)))
    if name == "trunk_core":
        x = (px - CENTER_X) * PIXEL_SCALE
        radius = 0.29
        return -math.sqrt(max(0.001, radius*radius - min(radius*radius, x*x)))
    if name.startswith("sheath_"):
        center_x = {"sheath_left": 558.0, "sheath_center": 650.0, "sheath_right": 705.0}[name]
        x = (px - center_x) * PIXEL_SCALE
        return FRONT_DEPTH[name] + 0.07 * (x/0.22)**2 + 0.025 * math.sin((py/90.0) + x*4.0)
    if name in {"fruit_cluster_details","fruit_crown","fruit_calyx"}:
        x = (px - 810.0) * PIXEL_SCALE
        return FRONT_DEPTH[name] + 0.07 * (x/0.34)**2 + 0.025 * math.sin(py/34.0)
    if name == "blossom":
        x = (px - 817.0) * PIXEL_SCALE
        return FRONT_DEPTH[name] + 0.05 * (x/0.11)**2
    return -0.2

def create_textured_component(name, info, texture_dir, root, object_collection):
    left, top, right, bottom = info["bbox"]
    path = texture_dir / f"{name}.png"
    mat = material_texture(name, path, one_sided=name not in LEAVES)
    w, h = right-left, bottom-top
    nx = max(16, min(112, int(w/9)))
    ny = max(12, min(96, int(h/9)))
    verts = []
    uv_by_vertex = []
    for j in range(ny+1):
        py = top + h * j / ny
        v = 1.0 - j/ny
        for i in range(nx+1):
            px = left + w * i / nx
            depth = source_mesh_depth(name, px, py, info)
            verts.append(map_source(px, py, depth))
            uv_by_vertex.append((i/nx, v))
    faces = []
    for j in range(ny):
        row = j*(nx+1)
        nextrow = (j+1)*(nx+1)
        for i in range(nx):
            # Winding points the nominal front face toward the 0-degree camera.
            faces.append((row+i, nextrow+i, nextrow+i+1, row+i+1))
    mesh = bpy.data.meshes.new(f"V3_Surface_{name}")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new(name="SourceIsland_UV")
    for poly in mesh.polygons:
        for loop_index in poly.loop_indices:
            vertex_index = mesh.loops[loop_index].vertex_index
            uv.data[loop_index].uv = uv_by_vertex[vertex_index]
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(f"V3_Textured_{name}", mesh)
    object_collection.objects.link(obj)
    obj.data.materials.append(mat)
    link_to_root(obj, root)
    obj["component"] = name
    obj["independentCurvedSurface"] = True
    obj["sourceUV"] = "per component crop, unchanged RGB/alpha from master PNG"
    solid = obj.modifiers.new("LeafSurface_ThinOrganicThickness", "SOLIDIFY")
    solid.thickness = 0.005 if name in LEAVES else 0.008
    solid.offset = 0.0
    solid.use_rim = True
    return obj

def make_curve_object(name, points, radius, mat, root, col, resolution=3):
    curve = bpy.data.curves.new(name + "_CurveData", "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 16
    curve.bevel_resolution = resolution
    curve.bevel_depth = radius
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points)-1)
    for bp, p in zip(spline.bezier_points, points):
        bp.co = Vector(p)
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    col.objects.link(obj)
    obj.data.materials.append(mat)
    link_to_root(obj, root)
    obj["component"] = "stem_or_vein"
    return obj

def enforce_ground_contact(root, target_height):
    """Bake closed volume geometry, correct its normals and trim ground crossings."""
    clipped = []
    clipped_vertices = 0
    normal_corrected = []
    raw_min_z = 0.0
    for obj in list(bpy.context.scene.objects):
        if obj.type not in {"MESH", "CURVE"} or obj.parent != root:
            continue
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = bpy.data.meshes.new_from_object(
            evaluated,
            preserve_all_data_layers=True,
            depsgraph=bpy.context.evaluated_depsgraph_get(),
        )
        if not mesh or not mesh.vertices:
            if mesh:
                bpy.data.meshes.remove(mesh)
            continue
        world = evaluated.matrix_world.copy()
        inverse = world.inverted_safe()
        world_z = [(world @ vertex.co).z for vertex in mesh.vertices]
        object_min = min(world_z)
        raw_min_z = min(raw_min_z, object_min)
        below = [index for index, value in enumerate(world_z) if value < -1e-6]
        volume = bool(obj.get("volumetric") or obj.get("curvedVolumetric"))
        if not below and not volume:
            bpy.data.meshes.remove(mesh)
            continue
        if volume:
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
            remaining=set(bm.faces)
            while remaining:
                seed=remaining.pop()
                shell=[seed]
                stack=[seed]
                while stack:
                    face=stack.pop()
                    for edge in face.edges:
                        for neighbor in edge.link_faces:
                            if neighbor in remaining:
                                remaining.remove(neighbor)
                                shell.append(neighbor)
                                stack.append(neighbor)
                signed_volume=0.0
                for face in shell:
                    coords=[vertex.co for vertex in face.verts]
                    for index in range(1,len(coords)-1):
                        signed_volume+=coords[0].dot(coords[index].cross(coords[index+1]))/6.0
                if signed_volume<0.0:
                    bmesh.ops.reverse_faces(bm,faces=shell)
            bm.to_mesh(mesh)
            bm.free()
            normal_corrected.append(obj.name)
        for index in below:
            point = world @ mesh.vertices[index].co
            point.z = 0.0
            mesh.vertices[index].co = inverse @ point
        mesh.update()
        mesh.validate(verbose=False)
        old_data = obj.data
        collections = list(obj.users_collection)
        properties = {key: obj[key] for key in obj.keys() if key != "_RNA_UI"}
        name = obj.name
        replacement = bpy.data.objects.new(name, mesh)
        for collection_ref in collections:
            collection_ref.objects.link(replacement)
        replacement.parent = root
        replacement.matrix_parent_inverse = root.matrix_world.inverted_safe()
        replacement.matrix_world = world
        for key, value in properties.items():
            replacement[key] = value
        bpy.data.objects.remove(obj, do_unlink=True)
        if old_data.users == 0:
            if old_data.__class__.__name__ == "Curve":
                bpy.data.curves.remove(old_data)
            elif old_data.__class__.__name__ == "Mesh":
                bpy.data.meshes.remove(old_data)
        clipped.append(name)
        clipped_vertices += len(below)

    # Measure the evaluated asset after clipping; keep the root at the ground.
    depsgraph = bpy.context.evaluated_depsgraph_get()
    maximum_z = 0.0
    minimum_z = float("inf")
    for obj in bpy.context.scene.objects:
        if obj.type not in {"MESH", "CURVE"} or obj.parent != root:
            continue
        evaluated = obj.evaluated_get(depsgraph)
        mesh = bpy.data.meshes.new_from_object(
            evaluated,
            preserve_all_data_layers=False,
            depsgraph=depsgraph,
        )
        if not mesh:
            continue
        for vertex in mesh.vertices:
            z = float((evaluated.matrix_world @ vertex.co).z)
            minimum_z = min(minimum_z, z)
            maximum_z = max(maximum_z, z)
        bpy.data.meshes.remove(mesh)
    if maximum_z <= 0.0 or not math.isfinite(maximum_z):
        raise RuntimeError(f"Cannot derive positive asset height from evaluated geometry: {maximum_z}")
    scale_z = float(target_height) / maximum_z
    root.scale.z = scale_z
    root["groundContactCorrection"] = "Evaluated geometry below z=0 clamped to the ground plane"
    root["groundClippedObjects"] = ",".join(clipped)
    root["groundClippedVertexCount"] = clipped_vertices
    root["normalCorrectedObjects"] = ",".join(normal_corrected)
    root["rawMinimumGeometryZ"] = round(raw_min_z, 6)
    root["correctedMinimumGeometryZ"] = round(minimum_z, 6)
    root["preScaleMaximumGeometryZ"] = round(maximum_z, 6)
    root["verticalScaleToTargetHeight"] = round(scale_z, 6)
    return {
        "clippedObjects": clipped,
        "clippedVertexCount": clipped_vertices,
        "normalCorrectedObjects": normal_corrected,
        "rawMinimumZ": round(raw_min_z, 6),
        "correctedMinimumZ": round(minimum_z, 6),
        "preScaleMaximumZ": round(maximum_z, 6),
        "verticalScale": round(scale_z, 6),
        "targetHeight": float(target_height),
    }

def make_tapered_trunk(root, col, mats, texture_dir, trunk_info):
    levels = [
        (1187, 0.27, 0.23, 0.00),
        (1110, 0.25, 0.21, -0.01),
        (1020, 0.22, 0.18, -0.02),
        (900, 0.19, 0.16, -0.02),
        (760, 0.17, 0.14, -0.01),
        (620, 0.15, 0.13, 0.00),
        (510, 0.13, 0.12, 0.00),
        (430, 0.11, 0.105, 0.02),
    ]
    segments = 64
    verts = []
    faces = []
    uv_by_vertex = []
    front_span = math.radians(76.0)
    source_left, source_top, source_right, source_bottom = trunk_info["bbox"]
    for py, rx, ry, cx in levels:
        for k in range(segments):
            a = 2*math.pi*k/segments
            # Slight unevenness keeps the pseudostem hand-shaped.
            wobble = 1.0 + 0.025*math.sin(a*3 + py/110.0)
            x = cx + rx*wobble*math.sin(a)
            y = -ry*wobble*math.cos(a)
            verts.append((x, y, map_source(CENTER_X, py, y)[2]))
            angle_from_front = (a + math.pi) % (2*math.pi) - math.pi
            u=max(0.0,min(1.0,0.5 + angle_from_front/(2*front_span)))
            uv_by_vertex.append((u, 1.0 - (py-source_top)/max(1.0, source_bottom-source_top)))
    for r in range(len(levels)-1):
        for k in range(segments):
            a = r*segments+k
            b = r*segments+(k+1)%segments
            c = (r+1)*segments+(k+1)%segments
            d = (r+1)*segments+k
            faces.append((a,b,c,d))
    faces.append(tuple(reversed(tuple(range(segments)))))
    faces.append(tuple((len(levels)-1)*segments+k for k in range(segments)))
    mesh = bpy.data.meshes.new("V3_Tapered_Pseudostem_Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    texture_mat = material_texture("trunk_core", texture_dir / "trunk_core.png")
    mesh.materials.append(mats["stem"])
    mesh.materials.append(texture_mat)
    uv_layer = mesh.uv_layers.new(name="TrunkSourceArc_UV")
    for poly in mesh.polygons:
        poly.use_smooth = poly.index < (len(levels)-1)*segments
        if poly.index < (len(levels)-1)*segments:
            segment = poly.index % segments
            a0 = 2*math.pi*segment/segments
            a1 = 2*math.pi*(segment+1)/segments
            mid = a0 + (((a1-a0+math.pi)%(2*math.pi))-math.pi)*0.5
            dist = (mid + math.pi) % (2*math.pi) - math.pi
            if abs(dist) <= front_span:
                poly.material_index = 1
                for loop_index in poly.loop_indices:
                    uv_layer.data[loop_index].uv = uv_by_vertex[mesh.loops[loop_index].vertex_index]
    obj = bpy.data.objects.new("V3_Volumetric_Tapered_Pseudostem", mesh)
    col.objects.link(obj)
    link_to_root(obj, root)
    obj["component"] = "trunk"
    obj["volumetric"] = True
    obj["frontTextureArcDegrees"] = round(math.degrees(2*front_span), 2)
    obj["textureMappedOnVolume"] = True
    # Subtle, inferred vertical fibers make the unshown rear read as a plant stem.
    ridge_levels=[(1187,0.27,0.23,0.00),(1110,0.25,0.21,-0.01),(1020,0.22,0.18,-0.02),(900,0.19,0.16,-0.02),(760,0.17,0.14,-0.01),(620,0.15,0.13,0.00),(510,0.13,0.12,0.00),(430,0.11,0.105,0.02)]
    for ridge_index,angle_deg in enumerate((108,144,180,216,252),start=1):
        angle=math.radians(angle_deg);points=[]
        for py in range(1180,435,-52):
            for lower,upper in zip(ridge_levels,ridge_levels[1:]):
                if lower[0]>=py>=upper[0]:
                    t=(py-lower[0])/(upper[0]-lower[0])
                    rx=lower[1]+(upper[1]-lower[1])*t
                    ry=lower[2]+(upper[2]-lower[2])*t
                    cx=lower[3]+(upper[3]-lower[3])*t
                    wobble=1.0+0.025*math.sin(angle*3+py/110.0)
                    x=cx+(rx*wobble+0.003)*math.sin(angle)
                    y=-(ry*wobble+0.003)*math.cos(angle)
                    points.append((x,y,map_source(CENTER_X,py,y)[2]))
                    break
        make_curve_object(f"V3_Inferred_TrunkFiber_{ridge_index:02d}",points,0.0045,mats["stem_ridge"],root,col,2)
    return obj

def create_sheath_fold(name, center_px, center_py, width, height, root, col, mat, seed):
    # Tapered curved folded lobe behind the exact textured sheath island.
    rings, sides = 14, 10
    verts, faces = [], []
    for j in range(rings+1):
        t = j/rings
        py = center_py - height/2 + height*t
        taper = max(0.05, math.sin(math.pi*t)**0.72)
        cx = center_px + 9.0*math.sin(t*math.pi + seed)
        for i in range(sides+1):
            u = i/sides*2.0 - 1.0
            px = cx + u*width*0.5*taper
            fold = 0.045*(1.0-u*u) + 0.018*math.sin(t*math.pi*2 + seed)
            depth = -0.11 - fold + 0.035*u
            verts.append(map_source(px, py, depth))
    for j in range(rings):
        for i in range(sides):
            a=j*(sides+1)+i; b=a+1; d=(j+1)*(sides+1)+i; c=d+1
            faces.append((a,d,c,b))
    mesh=bpy.data.meshes.new(name+"_Mesh")
    mesh.from_pydata(verts,[],faces); mesh.update()
    for poly in mesh.polygons: poly.use_smooth=True
    obj=bpy.data.objects.new(name,mesh); col.objects.link(obj)
    obj.data.materials.append(mat); link_to_root(obj,root)
    solid=obj.modifiers.new("Sheath_Thickness","SOLIDIFY"); solid.thickness=0.025
    obj["component"]="leaf_sheath"; obj["volumetricFoldSurface"]=True
    return obj

def make_banana(name, center, angle, length, radius, curve_amount, mat, root, col, texture_mat=None):
    segments=28; sides=24
    front_span=math.radians(84.0)
    dx,dy=math.cos(angle), math.sin(angle)
    verts=[]; faces=[]; uv_by_vertex=[]
    for j in range(segments+1):
        t=j/segments
        z=center[2] + (t-0.5)*length
        envelope=max(0.035, math.sin(math.pi*t)**0.58)
        bend=curve_amount*(t-0.5)*(t-0.5)*4.0
        cx=center[0]+dx*bend
        cy=center[1]+dy*bend
        r=radius*envelope*(0.94+0.06*math.cos(t*math.pi*2))
        for k in range(sides):
            a=2*math.pi*k/sides
            x = cx + r*math.cos(a)
            y = cy + r*math.sin(a)
            verts.append((x,y,z))
            angle_from_front=(a+math.pi/2+math.pi)%(2*math.pi)-math.pi
            uv_by_vertex.append((max(0.0,min(1.0,0.5+angle_from_front/(2*front_span))),t))
    for j in range(segments):
        for k in range(sides):
            a=j*sides+k; b=j*sides+(k+1)%sides; c=(j+1)*sides+(k+1)%sides; d=(j+1)*sides+k
            faces.append((a,b,c,d))
    faces.append(tuple(reversed(tuple(range(sides)))))
    faces.append(tuple(segments*sides+k for k in range(sides)))
    mesh=bpy.data.meshes.new(name+"_CurvedVolume")
    mesh.from_pydata(verts,[],faces); mesh.update()
    mesh.materials.append(mat)
    if texture_mat:
        mesh.materials.append(texture_mat)
        uv_layer=mesh.uv_layers.new(name="BananaSourceArc_UV")
        for poly in mesh.polygons:
            poly.use_smooth=poly.index<segments*sides
            if poly.index>=segments*sides: continue
            segment=poly.index%sides
            a0=2*math.pi*segment/sides
            a1=2*math.pi*(segment+1)/sides
            mid=a0+(((a1-a0+math.pi)%(2*math.pi))-math.pi)*0.5
            dist=(mid+math.pi/2+math.pi)%(2*math.pi)-math.pi
            if abs(dist)<=front_span:
                poly.material_index=1
                for loop_index in poly.loop_indices:
                    uv_layer.data[loop_index].uv=uv_by_vertex[mesh.loops[loop_index].vertex_index]
    else:
        for poly in mesh.polygons: poly.use_smooth=poly.index<segments*sides
    obj=bpy.data.objects.new(name,mesh); col.objects.link(obj)
    link_to_root(obj,root)
    obj["component"]="individual_banana_fruit"; obj["curvedVolumetric"]=True
    return obj

def make_masked_fruit_volume(name, info, texture_path, base_mat, root, col, depth_center):
    """Build a curved, thick fruit volume from the source island's opaque silhouette."""
    image=bpy.data.images.load(str(texture_path),check_existing=True)
    width,height=image.size
    alpha=np.asarray(image.pixels[:],dtype=np.float32).reshape((height,width,4))[::-1,:,3]
    left,top,right,bottom=info["bbox"]
    alpha_threshold=0.45
    opaque=alpha>=alpha_threshold
    # Diagonally touching alpha pixels must not share a vertex: Solidify would
    # otherwise pinch four surface sheets onto the same edge at that contact.
    region_labels=np.full((height,width),-1,dtype=np.int32)
    region_count=0
    for seed_y in range(height):
        for seed_x in range(width):
            if not opaque[seed_y,seed_x] or region_labels[seed_y,seed_x]>=0:
                continue
            stack=[(seed_y,seed_x)]
            region_labels[seed_y,seed_x]=region_count
            while stack:
                y,x=stack.pop()
                for ny,nx in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
                    if 0<=ny<height and 0<=nx<width and opaque[ny,nx] and region_labels[ny,nx]<0:
                        region_labels[ny,nx]=region_count
                        stack.append((ny,nx))
            region_count+=1
    vertices=[]; faces=[]; uv_by_vertex=[]; vertex_ids={}
    cx=(left+right)*0.5
    half_width=max(1.0,(right-left)*0.5)
    def vertex(i,j,region,cell_x,cell_y):
        surrounding=((i-1,j-1),(i,j-1),(i-1,j),(i,j))
        quadrant_neighbors=((1,2),(0,3),(0,3),(1,2))
        active=[
            0<=x<width and 0<=y<height and int(region_labels[y,x])==region
            for x,y in surrounding
        ]
        groups=[-1]*4
        for start in range(4):
            if not active[start] or groups[start]>=0:
                continue
            stack=[start]
            groups[start]=start
            while stack:
                current=stack.pop()
                for neighbor in quadrant_neighbors[current]:
                    if active[neighbor] and groups[neighbor]<0:
                        groups[neighbor]=min(start,groups[current])
                        stack.append(neighbor)
        face_quadrant=surrounding.index((cell_x,cell_y))
        local_sector=groups[face_quadrant]
        key=(region,i,j,local_sector)
        if key in vertex_ids: return vertex_ids[key]
        px=left+i
        py=top+j
        lateral=max(-1.0,min(1.0,(px-cx)/half_width))
        depth=depth_center-0.055*math.sqrt(max(0.0,1.0-lateral*lateral))+0.010*math.sin(math.pi*j/max(1,height))
        vertices.append(map_source(px,py,depth))
        uv_by_vertex.append((i/max(1,width),1.0-j/max(1,height)))
        vertex_ids[key]=len(vertices)-1
        return vertex_ids[key]
    for j in range(height):
        for i in range(width):
            if not opaque[j,i]: continue
            region=int(region_labels[j,i])
            # Source image coordinates increase downwards. This winding keeps
            # the reconstructed front surface facing the 0-degree camera.
            faces.append((
                vertex(i,j,region,i,j),
                vertex(i,j+1,region,i,j),
                vertex(i+1,j+1,region,i,j),
                vertex(i+1,j,region,i,j),
            ))
    if not faces:
        raise RuntimeError(f"No opaque source cells found for {name}: {texture_path}")
    mesh=bpy.data.meshes.new(f"V3_{name}_SilhouetteVolume_Mesh")
    mesh.from_pydata(vertices,[],faces);mesh.update()
    texture_mat=material_texture_opaque(name,texture_path)
    mesh.materials.append(texture_mat)
    mesh.materials.append(base_mat)
    uv=mesh.uv_layers.new(name="SourcePixel_UV")
    for poly in mesh.polygons:
        poly.use_smooth=True
        for loop_index in poly.loop_indices:
            uv.data[loop_index].uv=uv_by_vertex[mesh.loops[loop_index].vertex_index]
    obj=bpy.data.objects.new(f"V3_Volumetric_{name}",mesh);col.objects.link(obj)
    link_to_root(obj,root)
    solid=obj.modifiers.new("Banana_Closed_Organic_Thickness","SOLIDIFY")
    solid.thickness=0.12
    solid.offset=-1.0
    solid.use_rim=True
    solid.material_offset=1
    solid.material_offset_rim=1
    obj["component"]="individual_banana_fruit"
    obj["sourceAlphaMesh"]="source island alpha threshold 0.45; front RGB samples remain unmodified"
    obj["curvedVolumetric"]=True
    obj["alphaConnectedComponents4"] = region_count
    obj["thicknessWorldUnits"]=solid.thickness
    return obj

def make_fruit_volumes(manifest, root, col, mat, texture_dir):
    # Each fruit is a curved, closed volume whose front follows its own source mask.
    for info in manifest["components"]:
        name=info["name"]
        if not (name.startswith("fruit_") and name not in {"fruit_crown","fruit_calyx","fruit_cluster_details"}):
            continue
        left,top,right,bottom=info["bbox"]
        cx=(left+right)*0.5
        cy=(top+bottom)*0.5
        row=0 if int(name.split("_")[1])<=7 else 1
        lateral=math.sin((cx-810.0)/122.0*math.pi/2.0)
        depth=-0.12+row*0.14+0.025*lateral
        make_masked_fruit_volume(name,info,texture_dir/f"{name}.png",mat,root,col,depth)

def make_blossom(root,col,mat,texture_mat):
    # Keep the blossom on the same source-facing side as the bunch calyx.
    # Placing it behind the trunk made the flower peek out alone at rear views.
    blossom_depth=-0.08
    center=((817-CENTER_X)*PIXEL_SCALE,blossom_depth)
    zbottom=map_source(817,880,blossom_depth)[2]
    ztop=map_source(817,750,blossom_depth)[2]
    rings=24; sides=18
    verts=[]; faces=[]
    for j in range(rings+1):
        t=j/rings
        z=zbottom + (ztop-zbottom)*t
        envelope=0.006 + 0.095*t**0.68
        for k in range(sides):
            a=2*math.pi*k/sides
            rib=1.0+0.07*math.cos(5*a+0.35)
            x=center[0]+envelope*rib*math.cos(a)
            y=center[1]+envelope*0.8*rib*math.sin(a)
            verts.append((x,y,z+0.012*math.sin(a*5)*t))
    for j in range(rings):
        for k in range(sides):
            a=j*sides+k;b=j*sides+(k+1)%sides;c=(j+1)*sides+(k+1)%sides;d=(j+1)*sides+k
            faces.append((a,b,c,d))
    faces.append(tuple(reversed(tuple(range(sides)))))
    faces.append(tuple(rings*sides+k for k in range(sides)))
    mesh=bpy.data.meshes.new("V3_Blossom_Volume_Mesh");mesh.from_pydata(verts,[],faces);mesh.update()
    mesh.materials.append(mat)
    mesh.materials.append(texture_mat)
    uv_layer=mesh.uv_layers.new(name="BlossomSourceArc_UV")
    for p in mesh.polygons:
        is_side=p.index<rings*sides
        p.use_smooth=is_side
        if not is_side: continue
        segment=p.index%sides
        a0=2*math.pi*segment/sides
        a1=2*math.pi*(segment+1)/sides
        mid=a0+(((a1-a0+math.pi)%(2*math.pi))-math.pi)*0.5
        dist=(mid+math.pi/2+math.pi)%(2*math.pi)-math.pi
        if abs(dist)<=math.radians(82.0):
            p.material_index=1
            for loop_index in p.loop_indices:
                vertex_index=mesh.loops[loop_index].vertex_index
                j=vertex_index//sides
                k=vertex_index%sides
                theta=2*math.pi*k/sides
                relative=(theta+math.pi/2+math.pi)%(2*math.pi)-math.pi
                uv_layer.data[loop_index].uv=(max(0.0,min(1.0,0.5+relative/(2*math.radians(82.0)))),j/rings)
    obj=bpy.data.objects.new("V3_Volumetric_Banana_Blossom",mesh);col.objects.link(obj)
    link_to_root(obj,root)
    obj["component"]="blossom";obj["ribbedPetalGeometry"]=True

def camera_at(camera, angle_deg, distance=9.0):
    target=Vector((0.0,0.0,CAMERA_TARGET_Z))
    a=math.radians(angle_deg)
    elev=CAMERA_ELEVATION
    camera.location=(target.x+math.sin(a)*distance,target.y-math.cos(a)*distance,target.z+math.tan(elev)*distance)
    camera.rotation_euler=(target-camera.location).to_track_quat("-Z","Y").to_euler()

def setup_scene():
    scene=bpy.context.scene
    scene.render.engine="CYCLES"
    scene.cycles.device="CPU"
    scene.cycles.samples=64
    scene.cycles.use_denoising=True
    scene.cycles.denoiser="OPENIMAGEDENOISE"
    scene.render.threads_mode="FIXED"
    scene.render.threads=16
    scene.render.resolution_x=1024
    scene.render.resolution_y=1024
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format="PNG"
    scene.render.image_settings.color_mode="RGBA"
    scene.render.image_settings.color_depth="8"
    scene.view_settings.view_transform="Standard"
    scene.view_settings.look="None"
    scene.world.color=(0.10,0.10,0.10)
    world=scene.world
    world.use_nodes=True
    world.node_tree.nodes["Background"].inputs["Color"].default_value=(0.14,0.17,0.11,1.0)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value=0.22
    cam_data=bpy.data.cameras.new("V3_Orthographic_Camera")
    cam_data.type="ORTHO"
    cam_data.ortho_scale=3.84
    cam=bpy.data.objects.new("V3_Orthographic_Camera",cam_data)
    collection("90_RENDER_CAMERA_AND_LIGHTS").objects.link(cam)
    scene.camera=cam
    camera_at(cam,0)
    for name,loc,power,size,color in [
        ("V3_Key_Area",( -3.6,-4.5,6.5),550,4.0,(1.0,0.82,0.58)),
        ("V3_Fill_Area",(  3.8,-3.0,4.0),260,3.5,(0.78,0.92,0.58)),
        ("V3_Rim_Area",(  0.0, 3.0,5.0),380,3.0,(1.0,0.74,0.40)),
    ]:
        data=bpy.data.lights.new(name,"AREA")
        data.energy=power;data.shape="DISK";data.size=size;data.color=color
        obj=bpy.data.objects.new(name,data);collection("90_RENDER_CAMERA_AND_LIGHTS").objects.link(obj)
        obj.location=loc;obj.rotation_euler=(Vector((0,0,1.4))-obj.location).to_track_quat("-Z","Y").to_euler()
    scene.render.filepath="//"
    return scene

def main():
    args=cli_args()
    source=args.source.resolve(); asset_dir=args.asset_dir.resolve()
    leaf_profile=json.loads(args.leaf_profile.resolve().read_text(encoding="utf-8"))
    for leaf_name, overrides in leaf_profile.items():
        if leaf_name not in LEAVES:
            raise ValueError(f"Unknown leaf in refinement profile: {leaf_name}")
        for key in ("twist", "camber"):
            if key in overrides:
                value=float(overrides[key])
                if not math.isfinite(value) or abs(value)>1.0:
                    raise ValueError(f"Invalid {key} value for {leaf_name}: {value}")
                LEAVES[leaf_name][key]=value
    textures=asset_dir/"textures"
    manifest=json.loads((asset_dir/"segmentation.json").read_text(encoding="utf-8"))
    asset_dir.mkdir(parents=True,exist_ok=True)
    clear_scene()
    for name in COLLECTIONS: collection(name)
    root=bpy.data.objects.new("V3_Rotation_Pivot_Ground_Center",None)
    collection("00_ROOT_PIVOT").objects.link(root)
    root.empty_display_type="CIRCLE";root.empty_display_size=0.15
    root.location=(0,0,0)
    root["pivot"]="ground center; model spins around vertical Z"
    mats={
        "stem":material_color("V3_Pseudostem_WarmBrown",(0.30,0.15,0.035),0.86,0.06),
        "stem_ridge":material_color("V3_Pseudostem_InferredFibers",(0.12,0.045,0.009),0.84,0.03),
        "petiole":material_color("V3_Petiole_WarmGreen",(0.42,0.58,0.13),0.72,0.08),
        "sheath":material_color("V3_Sheath_Underside",(0.69,0.39,0.10),0.8,0.09),
        "vein":material_color("V3_LeafVein_GoldenGreen",(0.78,0.82,0.20),0.73,0.03),
        "fruit":material_color("V3_Banana_Fruit_GreenGold",(0.63,0.72,0.12),0.44,0.05),
        "fruit_tip":material_color("V3_Banana_Tip_Ochre",(0.31,0.19,0.06),0.66,0.03),
        "blossom":material_color("V3_Blossom_DeepMauve",(0.48,0.15,0.23),0.62,0.04),
    }
    trunk_info=next(info for info in manifest["components"] if info["name"]=="trunk_core")
    trunk=make_tapered_trunk(root,collection("01_TRUNK_VOLUME"),mats,textures,trunk_info)
    objects=[]
    for info in manifest["components"]:
        name=info["name"]
        if name == "trunk_core":
            continue
        if name in ("sheath_left","sheath_center","sheath_right"):
            obj=create_textured_component(name,info,textures,root,collection("02_TEXTURED_SHEATHS"))
            objects.append(obj)
            if name.startswith("sheath_"):
                spec={
                    "sheath_left":(552,1040,110,285,0.1),
                    "sheath_center":(653,1094,92,200,0.8),
                    "sheath_right":(702,1038,100,290,1.6),
                }[name]
                create_sheath_fold("V3_Volumetric_"+name,*spec[:4],root,collection("02_TEXTURED_SHEATHS"),mats["sheath"],spec[4])
        elif name in LEAVES:
            obj=create_textured_component(name,info,textures,root,collection("04_INDIVIDUAL_LEAF_BLADE_SURFACES"))
            objects.append(obj)
        elif name.startswith("fruit_") and name not in {"fruit_crown","fruit_calyx"}:
            continue
        elif name == "blossom":
            continue
        elif name in {"fruit_crown","fruit_calyx"}:
            col=collection("06_INDIVIDUAL_BANANA_FRUIT")
            obj=create_textured_component(name,info,textures,root,col)
            objects.append(obj)
    make_fruit_volumes(manifest,root,collection("06_INDIVIDUAL_BANANA_FRUIT"),mats["fruit"],textures)
    # The source shows a short curved peduncle joining the bunch to the upper
    # pseudostem. Keep the bunch on its source-facing side; its 180-degree
    # occlusion by the trunk is anatomically expected for this single-view asset.
    peduncle_pixels=[
        (690,604,-0.16),(696,572,-0.24),(718,546,-0.31),
        (750,535,-0.34),(780,542,-0.31),(802,562,-0.23),(811,582,-0.18)
    ]
    peduncle_points=[map_source(px,py,depth) for px,py,depth in peduncle_pixels]
    make_curve_object("V31_Banana_Peduncle_SourceAnchored",peduncle_points,0.023,mats["petiole"],root,collection("06_INDIVIDUAL_BANANA_FRUIT"),4)
    blossom_texture=material_texture("blossom",textures/"blossom.png")
    make_blossom(root,collection("07_BLOSSOM"),mats["blossom"],blossom_texture)
    # Six independent curved petioles connect the pseudostem to separate blades.
    petiole_specs=[
        ("UpperLeft",[(638,570),(616,505),(562,455),(478,426)],0.032),
        ("Upright",[(642,520),(638,468),(625,420),(609,388)],0.034),
        ("UpperRight",[(648,485),(676,448),(721,415),(778,389)],0.028),
        ("RightMiddle",[(652,540),(701,506),(758,477),(820,455)],0.038),
        ("LowLeft",[(618,685),(570,625),(511,586),(456,555)],0.040),
        ("SmallLowLeft",[(596,824),(566,785),(531,753),(491,738)],0.023),
    ]
    for nm, pts, radius in petiole_specs:
        coords=[map_source(x,y,-0.24+0.06*math.sin(i*0.8)) for i,(x,y) in enumerate(pts)]
        make_curve_object("V3_Petiole_"+nm,coords,radius,mats["petiole"],root,collection("03_PETIOLES_AND_STEMS"),4)
    # Fine independent midribs follow each image island's true source direction.
    for name,cfg in LEAVES.items():
        ax,ay=cfg["anchor"];tx,ty=cfg["tip"]
        points=[]
        for i in range(17):
            t=0.12+0.76*i/16
            px=ax+(tx-ax)*t
            py=ay+(ty-ay)*t
            depth=leaf_depth(name,px,py)+0.012
            points.append(map_source(px,py,depth))
        radius=0.0028 if name in ("leaf_left_upper","leaf_upper_center","leaf_upper_right","leaf_right_middle","leaf_low_left") else 0.002
        make_curve_object("V3_LeafMidrib_"+name,points,radius,mats["vein"],root,collection("05_SEPARATE_LEAF_VEINS"),3)
    ground_correction = enforce_ground_contact(root, args.height)
    scene=setup_scene()
    # Preserve source and reconstruction evidence inside the blend.
    scene["assetVersion"]="YZ Asset Worker V3.1"
    scene["refinementProfile"]=args.leaf_profile.name
    scene["leafRefinementParameters"]=json.dumps(leaf_profile,sort_keys=True)
    scene["renderPolicy"]="CPU Cycles only"
    scene["cameraPreset"]="Golden Visual Reference review candidate: 25 degree orthographic"
    scene["texturePolicy"]="Original PNG RGB pixels preserved in individually masked texture islands; no master modified"
    scene["rotationPivot"]="ground center (0,0,0)"
    scene["sourceSHA256"]=sha256(source)
    scene["sourceSizePx"]="1312x1199"
    scene["sourceCoveragePercent"]=manifest["opaqueCoveragePercent"]
    scene["sourceUnassignedPercent"]=manifest["unassignedPercent"]
    scene["componentCount"]=len(manifest["components"])
    scene["leafSurfaceCount"]=len(LEAVES)
    scene["fruitCount"]=13
    scene["fruitAndBlossomAreVolumetric"]=True
    scene["trunkTextureMappedToVolume"]=True
    scene["individualFruitTexturesMappedToVolumes"]=True
    scene["fruitOcclusionAssessment"]="The bunch remains on the source-facing side; trunk occlusion at 180 degrees is expected. A source-anchored peduncle connects it to the upper pseudostem."
    scene["sourceGapPolicy"]="unassigned pixels remain explicit in QA manifest; no synthetic fill"
    scene["groundContactCorrection"] = "evaluated geometry clamped at z=0; target vertical extent restored through root scale"
    scene["groundClippedObjects"] = ",".join(ground_correction["clippedObjects"])
    scene["groundClippedVertexCount"] = ground_correction["clippedVertexCount"]
    scene["normalCorrectedObjects"] = ",".join(ground_correction["normalCorrectedObjects"])
    scene["rawMinimumGeometryZ"] = ground_correction["rawMinimumZ"]
    scene["correctedMinimumGeometryZ"] = ground_correction["correctedMinimumZ"]
    scene["verticalScaleToTargetHeight"] = ground_correction["verticalScale"]
    # Set initial render and save Blender master.
    scene.render.resolution_x=1024;scene.render.resolution_y=1024;scene.render.resolution_percentage=100
    blend_path=asset_dir/"banana-tree-v3-1-master.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    # Export only model objects and pivot; camera/lights are review rig, not a game asset.
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.data.objects:
        if obj.type in {"MESH","CURVE","EMPTY"} and (obj==root or obj.parent==root):
            obj.select_set(True)
    root.select_set(True)
    bpy.context.view_layer.objects.active=root
    glb_path=asset_dir/"banana-tree-v3-1-master.glb"
    bpy.ops.export_scene.gltf(filepath=str(glb_path),export_format="GLB",use_selection=True,export_apply=True,export_texcoords=True,export_normals=True,export_materials="EXPORT",export_cameras=False,export_lights=False,export_yup=True)
    topology=[]
    verts=faces=materials=0
    for obj in bpy.data.objects:
        if obj.type=="MESH":
            verts+=len(obj.data.vertices);faces+=len(obj.data.polygons)
            topology.append({"name":obj.name,"vertices":len(obj.data.vertices),"faces":len(obj.data.polygons),"uvLayers":len(obj.data.uv_layers),"materials":[m.name for m in obj.data.materials]})
        elif obj.type=="CURVE":
            topology.append({"name":obj.name,"type":"CURVE","splines":len(obj.data.splines),"bevelDepth":obj.data.bevel_depth})
    build={
        "assetVersion":"YZ Asset Worker V3.1",
        "refinementProfile":args.leaf_profile.name,
        "leafRefinementParameters":leaf_profile,
        "status":"BUILT_LOCAL_CPU_ONLY",
        "blend":blend_path.name,"glb":glb_path.name,
        "source":{"path":str(source),"sha256":sha256(source),"sizePx":[1312,1199]},
        "model":{"heightWorldUnits":args.height,"heightPixels":BASE_PIXEL_Y,"unitsPerPixel":PIXEL_SCALE,"pivot":"ground center (0,0,0)","cameraElevationDeg":25},
        "groundCorrection":ground_correction,
        "components":{"sourceTextureIslands":len(manifest["components"]),"leafBladeMeshes":len(LEAVES),"independentCurvedFruit":13,"fruitPeduncles":1,"volumetricTrunk":True,"leafSheaths":3,"petioles":len(petiole_specs),"leafVeinObjects":len(bpy.data.collections["05_SEPARATE_LEAF_VEINS"].objects)},
        "geometry":{"meshObjects":sum(1 for o in bpy.data.objects if o.type=="MESH"),"curveObjects":sum(1 for o in bpy.data.objects if o.type=="CURVE"),"vertices":verts,"faces":faces},
        "textures":{"componentTiles":len(manifest["components"]),"sourceCoveragePercent":manifest["opaqueCoveragePercent"],"unassignedSourcePercent":manifest["unassignedPercent"],"masterPNGModified":False},
        "camera":{"type":"ORTHO","orthoScale":scene.camera.data.ortho_scale,"elevationDeg":25,"target":[0,0,CAMERA_TARGET_Z]},
        "profile":"Cycles CPU; Runtime HD 1024/64/denoise; Master 4096/128/denoise",
        "topology":topology
    }
    (asset_dir/"build-manifest.json").write_text(json.dumps(build,indent=2),encoding="utf-8")
    print(json.dumps({k:build[k] for k in ("status","components","geometry","textures","camera")},indent=2))

if __name__=="__main__":
    main()
