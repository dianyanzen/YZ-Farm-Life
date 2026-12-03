# Stage gates — proposed YZ standards

Project-specific proposals, not an industry certification. Repository contracts override numeric defaults.

| Stage | Required artifacts | Gate |
|---|---|---|
| Reference | 4-view board, portrait, proportions, palette, asymmetry notes | consistent identity; resolve contradictions |
| Blockout | editable base mesh, neutral front/back/side renders | silhouette, depth and landmarks match references |
| Sculpt | editable sculpt, 8-view preview | coherent face/hair volume at 45 degrees, no projection artifacts |
| Retopo | deformation mesh, wireframe | no unintended non-manifold geometry or duplicates; coherent normals; moving joint loops; intentional boundaries documented |
| Modular | body, clothing, hair, boots, bag/strap, accessories | fit, no accidental clipping, documented sockets |
| UV/material | UV layouts, packed textures and material list | no unintended overlaps or missing textures; seams and palette acceptable |
| Rig | metarig, generated rig, weight groups, IK controls | no unweighted deforming vertices; normalized weights (1e-4 proposed); stable controls; rigid binding documented |
| Deformation | individual pose files and playback | no visible joint collapse, distortion, penetration, unacceptable volume loss |
| Motion | named actions, preview, timing | contact/down/passing/up, opposing arms, natural stride, seamless loop; no unexplained foot skating in world space |
| Bake | four-direction individual PNGs, individual playback previews and manifest | fixed scale, origin, lighting, alpha; no clipping; correct bag side; runtime contracts |
| Integration | Phaser preview, Docker tests, QA report | existing gates passed, no regressions, mandatory approvals |

## Technical conventions
- Z up, human height in meters, documented forward axis (e.g. -Y), applied mesh scale before rigging. Anatomical .L/.R naming.
- A01_body, A01_hair, A01_vest, A01_shirt, A01_cargo, A01_boots, A01_bag, A01_strap. Clothing compatible topology/rig bindings; collision testing. Do not force one skeleton on incompatible proportions.
- Versioned editable .blend, separate work/export collections, packed or relative textures, non-destructive modifiers where feasible.
- Polygon budget by editability, deformation, render throughput; Blender is offline authoring.
- 24 fps proposed, 1-second cycle frames 1–24 with closure at 25; do not export duplicate endpoint. Runtime timing/frames follow catalog.
- Foot locking is measured in world space (root translation + local foot position); match game speed and inspect playback.
- Separate oversized tools/shadows according to contract. No per-frame crop or normalization. Experimental canvas 24x32/48x64/96x128; consistent scale and pivot, report clipping rather than silently rescale.
- A01: dark swept hair, cream rolled sleeves, navy utility vest, brown cargo pants, lace-up brown boots, brown cross-body bag. Resolve bag anatomical side before production. Never mirror asymmetry.
- No production admission from this experiment; no changes to A01 v2 active source, runtime, manifest or validators.
