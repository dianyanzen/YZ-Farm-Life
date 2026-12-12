# YZ Blender Asset Production Standard

This standard applies to the local Blender-to-Tester pipeline. It preserves existing masters and keeps candidate assets isolated until visual approval.

## Source and project constraints

- Record the original path, SHA-256, dimensions, alpha bounds, working branch and Blender version before processing. Do not edit or overwrite the master PNG.
- Follow [ART_DIRECTION.md](../game-dev/ART_DIRECTION.md), [YZ_VISUAL_IDENTITY_BIBLE.md](../game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [ASSET_FIDELITY_STANDARD.md](../game-dev/ASSET_FIDELITY_STANDARD.md), [WORLD_SCALE_AND_PROPORTION_STANDARD.md](../game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md) and [DEPLOYMENT_POLICY.md](../DEPLOYMENT_POLICY.md).
- Keep separate files for individual game assets. Do not introduce atlases or packed spritesheets into runtime delivery.
- Run Blender 4.5.17 LTS locally, CPU-only. Never require CUDA, Meshy, paid external AI or a mandatory GUI.
- Build in the existing branch and isolated Tester Lab. Production substitution and deployment require separate visual approval and release authorization.

## Modeling and texturing

- Maintain separate objects/collections for independent visual components. Texture islands may be derived from the original only inside the non-destructive candidate pipeline; save annotated masks and coverage data.
- Use 3D volumes for stems/trunks, fruit and other round parts; use curved mesh surfaces with thickness and deformation for foliage. Record any flat relief, billboard or cross-plane used as a secondary technique.
- Expose undocumented geometry as an inference. Keep source texturing on matching component geometry where possible; avoid duplicating a source cutout over a second same-shaped modeled part.
- Give every textured mesh an explicit UV layer, inspect UVs against a checker or source crop, and verify UVs/materials survive GLB export and re-import.
- Preserve the source palette and deliberate painted shading. Use emission only where the painted-lighting policy calls for it; keep new shadows and highlights controlled and test the final GLB shading.

## Rendering and evidence profiles

| Profile | Render contract | Purpose |
|---|---|---|
| Preview | 512×512, 32 samples, CPU, no denoise | Iteration and 36-view 10-degree contact sheet |
| Runtime HD | 1024×1024, 64 samples, CPU, denoise | Eight cardinal/intercardinal review angles |
| Master 4K | 4096×4096, 128 samples, CPU, denoise | Four 90-degree archival/texture inspection views |

Use a transparent RGBA output, fixed color management and an orthographic 25-degree Golden-reference review camera for comparative renders. The actual PSL-02 runtime is a Phaser 2D camera with responsive zoom, not an orbiting 3D camera. The review camera is not a measured runtime camera. Calibrate candidate pixel size and world placement in Tester using the actual 2D scene before promotion. Record render settings and thread count per job.

## Measurable delivery gates

- All 36 preview angles render at 0–350 degrees in 10-degree increments; no missing angle or empty alpha image.
- All eight Runtime HD views and four Master 4K views render with the recorded settings. A resource-driven deferral must be reported as a blocker, never silently omitted.
- Source identity and per-component masks are accounted for; missing source pixels and inferred surfaces are explicit.
- Each component object has meaningful geometry and/or documented thin-surface construction; geometry, UV and material evidence is saved.
- `.blend` and `.glb` exist; GLB is re-imported locally and checked for nodes, meshes, material textures, alpha and object scale.
- The pivot is at ground contact; no nonuniform scale is used to fit a target. Compare visible bounds against a 20-pixel tile and character scale in Tester, without writing the calibration into Production.
- Every candidate gets a scored QA record. No technical pass is described as owner visual approval.

## Failure response

For duplicate silhouettes, isolate textured meshes and hide one representation at a time. For side/rear panels, inspect every single-view textured component and replace large relief with correctly mapped curved geometry. For texture stretch, inspect UV/checker output and adjust component topology or mapping. For baked-light conflict, compare material-only and lit renders and choose the policy per component. For export loss, isolate unsupported material nodes, simplify only the candidate graph and rerun a Blender round-trip. Preserve each failed render with a correction note.
