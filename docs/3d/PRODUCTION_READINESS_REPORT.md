# Production Readiness Report

Status: **NOT PRODUCTION READY**. Banana Tree V3.1 and optimized variants are local candidates in the isolated Tester Lab. No owner visual approval, Production change, or deployment is claimed.

## Verified on the actual Banana Tree V3.1 asset

- Blender 4.5.17 headless Cycles CPU rendered 36 master preview angles, eight master Runtime HD angles and four Master 4K angles. The resource queue reduced the 4K request from 16 to 8 threads under host CPU load.
- The component-based master has separate curved foliage, petioles, veins, sheaths, pseudostem, peduncle and 13 individual fruit meshes. It is not a billboard.
- The 90-degree leaf silhouette grew from 152 px in V3 to 192 px in retained V3.1 pass3. A 211 px pass2 was rejected after visual inspection as over-curled. The retained 90-degree profile still reads narrow in the 4K sheet.
- Fruit remains source-anchored. Partial reverse-side occlusion at 180 degrees is plausible for the one-sided bunch, but owner review is pending.
- The original PNG SHA-256 matches the expected value. Current master BLEND and GLB hashes are recorded in `banana-tree-v3-1/qa/source-integrity-final.json`.
- Master GLB and four experimental budget variants report zero Khronos Validator errors and warnings. Blender round-trip validation is recorded separately. UV inspection reports 31/34 mesh objects with UV layers; the other three sheath meshes have no image-texture assignment in the inspection export. No absent UV was detected on an image-textured mesh.
- The actual Runtime HD thread sweep and one-versus-two-worker batch test are recorded. Two workers saved about 1.67 seconds (2.6%) on one run but raised sampled combined peak RSS from 1.54 GiB to 2.72 GiB. One worker remains the conservative default. Sixteen threads is an initial profile, not a proven system-wide optimum.
- The optimized master and LOD0/1/2 candidates meet their triangle budgets. Each has 36 preview views and eight Runtime HD views with same-camera metric reports and inspected contact sheets. Optimized master and LOD0 remain close in these renders; LOD1 loses trunk shading/detail; LOD2 shows pointed dark trunk artifacts and is rejected.
- The isolated Tester compare page now switches original PNG, V2, V3 and V3.1; includes rotation, source texture view, V3.1 wireframe, LOD variant selection, metrics, evidence links and a browser-local manual review note. Its Node regression check passed 31 relative links and the selection/rotation paths. This does not prove in-game placement or interaction.

## Release blockers

1. Run the asset in the actual PSL-02 game Tester using the code-measured 900x600 logical camera and base zoom 3; review character-relative pixel scale, placement, ground contact, collision, depth sorting, occlusion, lighting and Legacy identity. The new 2D scale proxy is not a live Phaser capture, and the Blender orthographic camera is a separate comparison rig.
2. Get owner review of 90-degree foliage and 180-degree fruit occlusion. Record approval/rejection manually; no generated score substitutes for it.
3. Do not promote LOD2. Review optimized master, LOD0 and LOD1 at the game rendering scale before choosing any runtime candidate.
4. Complete controlled source-based pilots for coconut, bamboo, crop plants, rock, horizontal/vertical fence, faucet/irrigation pipe, Sundanese house, bridge and the main character/animation before claiming generalization.
5. Texture atlas/bake, Geometry Nodes production workflow, broad material-response analysis and human character rigging/animation QA remain unproven on representative assets.
6. Preserve all candidates in Tester. Production replacement requires visual approval and existing independent release gates.

## Evidence limits

The thread sweep is a short actual workload, not a sustained stability or service-impact test. Its source artifacts and Blender logs exist, but the redirected PowerShell sweep returned null OS process exit codes; output/result files were checked and the exit-code state is reported unavailable. No composite 95/100 score is asserted.
