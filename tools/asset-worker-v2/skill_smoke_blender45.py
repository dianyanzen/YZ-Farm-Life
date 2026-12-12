#!/usr/bin/env python3
"""Headless Blender 4.5 API fixtures for the non-P0 YZ modeling skills.

This validates basic API paths and GLB transport. It is not artistic approval.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector


def cli_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", type=Path, required=True)
    return parser.parse_args(argv)


def reset_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in list(bpy.data.node_groups):
        bpy.data.node_groups.remove(block)


def fail(message):
    raise RuntimeError(message)


def make_hard_surface():
    bpy.ops.mesh.primitive_cube_add(size=2.0, location=(-2.5, 0.0, 1.0))
    obj = bpy.context.object
    obj.name = "YZ_HardSurface_BevelFixture"
    obj.scale = (0.75, 0.5, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = obj.modifiers.new("MeasuredEdgeBevel", "BEVEL")
    bevel.width = 0.05
    bevel.segments = 3
    bevel.limit_method = "ANGLE"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    if min(obj.dimensions) <= 0 or any(s < 0 for s in obj.scale):
        fail("hard-surface scale or bounds invalid")
    if len(obj.data.polygons) < 6:
        fail("bevel fixture did not add expected faces")
    if any(p.area <= 1e-8 for p in obj.data.polygons):
        fail("hard-surface fixture contains zero-area faces")
    return obj, {"faces": len(obj.data.polygons), "triangles": sum(len(p.vertices)-2 for p in obj.data.polygons), "bevelWidth": 0.05}


def make_geometry_nodes():
    bpy.ops.mesh.primitive_cube_add(size=0.1, location=(0.0, 0.0, 0.0))
    obj = bpy.context.object
    obj.name = "YZ_GeometryNodes_Fixture"
    group = bpy.data.node_groups.new("YZ_GN_DeterministicTwoInstanceFixture", "GeometryNodeTree")
    group.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    group.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    group.interface.new_socket(name="Spacing", in_out="INPUT", socket_type="NodeSocketFloat")
    spacing = group.interface.items_tree.get("Spacing")
    if spacing is not None:
        spacing.default_value = 1.0
        spacing.min_value = 0.1
        spacing.max_value = 5.0
    nodes = group.nodes
    links = group.links
    line = nodes.new("GeometryNodeMeshLine")
    line.name = "DeterministicTwoPointLayout"
    line.inputs["Count"].default_value = 2
    line.inputs["Offset"].default_value = (1.0, 0.0, 0.0)
    sphere = nodes.new("GeometryNodeMeshIcoSphere")
    sphere.inputs["Radius"].default_value = 0.25
    subdivisions = next((socket for socket in sphere.inputs if "subdiv" in socket.name.lower()), None)
    if subdivisions is not None:
        subdivisions.default_value = 2
    instance = nodes.new("GeometryNodeInstanceOnPoints")
    realize = nodes.new("GeometryNodeRealizeInstances")
    output = nodes.new("NodeGroupOutput")
    links.new(line.outputs["Mesh"], instance.inputs["Points"])
    links.new(sphere.outputs["Mesh"], instance.inputs["Instance"])
    links.new(instance.outputs["Instances"], realize.inputs["Geometry"])
    links.new(realize.outputs["Geometry"], output.inputs["Geometry"])
    modifier = obj.modifiers.new("DeterministicInstances", "NODES")
    modifier.node_group = group
    obj["seed"] = 0
    obj["fixtureNote"] = "No stochastic node; stable two-point layout"
    signatures = []
    for _ in range(2):
        bpy.context.view_layer.update()
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = evaluated.to_mesh()
        signatures.append((len(mesh.vertices), len(mesh.polygons), tuple(round(v, 6) for v in evaluated.dimensions)))
        evaluated.to_mesh_clear()
    if signatures[0] != signatures[1] or signatures[0][0] < 12 or signatures[0][1] < 16:
        fail(f"Geometry Nodes evaluation is empty or nondeterministic: {signatures}")
    return obj, {"sockets": [item.name for item in group.interface.items_tree if getattr(item, "item_type", "") == "SOCKET"], "evaluations": signatures}


def make_character_mesh():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1.0, location=(2.5, 0.0, 1.0))
    body = bpy.context.object
    body.name = "YZ_Character_TorsoProxy"
    body.scale = (0.38, 0.28, 0.62)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if not body.data.uv_layers:
        fail("character proxy has no UV layer")
    if any(not p.use_smooth for p in body.data.polygons):
        for poly in body.data.polygons:
            poly.use_smooth = True
    dims = [round(float(v), 5) for v in body.dimensions]
    if abs(dims[2] - 1.24) > 0.01 or min(dims) <= 0:
        fail(f"character proxy bounds unexpected: {dims}")
    return body, {"dimensions": dims, "uvLayers": len(body.data.uv_layers), "vertices": len(body.data.vertices)}


def make_armature(body):
    arm_data = bpy.data.armatures.new("YZ_RigFixture_Data")
    arm = bpy.data.objects.new("YZ_RigFixture", arm_data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    root = arm_data.edit_bones.new("root")
    root.head, root.tail = (2.5, 0.0, 0.0), (2.5, 0.0, 0.35)
    spine = arm_data.edit_bones.new("spine")
    spine.head, spine.tail = (2.5, 0.0, 0.35), (2.5, 0.0, 1.35)
    spine.parent = root
    head = arm_data.edit_bones.new("head")
    head.head, head.tail = (2.5, 0.0, 1.35), (2.5, 0.0, 1.75)
    head.parent = spine
    bpy.ops.object.mode_set(mode="OBJECT")
    arm.show_in_front = True
    groups = {name: body.vertex_groups.new(name=name) for name in ("root", "spine", "head")}
    for vertex in body.data.vertices:
        world_z = (body.matrix_world @ vertex.co).z
        group = groups["root"] if world_z < 0.7 else groups["spine"] if world_z < 1.45 else groups["head"]
        group.add([vertex.index], 1.0, "REPLACE")
    modifier = body.modifiers.new("YZ_RigFixture_Skin", "ARMATURE")
    modifier.object = arm
    if any(not vertex.groups for vertex in body.data.vertices):
        fail("rig fixture has unweighted vertices")
    for vertex in body.data.vertices:
        weight = sum(g.weight for g in vertex.groups)
        if abs(weight - 1.0) > 1e-4:
            fail(f"rig weights do not normalize: {weight}")
    return arm, {"bones": [bone.name for bone in arm.data.bones], "weightedVertices": len(body.data.vertices), "weightSumTolerance": 1e-4}


def make_action(arm):
    arm.animation_data_create()
    action = bpy.data.actions.new("YZ_SkillSmoke_IdleNod")
    arm.animation_data.action = action
    if hasattr(action, "slots") and len(action.slots) == 0:
        slot = action.slots.new(id_type="OBJECT", name=arm.name)
        arm.animation_data.action_slot = slot
    scene = bpy.context.scene
    scene.render.fps = 24
    scene.frame_start, scene.frame_end = 1, 24
    pose = arm.pose.bones.get("head")
    if pose is None:
        fail("animation fixture lacks head bone")
    for frame, angle in ((1, 0.0), (12, 0.15), (24, 0.0)):
        scene.frame_set(frame)
        pose.rotation_mode = "XYZ"
        pose.rotation_euler[1] = angle
        pose.keyframe_insert(data_path="rotation_euler", frame=frame, group="head")
    scene.frame_set(1)
    anim_data = arm.animation_data
    curve_count = 0
    if hasattr(action, "fcurves"):
        curve_count = len(action.fcurves)
    elif hasattr(action, "slots") and len(action.slots):
        curve_count = sum(len(layer.strips[0].channelbag(action.slots[0]).fcurves) for layer in action.layers if len(layer.strips))
    if curve_count == 0:
        fail("keyed action contains no F-curves")
    return {"action": action.name, "fps": scene.render.fps, "frames": [1, 12, 24], "curves": curve_count, "assigned": anim_data.action is action}


def main():
    started = time.perf_counter()
    args = cli_args()
    out = args.output_dir.resolve()
    out.mkdir(parents=True, exist_ok=True)
    reset_scene()
    results = {"blenderVersion": bpy.app.version_string, "cpuOnly": True}
    if bpy.app.version[:2] != (4, 5):
        fail(f"expected Blender 4.5, got {bpy.app.version_string}")
    hard, results["hardSurface"] = make_hard_surface()
    procedural, results["geometryNodes"] = make_geometry_nodes()
    body, results["characterMesh"] = make_character_mesh()
    arm, results["rigging"] = make_armature(body)
    results["animation"] = make_action(arm)
    for obj in bpy.context.selected_objects:
        obj.select_set(False)
    for obj in (hard, procedural, body, arm):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = arm
    blend_path = out / "yz-blender-45-skill-smoke.blend"
    glb_path = out / "yz-blender-45-skill-smoke.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    bpy.ops.export_scene.gltf(filepath=str(glb_path), export_format="GLB", use_selection=True, export_apply=True, export_texcoords=True, export_normals=True, export_materials="EXPORT", export_animations=True, export_frame_range=True, export_force_sampling=True, export_cameras=False, export_lights=False)
    # Round-trip in a clean scene and record observed content, not just exporter success.
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=str(glb_path))
    imported_meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    imported_armatures = [obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE"]
    imported_actions = [action.name for action in bpy.data.actions if action.name.startswith("YZ_SkillSmoke")]
    if not imported_meshes or len(imported_armatures) != 1 or not imported_actions:
        fail(f"GLB round-trip incomplete: meshes={len(imported_meshes)} rigs={len(imported_armatures)} actions={imported_actions}")
    results["glbRoundTrip"] = {"meshObjects": len(imported_meshes), "armatures": len(imported_armatures), "actions": imported_actions, "bytes": glb_path.stat().st_size}
    results["elapsedSeconds"] = round(time.perf_counter() - started, 3)
    results["status"] = "PASS_API_AND_GLB_SMOKE_NOT_ART_APPROVAL"
    (out / "skill-smoke-report.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps(results, indent=2), flush=True)


if __name__ == "__main__":
    main()
