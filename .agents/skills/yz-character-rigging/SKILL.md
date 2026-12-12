---
name: yz-character-rigging
description: Use when binding an approved YZ character mesh to an editable game-ready armature.
---

# YZ Character Rigging

Create a compact predictable deformation rig that matches the character's proportions and target runtime. Keep the rest pose, forward axis, scale, bone names and export plan explicit. Do not rig the Banana Tree or use a rig to disguise poor mesh topology.

## Workflow

1. Apply/verify mesh transforms, neutral pose, ground contact and forward axis. Separate rigid accessories from deforming regions.
2. Define a named hierarchy: root, pelvis, spine/chest, neck/head, shoulder/arm/forearm/hand and thigh/shin/foot; add only required facial or accessory controls.
3. Bind with automatic or authored weights, then normalize and inspect influence maps. Keep deform bones distinct from controls when practical.
4. Test neutral, shoulder raise, elbow bend, hip bend, knee bend, foot lift and a combined reach. Inspect at rest and at the game camera.
5. Record vertex group and bone naming, action constraints, scale, rest pose and export settings. Export and re-import an action-enabled GLB when the target supports it.

## Acceptance criteria

- Required bones and parent chain exist with stable names and neutral rest transforms; no zero-length deform bone.
- Every deform vertex has nonnegative normalized weights summing to 1.0 within 1e-4; no unweighted intended deform region.
- At each test pose no hole, severe volume collapse, accessory drift or foot/root displacement beyond documented tolerance.
- Re-imported GLB preserves armature hierarchy, skin, neutral pose and required actions under Blender 4.5.17.

## Failure modes and correction

- **Automatic weights explode or collapse:** inspect scale and bone placement, split overlapping influence regions, paint/re-normalize weights and retest the same pose.
- **Shoulder/hip candy-wrapper twist:** adjust joint loops and use a minimal twist helper or volume-preserving option only if supported by the target.
- **Accessory follows the wrong bone:** assign it to a deliberate rigid parent or deform group; inspect hierarchy after GLB import.
- **Action or rest pose is lost on export:** verify active action/export settings and clean re-import; never infer success from the original scene.

## Validation test

Run the armature fixture in `tools/asset-worker-v2/skill_smoke_blender45.py`: create root/spine/head bones, normalized test weights, a deformation action and a GLB round-trip. Then use the listed articulation poses on the actual character. Fixture success is API evidence, not deformation sign-off.

## References

- [Blender 4.5 Armature API](https://docs.blender.org/api/4.5/bpy.types.Armature.html), [Action API](https://docs.blender.org/api/4.5/bpy.types.Action.html), [glTF exporter](https://docs.blender.org/api/4.5/bpy.ops.export_scene.html).
- [YZ animation scale audit](../../../docs/game-dev/YANZEN_ANIMATION_SCALE_AUDIT_20261124.md), [world scale](../../../docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md), [asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md).
