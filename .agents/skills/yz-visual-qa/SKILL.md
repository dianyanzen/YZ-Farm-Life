---
name: yz-visual-qa
description: Use when evaluating or documenting visual, geometric, texture, export, or rotation quality of YZ Farm Life Blender assets.
---

# YZ Visual QA

Use image and mesh evidence together. Keep measured facts (pixel bounds, hashes, counts, timing, UV range) separate from artistic judgments (shape quality, naturalness, identity and lighting). Do not represent automated scores as owner approval.

## 100-point review framework

Score each category from 0 to its cap and cite an inspected view/report:

| Category | Points |
|---|---:|
| Reference identity, palette and detail fidelity | 20 |
| Silhouette and continuity over rotation | 15 |
| Volume, depth and component construction | 15 |
| Organic shape, natural attachment and visual readability | 10 |
| Texture/UV continuity, alpha and shading | 10 |
| Topology, normals and geometry health | 10 |
| Scale, ground pivot and camera registration | 10 |
| Runtime weight and CPU performance | 5 |
| Completeness, traceability and source integrity | 5 |
| **Total** | **100** |

Record reviewer, date, candidate hash, evidence paths, numeric observation, subjective rationale and confidence. A total does not override a critical failure or owner review.

## Workflow

- Review the source at native resolution, all rotation views/contact sheet, wireframe, UVs, texture/alpha, `.blend` scene structure and GLB re-import.
- Log defects with angle, object/component, severity, measured observation and proposed correction.
- Compare source, V2, pre-skill V3 and post-skill V3 with fixed camera/light/scale/output. Mark source-only viewpoints as not comparable to inferred back surfaces.
- Score only inspected evidence. Label automated metrics and AI visual assessment; leave owner-approval status pending unless the owner explicitly reviews it.

## Acceptance criteria

- Every score is evidence-linked; subjective and measured claims are separated.
- Critical issues (panel relief, detached geometry, duplicate silhouette, broken source alpha, lost GLB textures, wrong pivot or unpreserved master) remain open and prevent a candidate recommendation.
- The report states limitations, missing angles, inferred regions, source hash and exact Blender/render settings.
- QA artifacts are saved in Tester Lab with before/after comparisons and annotations.

## Failure modes and corrections

- **Front view hides a defect:** inspect side, rear, underside and all-angle sequence before closing it.
- **Metrics appear good but asset looks wrong:** record both; use the visual finding to open a correction, not to edit the metric threshold.
- **Score based on an unviewed image:** remove unsupported points/claims and inspect the file or mark it not evaluated.
- **Technical pass called approved:** change status to technical pass / art review pending; no production activation follows automatically.

## Validation

- Run `tools/asset-worker-v2/inspect_blend.py`, GLB re-import and output integrity checks.
- Build a comparison/contact sheet and annotated defect log; verify all expected camera angles and source integrity.
- Recheck score sums to 100 and verify each awarded point has an evidence reference and rationale.

## References

- [Asset fidelity](../../../docs/game-dev/ASSET_FIDELITY_STANDARD.md), [ASSET_PRODUCTION_STANDARD](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md), [workflow](../../../docs/3d/TECHNICAL_ARTIST_WORKFLOW.md).
- Official [Mesh API](https://docs.blender.org/api/4.5/bpy.types.Mesh.html), [glTF export API](https://docs.blender.org/api/4.5/bpy.ops.export_scene.html).
- Pilot: `tools/asset-worker-v2/create_v3_visual_audit.py`, `inspect_blend.py`, `diagnose_banana_tree_v3.py`.
