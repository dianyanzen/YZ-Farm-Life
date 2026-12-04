# A01 GLB animation experiments — 2026-12-02

Status: EXPERIMENTAL_CANDIDATE, not approved runtime. No deployment.

Source GLB: `game-assets/candidates/characters/A01-v2/rigged-3d/20261202/yanzen-master-v2-rigged.glb`
SHA-256: `f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53`.

## v0.1 baseline

128 candidate PNGs and manifest committed by Server 7 in `755f90d16376fe8c0698d60b5b2a210419dbea33`, under `game-assets/candidates/characters/A01-v2/hd-2d/20261202`. Import: 128/128 SHA256 and manifest PASS. User-supplied Server 7 logs: first render 8.7764046 seconds; two separate executions 128/128 exact file and pixel matches. Against imported reference, 125/128 exact pixel matches, 4 pixels total with maximum channel delta 1 and zero alpha changes. No need to replace reference files solely for that discrepancy.

`render.py` remains the historical worker baseline. The old `import_assets.py` directory-rename importer is retired; use `import_assets_v2.py` with an explicit source archive and destination. The resume-safe replacement passed the recorded Server 7 verification in [IMPORT-V2-QA-20261202.md](IMPORT-V2-QA-20261202.md). The old implementation remains recoverable from commit `09b70626cffe28fb422978bfc8909fe24b19f341`. Retain the original locked ZIP for provenance and reproducibility.

## v0.2 camera comparison

`render_v02.py` added in `4da3bfcb11980dbf55c6ff647a4d1c9342cf7a80` (tested Git blob `df7ce1b7cbaf7a37fdef4e6f6c52f550a93161be`).

```powershell
python tools/a01-glb-renderer/render_v02.py <source.glb> <new-output-folder> --supersample 2
```

Use the existing Python virtual environment and a new empty/nonexistent output path outside the repository. Source hash is locked to A01. Output: camera-00, camera-15, camera-25; each contains 32 Idle, 48 Walking, 48 Running individual RGBA PNGs; 384 in total, plus a manifest. The common world origin is the first idle hip's horizontal position and minimum idle ground height. Horizontal hip motion is removed; vertical motion is preserved. Candidate anchor (256,448) and a single orthographic scale fitted across all poses/cameras are recorded. This is a comparison calibration, not the legacy 29px body/20px world tile runtime contract. No per-frame rescaling, cropping, mirroring, atlas or spritesheet. Optional 1x or 2x supersampling; default 2x raster at 1024 then premultiplied-alpha BOX reduction to 512. Texture and simplified lighting remain model-specific; not a general glTF/PBR implementation.

### Executed QA in ChatGPT container

Exact Git blob above copied and compiled; source GLB SHA256 matched. Full default 2x run succeeded: 128 per elevation, 384 total. Independent verification: correct exact filename set, 384 unique SHA256, every hash and alpha bounds match manifest, all 512x512 RGBA, alpha extrema 0/255 and intermediate alpha on every frame, minimum visible margin 29 px. Shared scale 224.35670441666636 px per model world unit. 36 review-only GIF previews generated separately. Three same-pose front samples visually inspected: 0/15/25 degrees; 15 degrees provisional preference, pending environment comparison and owner approval. No PNG candidate output from v0.2 committed to repository in this work; no runtime activation.

### Remaining gates

Server 7 v0.2 repeatability/benchmark NOT RUN; full visual review of all v0.2 sequences, foot contact/sliding, transition, lighting, direction/fidelity against Character Bible, license/provenance and actual Pasirluyu scale/collision/mobile Canvas/Phaser gameplay NOT RUN. Ground anchor is not yet a foot-contact solver. No new animation clips generated; source has only Idle_9, Walking, Running. Running hand pose needs source animation refinement. No approval, merge or deployment. Tester only on the existing Tester /lab, static/client-only and with permitted public assets after scoped QA.
