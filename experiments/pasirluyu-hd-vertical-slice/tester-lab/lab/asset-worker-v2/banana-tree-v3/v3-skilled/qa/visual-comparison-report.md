# Banana Tree V3 Visual QA Report

**Status:** Technical QA passed; visual approval pending owner review. No Production replacement or deployment.

## Evidence

- `before-after-common-camera-final.png`: source master, V2, pre-skill V3 and skill-guided V3 on one review camera and scale.
- `contact-sheet-36view-final.png`: 36 previews, every 10 degrees.
- `contact-sheet-runtime-hd-final.png`: eight 1024 x 1024 Runtime HD angles.
- `contact-sheet-master-4k-final.png`: four 4096 x 4096 CPU master angles.
- `annotated-runtime-visual-qa-final.png`: measured bounds and reviewer annotations.
- `wireframe-projection.png`, `uv-contact-sheet.png`, `topology-validation.json`, `uv-inspection.json`, `glb-validation.json`.
- `source-integrity-hashes.json`: source master and Tester copy hashes match.

Common comparison settings: orthographic review camera, 25-degree elevation, scale 3.84, 512 x 512, Cycles CPU, 32 samples, no denoising, eight threads, fixed light rig. The original PNG is a reference and appears at 0 degrees only.

## Findings

**Measured:** final Runtime HD alpha bounds are 302 x 810 pixels at 90 degrees and 759 x 741 at 180 degrees. The editable BLEND has 34 mesh and 12 curve objects. The GLB round trip has 46 meshes and 220,508 triangles. Fourteen tagged closed volumes passed closure and outward-normal checks; zero degenerate faces and zero over-shared edges were detected. Three hundred forty-four boundaries remain on intentionally open non-volume components. UV report: zero out-of-bounds UV loops. Source coverage assigned: 98.3324%; 1.6676% remains unassigned.

**Subjective:** the source-facing palette and identity remain recognizable. V3 separates curved leaves, sheaths, stems and fruit with real volumes. Its 90-degree foliage is too narrow, and the trunk occludes some of the source-facing fruit at 180 degrees. Rear anatomy and texture are inferred because the source has one view. V2 still has a strong relief character in side/rear views.

## Provisional 100-point rubric

Codex assessor estimates from inspected evidence; not automated scores, independent human grading or owner approval.

| Category | Cap | V2 | Pre-skill V3 | Skill-guided V3 |
|---|---:|---:|---:|---:|
| Reference identity, palette and detail | 20 | 17 | 18 | 18 |
| Silhouette and rotation continuity | 15 | 6 | 8 | 9 |
| Volume, depth and components | 15 | 6 | 11 | 13 |
| Organic form, attachment and readability | 10 | 6 | 6 | 7 |
| Texture, UV, alpha and shading | 10 | 8 | 9 | 9 |
| Topology and geometry health | 10 | 5 | 6 | 10 |
| Scale, ground pivot and camera registration | 10 | 7 | 7 | 9 |
| Runtime weight and CPU | 5 | 4 | 4 | 4 |
| Completeness and source integrity | 5 | 4 | 4 | 5 |
| **Provisional estimate** | **100** | **63** | **73** | **84** |

The full rationale and correction queue are in `../../../../../../../../docs/3d/BEFORE_AFTER_VISUAL_COMPARISON.md`.

## Review required

Adjust side-view leaf width and overlap, review fruit visibility and attachment across 135–225 degrees, inspect the unassigned pixels, and calibrate player-relative scale in Tester. Owner/art approval remains pending.
