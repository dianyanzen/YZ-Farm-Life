---
name: yz-organic-modeling
description: Use when shaping YZ Farm Life foliage, fruit, trunks, animals, or other organic forms with inspectable geometry.
---

# YZ Organic Modeling

Build organic forms from explicit parts and use restrained deformation to retain the cozy, painted YZ silhouette. A curved leaf is a thin surface with thickness; a trunk or fruit is a volume. Label the technique honestly in geometry reports.

## Workflow

- Block out the measured silhouette and contact points before adding ridges, veins or small details.
- For a leaf, define a base-to-tip centerline, width taper, cross-section camber, lengthwise curvature and small twist. Add thickness appropriate to a stylized game asset and avoid uniform planar geometry.
- Use smooth transitions between trunk, sheath and petiole. Give fruit a tapered curved profile and explicit attachment/stem geometry.
- Review clay, textured and wireframe renders from front/side/rear; make targeted changes to the generating curves/vertices rather than regenerating the scene.

## Acceptance criteria

- Each leaf has a continuous base-to-tip surface, varied width, visible camber and nonzero thickness; centerline and vein do not float.
- Trunk and fruit are closed or intentionally capped 3D volumes, not image-facing rectangles.
- Mesh normals are consistent, no unintended self-intersections or detached parts appear, and the silhouette changes smoothly across rotation.
- Painted source detail remains readable at game display scale.

## Failure modes and corrections

- **Leaf reads as a ribbon or cardboard:** increase cross-section camber, introduce restrained twist and taper, add a modest Solidify thickness, then compare edge-on and 45-degree views.
- **Leaf reads as a tube:** widen the cross-section surface and reduce thickness; preserve a central ridge instead of a cylindrical profile.
- **Petiole/vein floats or ends abruptly:** sample the same generated centerline and embed each end slightly into its leaf/stem; rerun contact checks.
- **Organic form looks mechanically repeated:** vary orientation and proportions within the measured source bounds; keep the change tied to source evidence and test the silhouette.

## Validation

- Inspect a wireframe and normal view plus at least front, side, rear and 45-degree renders.
- Check connected components, surface thickness, bounding boxes, normal orientation and render alpha for each organic part.
- For Banana Tree V3, inspect all six leaf meshes and thirteen fruit meshes separately in the `.blend` and the GLB re-import.

## References

- [YZ visual identity](../../../docs/game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [Asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md).
- [Blender 4.5 Mesh API](https://docs.blender.org/api/4.5/bpy.types.Mesh.html), [Mesh editing manual](https://docs.blender.org/manual/en/4.5/modeling/meshes/).
- Pilot: `tools/asset-worker-v2/build_banana_tree_v3.py`; diagnosis renders: `tools/asset-worker-v2/diagnose_banana_tree_v3.py`.
