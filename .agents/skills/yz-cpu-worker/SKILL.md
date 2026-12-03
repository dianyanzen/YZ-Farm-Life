---
name: yz-cpu-worker
description: CPU-only Windows Server 7 asset production, isolated toolchain, resource guardrails and fallback. Use for local rendering, rigging, image QA and dependency changes.
---

# CPU-only worker

Owner reports no accessible GPU workstation. Do not require CUDA, GPU drivers, a laptop, or cloud AI. Use the existing verified NumPy/SciPy/Numba/Pillow worker as fallback; never upgrade it merely to install optional tools.

## Initial operating policy
- One heavy job at a time, target eight rendering threads maximum, BelowNormal for Blender; avoid simultaneous Docker release/build and rendering. Free RAM preflight >= 12 GiB for this bootstrap. This is a threshold, not a hard resource reservation; measure load before increasing concurrency.
- Preserve existing services and credentials. No administrator requirement, global PATH modification, driver installation, service changes, or automatic deploy.
- `tools/cpu-worker/setup.ps1 -Base <external-project-parent>` creates a new uniquely named setup directory and separate image QA venv. `-SkipBlender` is a supported CPU-only fallback.
- Image QA bootstrap pins top-level numpy 2.2.6, opencv-python-headless 4.12.0.88 and scikit-image 0.25.2; resolves binary wheels from PyPI and records pip freeze locally. This is not a complete hash-locked dependency set or security clearance. No changes to existing venv.
- Blender 5.2.4 portable is a pilot; download official zip and matching SHA256 listing, verify before extraction, run a 64x64 transparent Cycles CPU render with factory settings and no autoexec, validate PNG via OpenCV. A missing graphics driver may still block native startup. Do not attempt driver changes automatically. Third-party add-ons are not installed by this bootstrap.
- Keep hardware inventory, local paths and raw logs local. Existing Auto QA Evidence profiles remain unchanged. Toolchain bootstrap is not asset approval. Future source-backed evidence profile may publish only allowlisted capability statuses.
- Next after passing: validate GLB, inspect joint trajectories and actual foot contact; preserve genuine airborne movement, fixed ground origin, source artwork and individual outputs. Do not weaken motion gate merely to pass. Rigify/retarget installation needs version/license and native compatibility check.
- Test native Windows execution before calling this operational. If Blender blocked, proceed with existing software renderer and Python analysis.

## CPU contact diagnostic
- Owner reported successful image QA installation and functional tests: OpenCV Headless 4.12.0, scikit-image 0.25.2, NumPy 2.2.6. Blender returned BLOCKED; the original installer did not preserve its exception, so GPU incompatibility is NOT established. Do not reinstall successful dependencies solely to repeat the Blender probe. New installer records stage and local-only exception; no credentials or raw logs published.
- Use `node scripts/qa/auto-evidence.mjs a01-contact <external-project-parent>` from a clean pinned checkout. This uses existing YZ-Asset-Worker-Venv and reads only the pinned A01 GLB. It samples 8 Idle, 12 Walking and 12 Running poses using the same skinning convention as render_v02. Reports mesh lower bound, hip lift and optional foot-weight-group lower bounds relative to a common idle ground plane, normalized to idle height in thousandths. Foot group names are heuristic; zero matching vertices means unavailable, not zero clearance.
- Idle-plane bands ±5/1000 are descriptive diagnostics only, not an approved contact standard. Compare Running sampled phases 02 and 08 to blocked six-phase output slots 01 and 04. Actual contact, sliding, shoe sole geometry, rig behavior and phase mapping still require validation; preserve real flight phases and do not change the strict validator or runtime files in this step.
- Auto Evidence publishes only fixed public source hash, phase identifiers, bounded numeric diagnostics and controlled statuses. Native evidence on 3 December confirms the diagnostic ran successfully: see AGENTS.md and evidence commit `4dddf72097030368ca63dc7d77bb1f60389b9b7b` (source `2716602`). The subsequent contact recovery validated 128 PNGs and 12 review samples; neither result establishes approved motion or release readiness. A PASS means diagnostic computation succeeded, not motion or release approval.
