# World Design Standard

The current V4 execution order governs this Docker experiment. The Legacy farm establishes scale, map semantics, activity placement, source identity and controls. [Art direction](../game-dev/ART_DIRECTION.md), [visual identity](../game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [world scale](../game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md), and the locked geography remain the domain references. V4 explicitly authorizes sprite compiler/atlas experiments and prohibits Vercel activity; older contrary workflow text does not expand the deployment scope.

## Scene contract

Every placement declares a coordinate profile and units. The shared game model uses 32x16 tiles of 20 logical pixels for the field. The inherited HD Canvas lab uses 48x24 display cells; its 40px planning constant and 20px rendering constant serve different purposes. These profiles must never be mixed by copying coordinates or collision boxes. Preserve 48 canonical farm identities and use the existing farm projection only at its declared consumer.

Keep visual canopy, solid root/wall footprint, navigation exclusion, interaction point and occlusion extent as independent fields. A canopy may cover a character behind the tree while its trunk alone blocks feet. Ground anchors remain fixed over animation. Depth uses the existing renderer formula until a measured regression justifies a change.

Use the [spatial schema](ASSET_SPATIAL_SCHEMA.json). `null` means unmeasured; it never establishes an acceptance pass. Record derived full-canvas bounds as canvas bounds, not alpha silhouettes. Store the source hash and runtime camera alongside screenshots.

## Composition and purpose

- Give each object a gameplay, spatial, or visual role. Group foliage at natural edges and activity zones; preserve useful negative space across doors, fields, paths, and equipment approaches.
- Keep house, shed, nursery, farm and water-service relationships legible. Place storage by its activity and water fittings along the actual irrigation route.
- Give road junction pixels one surface. Trim secondary surfaces and shoulders at junctions; navigation waypoints alone do not authorize painting another road.
- Keep fences, built modules and farm rows cardinal. Permit organic river curves and vegetation. Do not reorient entire buildings to hide an asset mismatch.
- Build readable natural boundaries where source terrain blocks movement. Perimeter decoration may extend outside a map to frame it; flag it for review rather than deleting it automatically.
- Preserve the locked atlas, active portals, canonical residents, save schemas and mechanical interactions. Local visual placement improvements need relevant collision and navigation regression evidence.

## Acceptance

At minimum, all 48 farm cells retain reachable action approaches, required doors and service objects have reachable poses resolving the actual expected action, and proposed solid geometry does not obstruct paths. Continuous motion must test swept movement along complete path edges, not just walkable tile centers. Inspect the actual Docker scene on desktop and mobile viewports, with collision/depth overlays available only in developer mode. Owner approval is a separate gate.

The source audit in [`ASSET_PLACEMENT_AUDIT.json`](ASSET_PLACEMENT_AUDIT.json) is reproducible with `node tools/asset-factory-v4/world/audit-spatial.mjs`. Its SVG overlays are source geometry evidence, not screenshots.
