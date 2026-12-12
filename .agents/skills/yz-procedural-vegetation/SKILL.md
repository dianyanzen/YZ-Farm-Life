---
name: yz-procedural-vegetation
description: Use when building reusable procedural trees, plants, leaves, sheaths, stems, flowers, or harvestable fruit for YZ Farm Life.
---

# YZ Procedural Vegetation

Generate editable plant components with stable naming and source-aware variation. Use procedural code to express a measured design, not to fill the scene with arbitrary repetition.

## Workflow

- Read the specific plant reference at native resolution and split the silhouette into trunk/pseudostem, sheaths, petioles, leaf blades, veins, fruit cluster, blossom and ground contact where present.
- Define parameters for length, width, curvature, twist, radial placement and overlap from reference measurements. Use deterministic values/seeds in production builds.
- Build trunks and individual fruit as volumes; build leaf blades as curved mesh surfaces with thickness. Connect petioles, veins and fruit stems to their owning component.
- Save the parameter/build script, component manifest, all-angle renders and geometry evidence. Preserve gaps or uncertainties as data rather than filling them silently.

## Acceptance criteria

- Each visually independent component is a named Blender object or collection member with a stable source label.
- Procedural variation is deterministic and does not create repeated silhouettes or exact fruit/leaf overlap.
- Fruit count and component count are measured against the source; each fruit is distinct in geometry and textured appearance.
- The plant keeps a coherent silhouette and ground pivot from 0 through 350 degrees; no plane appears from the rear as the trunk.

## Failure modes and corrections

- **Radial reveal becomes a flat textured panel:** move texture mapping onto the matching curved/volumetric geometry and keep a continuous backside material.
- **Leaf fan looks copied or spiky:** adjust petiole anchors, blade curvature and view-dependent overlap; test front, side and rear together.
- **Fruit cluster resembles stacked beads:** offset rows in depth, vary banana curvature/length within source bounds and inspect the 45-degree and side views.
- **Geometry changes between reruns:** remove random global state and store explicit seeds/parameters in the manifest.

## Validation

- Compare the component count, labels and source mask coverage to the annotated reference.
- Render 36 preview turns at 10-degree intervals and review the contact sheet, then inspect the eight 45-degree runtime views.
- Re-import the exported GLB and confirm each trunk/leaf/stem/fruit mesh and its material survived.

## References

- [YZ visual identity](../../../docs/game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [world scale and proportion](../../../docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md), [Asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md).
- [Mesh API](https://docs.blender.org/api/4.5/bpy.types.Mesh.html), [Curve API](https://docs.blender.org/api/4.5/bpy.types.Curve.html).
- Banana pilot: `tools/asset-worker-v2/prepare_banana_tree_v3.py`, `build_banana_tree_v3.py`, `render_banana_tree_v3.py`.
