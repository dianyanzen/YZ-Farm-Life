# Server 7 Capability Audit

Audit date: 2026-12-12. Host identity returned by Windows: `server-7`. This is a local snapshot, not proof of future availability.

## Verified host and tools

| Area | Measured value | Evidence / qualification |
|---|---|---|
| System | HPE ProLiant DL560 Gen10, Windows Server 2025 Standard Evaluation, build 26100 | `Get-CimInstance` snapshot |
| CPU | 2 × Intel Xeon Platinum 8176; 56 physical cores, 112 logical processors | Windows processor topology API; two processor groups, 56 logical processors each |
| RAM | 68,350,000,000 bytes, approximately 63.66 GiB installed | Windows OS memory snapshot |
| Blender | Portable Blender 4.5.17 LTS, build `2f5ec98689b8` | Executable `C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe`; headless CPU Cycles render completed on actual Banana Tree V3.1 |
| Python | CPython 3.12.10 at `C:\Program Files\Python312\python.exe` | Dedicated `.venv` created under `tools/asset-worker-v2`; Blender-bundled Python was not modified |
| Node/npm | Node 24.22.1 / npm 12.2.3 | Local, version-pinned CLI workspace |
| FFmpeg | FFmpeg 9.1 Gyan full build; GPL and version-3 flags enabled | Present on PATH; this binary is not bundled or redistributed by this project |
| GPU | No dedicated GPU dependency | Cycles explicitly selected CPU in the actual pilot render results |

## Current resource evidence

During the final render queue, a sampled snapshot showed 18,021 MiB system-available RAM, NUMA node 0 at 12,133 MiB and node 1 at 5,887 MiB, and 8.54% total CPU. These values are time-sensitive. Oracle, SQL Developer/Java, and other services were present; no service was stopped or reconfigured. The four-view 4K queue reduced its thread allocation from 16 to 8 under host load and completed without service termination.

The queue's initial resource gates are configured at 14 GiB available system RAM and 3.5 GiB available per NUMA node, with hard floors of 10 GiB and 2.5 GiB. These are conservative pilot thresholds, not a claim that every workload is safe at those levels. The four-view 4K result is complete and recorded in `CPU_NUMA_BENCHMARK.json` and the candidate QA folder.

## Repository and skill audit boundary

The project checkout is on branch `codex/asset-worker-v2-cpu-20261211`. Existing changes were already present and remain uncommitted; this work preserves them. Fifteen project-scoped Blender skills exist under `.agents/skills/yz-*`; coverage and evidence are itemized in [BLENDER_SKILL_COVERAGE.md](BLENDER_SKILL_COVERAGE.md). A skill file is guidance, not evidence that the described production capability has passed on an asset.

## Blockers and limitations

- The actual Banana V3.1 Runtime HD sweep includes 16, 24, 32, 48, 56, 64, 96 and 112 threads plus a repeated 16-thread trial. Render outputs, result JSON and Blender logs exist; redirected PowerShell runs reported null process exit codes, so the document marks OS exit-code status as unavailable instead of a process PASS.
- A same-workload comparison measured one 16-thread worker against two concurrent 8-thread workers. Two workers were about 2.6% faster in wall time but used about 76% more combined peak process RSS; retain one worker as the conservative profile.
- Windows exposes processor groups and NUMA nodes, but current records do not establish stable thread-to-node affinity, NUMA locality or long-run stability. The sweep is a short single-render sample, not a sustained capacity test.
- PyMeshLab and KTX Software are not installed. Their use is optional pending need and license/security review.
- The actual in-game scene camera is 2D Phaser. The 25-degree orthographic Blender camera is a controlled comparison rig, not a measured runtime camera.
- Generalization to other asset families and runtime game-scene placement remains pending; see the pilot matrix.
