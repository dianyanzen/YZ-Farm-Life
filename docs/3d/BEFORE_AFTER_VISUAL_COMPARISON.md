# Banana Tree V3: Before/After Visual Comparison

## Review status

This is a documented Codex visual inspection with provisional rubric estimates, not an independent human art review and not owner approval. It uses the saved source, V2, pre-skill V3 and skill-guided V3 evidence. The source PNG is the visual target and is not scored as a 3D candidate. Production replacement remains disabled.

| Record | Value |
|---|---|
| Reviewer and date | Codex visual inspection, 2026-12-12 |
| Blender | 4.5.17 LTS, CPU-only |
| Source master SHA-256 | `e80e06c9f2179a6fc05c2f1ba40e0d92883fd25923e66c94690d8bfa6f1b17ef` |
| Skill-guided BLEND SHA-256 | `ea2fcb0898cc6ae117b1cd7c829070098c1237189a3b589dab22db21fb2b1ce7` |
| Skill-guided GLB SHA-256 | `396c9b80297678dfcd43a5c8e0b4b7d0a3cff8f7d2ec2d8d3a2207ef503c7722` |
| Owner art review | Pending |

## Evidence

- [Common-camera comparison sheet](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/before-after-common-camera-final.png) — source reference plus V2, pre-skill V3 and skill-guided V3 at matched camera/scale/light. The PNG source appears at 0 degrees only; inferred unseen views are not a source comparison.
- [36-view, 10-degree contact sheet](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/contact-sheet-36view-final.png)
- [Eight-view Runtime HD sheet](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/contact-sheet-runtime-hd-final.png)
- [Master 4K sheet](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/contact-sheet-master-4k-final.png)
- [Annotated runtime review](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/annotated-runtime-visual-qa-final.png)
- [Wireframe projection](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/wireframe-projection.png) and [UV inspection sheet](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/uv-contact-sheet.png)
- [Topology report](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/topology-validation.json), [UV report](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/uv-inspection.json) and [GLB round-trip report](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/glb-validation.json)

The common review render is orthographic, 25-degree elevation, 3.84-unit scale, 512 x 512, Cycles CPU, 32 samples, no denoising and eight threads. The image comparison uses one shared output frame; it does not independently crop each silhouette to conceal scale differences. The original source is shown separately because it is unlit 2D art, not a comparable rendered view.

## Findings

### Measured findings

- Source master: 1312 x 1199 PNG; SHA-256 `e80e06c9f2179a6fc05c2f1ba40e0d92883fd25923e66c94690d8bfa6f1b17ef`. The Tester copy has the same hash; see [integrity evidence](../../experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3/v3-skilled/qa/source-integrity-hashes.json).
- The 1024 x 1024 Runtime HD angle bounds span 302 x 810 pixels at 90 degrees and 759 x 741 pixels at 180 degrees. These are alpha bounds, not an artistic rating.
- The final editable scene has 34 mesh objects and 12 curve objects. Its GLB clean import has 46 meshes and 220,508 triangles because curves are converted during export.
- Fourteen tagged volumes (trunk and 13 fruit forms) are closed with positive signed volume. No degenerate faces or over-shared edges were detected. The full scene still has 344 open boundary edges, located on intentionally open curve/surface components such as stems and veins.
- The GLB clean import reports 3.0 units of height, minimum z=0, UV layers on imported meshes, and embedded images. The separate UV report found zero out-of-bounds loops on the editable mesh scene.
- The final segmentation assigned 98.3324% of opaque source pixels; 1.6676% remained deliberately unassigned. The saved pre-skill V3 assigned 99.1815%.
- The eight-angle common-camera render took 12.4372 seconds for skill-guided V3 and 12.2856 seconds for pre-skill V3 in the recorded runs. This does not demonstrate a speed improvement.

### Subjective visual findings

