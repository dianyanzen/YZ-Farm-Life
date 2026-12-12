---
name: yz-blender-core
description: Use for local Blender 4.5.17 modeling, bpy automation, render, export, or inspection in YZ Farm Life.
---

# YZ Blender Core

Use this skill to run Blender work reproducibly inside YZ Farm Life. It routes to the focused image-to-3D, organic-modeling, vegetation, UV, material, sprite-rendering, visual-QA, optimization and CPU skills as needed.

## Workflow

1. Read the relevant YZ art, fidelity, scale and deployment standards before changing assets. Work in the current isolated branch/Tester Lab; protect source masters.
2. Resolve the validated Blender executable (`C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe`) or verify `BLENDER_PATH`/`PATH`. Record `bpy.app.version_string`; do not silently switch versions.
3. Use headless `--background --python` scripts with explicit input/output paths. Set Cycles `device="CPU"`; use fixed render settings and report JSON/logs. Do not install add-ons, launch an MCP server, or access a paid/cloud service for this pipeline.
4. Check command exit status, artifact timestamps, source hash and image evidence. Keep build stages deterministic and make reruns safe for candidate outputs.

## Acceptance criteria

- Runtime reports Blender 4.5.17 and build/render logs show CPU execution.
- Script failure returns a nonzero result with its log retained; successful file creation alone is not a quality pass.
- Candidate outputs are distinct from the original source and Production paths.
- Each critical modeling, UV/material, render and export gate has named visual or numeric evidence.

## Failure modes and corrections

- **Wrong or missing executable:** resolve the configured path explicitly, run `--version`, then stop if it is not 4.5.17.
- **CUDA/GPU dependency:** force the CPU engine/device and remove GPU-only assumptions; rerun the small headless smoke.
- **File exists but build failed:** verify process exit, log traceback, output hash and Blender re-open before proceeding.
- **5.x-only property/operator:** consult the 4.5 API, guard optional behavior only when semantics remain valid, and test a minimal .blend on 4.5.17.

## Validation

- Run Blender `--background --python-expr "import bpy; print(bpy.app.version_string); print(bpy.context.scene.render.engine)"` and verify the result.
- Run the asset's build, render, geometry/UV, GLB re-import and visual-inspection checks recorded in its manifest.
- Confirm original master SHA-256 is identical before and after processing.

## References

- [YZ art direction](../../../docs/game-dev/ART_DIRECTION.md), [visual identity](../../../docs/game-dev/YZ_VISUAL_IDENTITY_BIBLE.md), [asset fidelity](../../../docs/game-dev/ASSET_FIDELITY_STANDARD.md), [world scale](../../../docs/game-dev/WORLD_SCALE_AND_PROPORTION_STANDARD.md), [deployment policy](../../../docs/DEPLOYMENT_POLICY.md).
- [Blender 4.5 API](https://docs.blender.org/api/4.5/), [4.5 manual](https://docs.blender.org/manual/en/4.5/).
- Workflow: [Technical Artist Workflow](../../../docs/3d/TECHNICAL_ARTIST_WORKFLOW.md); current automation: `tools/asset-worker-v2/`.
