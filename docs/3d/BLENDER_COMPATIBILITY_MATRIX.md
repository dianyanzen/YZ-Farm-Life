# Blender Compatibility Matrix

## Target environment

| Component | Requirement | Observed validation |
|---|---|---|
| Blender | Blender 4.5.17 LTS, Windows x64 | Headless build, render, import and export executed |
| Render device | Cycles CPU | Pilot scripts force CPU; no CUDA or GPU path |
| Host | Windows Server 2025; dual Xeon Platinum 8176; 56 physical cores, 112 logical threads; 63.66 GiB RAM | Windows reports two processor groups with 56 logical processors each and two NUMA nodes. `.NET Environment.ProcessorCount` reports 56. See `.../v3-skilled/benchmarks4/scaling-runtime-hd-report.json` |
| Headless | Required | Production invocation uses `blender.exe --background --python ...` |
| External processing | Prohibited | No Meshy, paid AI, cloud processing, or runtime network dependency used |

## Blender 4.5.17 API surfaces exercised

| API surface | Project use | Evidence |
|---|---|---|
| `bpy.data.meshes.new`, `Mesh.from_pydata`, `mesh.uv_layers.new` | Curved component meshes, volume construction, UV assignment | Banana Tree V3 build and UV inspection |
| `bpy.data.curves.new`, bevel depth | Editable petioles and leaf midribs | V3 BLEND; GLB converts curves to mesh primitives |
| `bmesh` normal recalculation and mesh evaluation | Closed-volume orientation, ground clipping and topology checks | `build_banana_tree_v3.py`, `topology-validation.json` |
| `bpy.types.Material.surface_render_method` | Alpha-cutout material setup with guarded property assignment | V3 build and transparent render; GLB image validation |
| `bpy.ops.render.render(write_still=True)`, `RenderSettings` | CPU preview, runtime and 4K profiles | Final preview, HD and master renders |
| `bpy.ops.export_scene.gltf(..., export_format="GLB")` | Self-contained GLB generation | `glb-validation.json`: clean import, 46 meshes, 220,508 triangles, UVs and embedded images |
| `GeometryNodeTree.interface.new_socket`, Mesh Line, Ico Sphere, Instance on Points, Realize Instances | P1 deterministic Geometry Nodes smoke asset | `skill_smoke_blender45.py`; evaluation and GLB round trip |
| `Armature`, edit bones, vertex groups, armature modifier | P1 rig fixture | Three named bones and normalized test weights survived GLB round trip |
| Blender 4.5 action slots, pose-bone keyframes, animated GLB export | P1 animation fixture | Action imported at 24 fps. Duplicate-suffixed action on import noted; production animation fidelity not validated |
| `bpy.ops.import_scene.gltf`, binary GLB JSON chunk parsing | Local structure checks | P1 fixture and Banana Tree V3 GLB validation |

## External pack version policy

| Repository | Version notes from reviewed revision | Project compatibility decision |
|---|---|---|
| `majidmanzarpour/blender-game-skills` | Skill text references Blender 4.2+ and 5.2 workflows | Adopt workflow gates and evidence ideas; separately test any copied API usage on 4.5 |
| `calebrisc/blender-modeler` | README says 4.2+; development/testing mentions 5.2 | Adopt fixed-view iteration concepts; no unverified 5.x code copied |
| `EL4CTEO/blender-skills` | Describes Blender 5.2 LTS and 5.3 | Use as methodology reference only; not an API authority for this target |
| `RobLe3/cc-blender-skill` | Legacy path says Blender >=4.0; Blender Lab MCP says >=5.1 | Use reference segmentation and round-trip concepts; omit MCP integration |
| `bestmaa/codex-blender` | Local bridge requires an enabled add-on | Review reporting concepts; bridge not installed or started |
| `LevyBytes/AI-SKILL-blender` | Reference corpus targets Blender 5.1; early draft | Not installed or copied; Blender 4.5 API checked independently |

The project's compatibility gate is the installed Blender 4.5.17 executable, not an external pack's version claim. Do not introduce Blender 5.x node, material, rigging, export or action-slot behavior without checking the 4.5 API and running a small headless smoke case.

Official references: [Blender 4.5 Python API](https://docs.blender.org/api/4.5/), [Mesh API](https://docs.blender.org/api/4.5/bpy.types.Mesh.html), [RenderSettings API](https://docs.blender.org/api/4.5/bpy.types.RenderSettings.html), [glTF export operator](https://docs.blender.org/api/4.5/bpy.ops.export_scene.html), [GeometryNodeTree API](https://docs.blender.org/api/4.5/bpy.types.GeometryNodeTree.html), [UV operators manual](https://docs.blender.org/manual/en/4.5/modeling/meshes/editing/uv.html), [UV Editor introduction](https://docs.blender.org/manual/en/4.5/editors/uv/introduction.html).
