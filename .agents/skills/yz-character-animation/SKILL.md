---
name: yz-character-animation
description: Use for authored, retargeted or exported YZ character motion clips on a validated rig.
---

# YZ Character Animation

Create readable in-game motion consistent with the approved character, rig, schedule and interaction context. Keep source motion and inferred motion clearly identified. No clip is approved solely because Blender plays it.

## Workflow

1. Confirm target rig, rest pose, forward axis, unit scale, frame rate and action naming. Save the untouched reference/action before editing.
2. Define start/end pose, action intent, loop policy, root-motion policy, contact points and expected duration before keying.
3. Block key poses and timing first. Add anticipation, follow-through and overlap only where they preserve the character's established movement language.
4. Test playback at intended runtime rate, loop seam, mirrored views and the actual game camera. Inspect hands/feet, body balance, clipping and action transitions.
5. Bake or export only after constraints, drivers and action slots are checked for Blender 4.5.17 and target support. Re-import and replay the GLB action.
6. Record source, frame range, frame rate, root policy, rest pose, export settings and evidence.

## Acceptance criteria

- Action has the documented frame range and frame rate; loop start/end position and orientation differ by at most 0.01 world units and 1 degree when seamless looping is required.
- Required contact phase has no visible foot sliding greater than 0.02 character-height units per planted contact; hand/contact and prop interactions remain aligned.
- No bone flips, mesh holes, ground penetration or major silhouette popping in a full playback and side/rear views.
- Required named action is present and playable after clean GLB import at runtime frame rate.

## Failure modes and correction

- **Loop pops:** align root and pose at seam, add a measured transition, or mark the clip non-looping.
- **Feet slide or float:** identify planted frames, lock contact trajectory and re-time the pelvis/legs before adding secondary motion.
- **Movement loses YZ identity:** compare against approved character/action references and remove generic exaggeration that changes silhouette or personality.
- **Export drops actions:** check action assignment, NLA/export flags and target frame range in a clean Blender 4.5.17 import.

## Validation test

Run the action fixture in `tools/asset-worker-v2/skill_smoke_blender45.py` to create and re-import a short keyed action at 24 fps. For production clips, inspect every frame or a documented contact/keyframe sample, test loop seams numerically, and record a turntable/playback review. Smoke output cannot substitute for animation approval.

## References

- [Blender 4.5 Action API](https://docs.blender.org/api/4.5/bpy.types.Action.html), [Scene frame API](https://docs.blender.org/api/4.5/bpy.types.Scene.html), [glTF exporter](https://docs.blender.org/api/4.5/bpy.ops.export_scene.html).
- [YZ visual identity bible](../../../docs/game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [animation scale audit](../../../docs/game-dev/YANZEN_ANIMATION_SCALE_AUDIT_20261124.md), [asset fidelity](../../../docs/game-dev/ASSET_FIDELITY_STANDARD.md).
