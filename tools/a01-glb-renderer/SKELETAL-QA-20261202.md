# A01 v0.3 — skeletal diagnostics, 2 December 2026

Status: DIAGNOSTIC_ONLY. No runtime approval or deployment. Baselines render.py, render_v02.py and all existing PNGs are unchanged.

## Execution
Tested exact Git blob fda2be7b3cd30853efbf0936bce158a5f09549c3 (commit 50daef234e3a1344c7a5caf99484d243e3fcece6) in ChatGPT container with the SHA256-locked A01 GLB and v0.2 default 2x output. Source, all 384 PNG SHA256 and alpha bounds verified against render manifest SHA256 de76bd2837dc7fdf4c09101c179070a834220d9c9db0b71ce685093d5535fac0. 32 sampled skeletal poses, each projected to 12 views. 384 distinct frame records and all projected ankle, toe, wrist and hand centroid landmarks inside 512x512 canvas. Second run diagnostic JSON byte-identical. Negative checks: wrong GLB and incorrect manifest PNG hash rejected. Actual environment versions numpy 2.3.5, scipy 1.17.0, Pillow 12.3.0. Server 7 v0.2/v0.3 NOT RUN.

Usage (existing venv):
```powershell
python tools/a01-glb-renderer/skeletal_qa.py <source.glb> <v02-output-directory> <new-report.json>
```
Output path must not already exist. Report is separate from image manifest and PNGs, no source edits. Scale from median horizontal idle visible height at alpha >50: 29/386 = 0.07512953367875648 logical px per texture px; provisional 16.855814580526747 logical px per model world unit. No runtime scaling changes.

## Measured findings

Foot mesh region uses >=50% combined influence of foot and toe bones. Per-side minimum and 5th percentile heights, relative to the minimum idle mesh ground plane, expressed in provisional logical px. 0.35 px absolute p05 threshold is a diagnostic hypothesis, not an approved contact gate.

| Clip | Foot samples | Min-vertex height range | p05 height range | p05 within 0.35 | p05 within 0.5 | p05 within 1.0 |
| --- | ---: | --- | --- | ---: | ---: | ---: |
| Idle_9 | 16 | 0–0.1117 | 0.0775–0.1643 | 16 | 16 | 16 |
| Walking | 24 | 0.4598–2.3847 | 0.5483–2.6089 | 0 | 0 | 14 |
| Running | 24 | 0.2160–12.3791 | 0.3616–12.7171 | 0 | 1 | 6 |

Idle has 14 consecutive near-ground toe samples (non-wrapped), max in-place toe displacement 0.3761 logical px. Walking/Running no qualifying consecutive samples at 0.35 threshold: cannot claim sliding pass. Running has natural swing/flight; never flatten every pose to ground. Walking height suggests possible ground offset between clips; verify support phases at higher sampling density and calibrate clip offset from reliable sole geometry. Do not normalize every frame. Horizontal hip translation is removed in v0.2, including possible natural sway; actual runtime movement, support-phase sliding and loop boundary require separate testing. No source motion change performed.

Hands: wrist joint, hand-weighted vertex centroid proxy, local axes projected onto screen, centroid depth. No finger joints in A01 rig; centroid is not a grip socket or guarantee of correct attachment/occlusion. Require per-prop grip offsets, independent atomic item PNG, body/prop layering and gameplay event synchronization; preserve generic EAT/DRINK contract.

## Next work and gates
First run v0.2 and diagnostics on Server 7 and compare numeric tolerances, then validate support phases, candidate clip ground offset and gameplay speed with fixed camera and world scale. Owner must approve perspective and fidelity before promotion. No new animation clips, IK, grip correction, final runtime manifest, importer repair, Animation Studio, full QA, merge, or deployment in this change. Existing Tester only after public-asset licensing and scoped gate; no new URL. Official full gates remain mandatory.
