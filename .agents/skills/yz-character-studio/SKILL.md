---
name: yz-character-studio
description: Produce or revise professional rigged YZ Farm Life characters and 2D sprite animations using Blender. Use for A01, NPCs, anatomy, modeling, retopology, UV, materials, modular clothing, rigging, motion, sprite baking, or character asset QA.
---

# YZ Character Studio v1.0 (experimental)

## Operating contract
- Read repository AGENTS.md, asset contracts, current manifests and approved references before editing. Existing project contracts take precedence. Report conflicts; do not silently change standards.
- Work non-destructively in a dedicated experimental workspace or branch. Never replace approved art, relax QA, fabricate evidence, or promote unapproved runtime assets. Docker QA is permitted for candidates; Vercel requires existing release gates and authorization. No runtime or deployment in this experiment.
- Use actual Blender and save editable .blend files. A proxy renderer, GLB, successful syntax check, or screenshot alone is not evidence of Blender rigging/animation PASS.
- Pin Blender/add-on versions; verify availability, licenses and compatibility. Prefer free/local workflows. Do not install unreviewed scripts or expose Blender MCP sockets publicly.
- Record inputs, output paths, hashes, versions, commands, tests and blockers. Use PASS / FAIL / BLOCKED / NOT_RUN / REVIEW_REQUIRED; never promote unreviewed artwork.

## Workflow
Read references/pipeline.md for gates, references/tools.md for tooling, and references/qa-template.md for evidence.
1. Reference audit: front/back/left/right/portrait; lock proportions, asymmetries, palette, accessories and camera conventions. Resolve contradictions explicitly.
2. Blockout: anatomically sound base mesh (MPFB optional). Align reference cameras and compare silhouettes. Existing projected A01 mesh is reference only unless topology and deformation prove adequate.
3. Sculpt: refine head, hair, silhouette, hands, boots and clothing folds. Save sculpt and four/eight-view turntable.
4. Retopology: design deformation loops and inspect wireframes. Automated retopo is only a starting point.
5. Modular assembly: separate garments, hair, boots, bag, straps, accessories; maintain compatible skeleton and fit.
6. UV/materials: unwrap, paint stylized palette, inspect seams and camera-independent consistency.
7. Rig: save editable metarig and generated rig; weight paint and add IK, FK, stable foot controls and prop sockets. Test neutral and extreme poses; iterate topology and weights.
8. Deformation: test shoulders, elbows, knees, wrists, hips, crouch, sit and sleep. Add corrective shapes. Inspect collisions, distortion and asymmetry.
9. Animation: author reusable actions; start with one walking loop. Compare contact/down/passing/up, foot trajectory, opposing arm swing, weight transfer, secondary motion and seam continuity. Retarget only after rig validation. Inspect playback.
10. Sprite baking: fixed orthographic cameras, stable lighting and transparent background. Compare at actual game zoom. Use one scale and consistent pivot; preserve asymmetrical equipment; no arbitrary flip. Follow existing canvas, anchor, timing and manifest contracts for runtime candidates.
11. QA/integration: validate bytes, filenames, dimensions, alpha, clipping, anchors, direction, pose, timing, playback, identity and engine compatibility. Run existing tests. Only promote after mandatory approvals and release gates.

## Initial A01 experiment
First prove a reference-faithful neutral model and one 4-direction walking cycle. Use 24 fps authoring as a proposed default and compare runtime samples rather than changing existing frame counts. Catalog baseline is 24x32 and anchor [12,30]; confirm current contracts. Compare 48x64 and 96x128 only as experimental variants. Do not migrate other A01 animations or NPCs until prototype passes review. A01 production rules require individual PNG artwork and owner visual approval; spritesheets and atlases are prohibited, including review; use individual files and individual animation playback. Existing Issue #10 remains independent. A technical fixture is not A01 artwork.

## Completion
Return artifacts, commands, visual evidence, stage-by-stage status and explicit blockers. Do not report production-ready unless mandatory gates actually passed.
