---
name: yz-character-modeling
description: Use when creating or revising a stylized YZ character mesh from an approved character reference and scale sheet.
---

# YZ Character Modeling

Preserve the named character's identity, silhouette, proportions, expression and approved outfit. Consult character-specific art and scale sources before modeling; do not infer personality or redesign defining traits from a generic template.

## Workflow

1. Record source hash, front/side/back references, target height, head/body ratio, limb lengths, outfit layers, color regions and unshown areas.
2. Block out head, torso, arms, hands, legs and feet as proportion-checked masses. Compare at the game's actual camera and at a neutral front/side view.
3. Build clean deformable topology around eyes, mouth, shoulders, elbows, wrists, hips and knees. Keep hair, clothing and accessories separate where that supports identity, material assignment or deformation.
4. Preserve approved face spacing and silhouette. Use painted or layered details only when readable at the target runtime size.
5. Establish a neutral pose, ground contact, forward axis and real scale before rigging. Save clay, flat-color and identity comparison images.
6. Deliver a named editable BLEND and GLB with texture dimensions, triangle/material counts and source provenance.

## Acceptance criteria

- Target height and approved proportion measurements remain within 2% of the character's scale sheet unless a documented owner-approved exception exists.
- Eye, mouth and distinctive silhouette landmarks stay within the measured reference bounds; no new identity-defining detail is invented.
- Deformation regions have continuous quads or intentional edge flow; no visible holes, flipped normals, zero-area faces or self-intersections in neutral and test poses.
- Runtime-size render remains legible at the documented camera and resolution; all textures, material slots and hierarchy survive GLB re-import.

## Failure modes and correction

- **Character reads as a generic/changing person:** return to the source identity landmarks and approved proportions; remove unreferenced facial/outfit changes.
- **Chibi body feels top-heavy or unstable:** compare head/body/foot ratios to the scale sheet, then test a ground-contact silhouette at the game camera.
- **Face details smear at runtime:** enlarge or simplify only within the approved identity design; validate at native game pixels, not only in 4K renders.
- **Topology pulls at joints:** adjust loop direction and supporting edge placement, then rerun deformation poses before material polish.

## Validation test

Use the character mesh fixture in `tools/asset-worker-v2/skill_smoke_blender45.py` to check the Blender 4.5 mesh, UV, normal, scale and GLB path. For a real character, add front/side proportion overlays and native-size review; fixture success cannot establish identity or visual approval.

## References

- [YZ visual identity bible](../../../docs/game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [world scale and proportion](../../../docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md), [asset fidelity](../../../docs/game-dev/ASSET_FIDELITY_STANDARD.md).
- [Blender 4.5 Mesh API](https://docs.blender.org/api/4.5/bpy.types.Mesh.html), [UV manual](https://docs.blender.org/manual/en/4.5/modeling/meshes/editing/uv.html), [glTF exporter](https://docs.blender.org/api/4.5/bpy.ops.export_scene.html).