- V2 retains recognizable source-facing color and texture but reads as a shallow relief from side/rear angles. It does not satisfy the V3 component-depth goal.
- Pre-skill V3 and skill-guided V3 have similar front-facing shape and palette in this camera. The skill-guided version has cleaner trunk continuity and volumetric fruit, but the increased mesh volume does not remove all perceived flatness from the foliage.
- The 90-degree foliage silhouette is too narrow relative to the front-facing silhouette; this is the clearest rotation consistency defect.
- At 180 degrees the trunk occludes much of the fruit bunch seen in the source. Since no rear reference exists, improved rear anatomy requires an art-direction decision rather than a claim of source fidelity.
- Leaf attachment reads more clearly near the source-facing view than at the side. The curled surfaces provide depth, but leaf widths and overlap remain candidates for manual sculpting or shape adjustment.
- Overall palette and recognizable banana-tree identity are retained from the source-facing view. The reduction in mask coverage and the inferred backside remain fidelity limits.

## Provisional 100-point rubric

The values below are Codex assessor estimates from the listed image and structural evidence. The subjective categories are not automated measurements. The estimates support a focused review conversation and must not be read as human approval or as independent quality certification.

| Category | Cap | V2 | Pre-skill V3 | Skill-guided V3 | Evidence / rationale |
|---|---:|---:|---:|---:|---|
| Reference identity, palette and detail fidelity | 20 | 17 | 18 | 18 | Common-camera sheet; strong source-facing identity, with inferred backside and 1.6676% unassigned coverage in final |
| Silhouette and continuity over rotation | 15 | 6 | 8 | 9 | 36-view and Runtime HD sheets; final turns smoothly but remains narrow at 90 degrees and obscured at 180 |
| Volume, depth and component construction | 15 | 6 | 11 | 13 | Wireframe, Blender scene and GLB; final has separate curved foliage and 14 closed volumes, with residual planar leaf surfaces |
| Organic shape, attachment and readability | 10 | 6 | 6 | 7 | Contact sheets; distinct curved leaves and stems improve construction, but side-view width/overlap need art revision |
| Texture/UV continuity, alpha and shading | 10 | 8 | 9 | 9 | UV sheet/report and renders; source texture is preserved where assigned, with unassigned pixels and inferred rear appearance |
| Topology, normals and geometry health | 10 | 5 | 6 | 10 | Topology report: all 14 tagged volumes closed and outward, no degenerate faces/over-shared edges; expected open boundaries remain on non-volumes |
| Scale, ground pivot and camera registration | 10 | 7 | 7 | 9 | GLB bounds show 3-unit height and z=0 ground; review camera is documented but game pixel-scale placement needs Tester calibration |
| Runtime weight and CPU performance | 5 | 4 | 4 | 4 | Runtime HD and benchmark evidence pass; dense 220,508-triangle GLB and 7.9-second single-angle 16-thread HD result leave optimization room |
| Completeness, traceability and source integrity | 5 | 4 | 4 | 5 | Master BLEND/GLB, render sets, QA reports and matching source hashes are present |
| **Total provisional assessor estimate** | **100** | **63** | **73** | **84** | Not a release gate and not owner approval |

Confidence is medium for measured structural and image-bound facts and low-to-medium for aesthetic point allocations. No score overrides the open silhouette/readability findings.

## Correction queue before visual approval

1. Widen and vary leaf surfaces so 90-degree views retain believable blade area without duplicating silhouettes.
2. Review fruit placement and leaf attachment from 135 to 225 degrees; choose whether rear fruit should remain occluded or be intentionally visible from more angles.
3. Inspect the unassigned 1.6676% of opaque source pixels and decide if those fragments belong on a component or should remain excluded.
4. Review inferred backside texture and forms against the YZ visual identity bible; do not label them as source-reconstructed facts.
5. Calibrate player-relative scale and ground contact in Tester using an actual game placement and camera context.
6. Obtain owner/art review before any Production replacement.
