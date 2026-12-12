---
name: yz-blender-cpu-optimization
description: Use when benchmarking headless Blender renders or setting CPU thread and batch concurrency on the YZ Windows dual-Xeon worker.
---

# YZ Blender CPU Optimization

Use the validated dual Xeon Platinum 8176 host with CPU-only Cycles. Benchmark one representative asset and identical camera, sample count, denoising, resolution and output quality before choosing a worker configuration.

## Workflow

- Record Windows build, Blender version, physical/logical CPU counts, processor groups, NUMA nodes, free/available RAM and other server load before the run.
- Render the same representative frame with 4, 8, 16, 32, 56 and maximum available threads (112 logical threads on the validated host); repeat the fastest candidate to check variance.
- Compare sequential single-process frames with parallel batch workers only when available memory can support every process plus other server workloads. Include cold startup and denoise cost.
- Capture wall time, sampled CPU utilization, process peak RSS, Blender/Cycles internal memory when available and output-quality/hash comparison. Never infer performance from thread count alone.
- Pick production concurrency from measured throughput and headroom; stop if host memory pressure or other server work rises materially.

## Acceptance criteria

- Every thread run uses the same model, frame, profile, Blender executable and deterministic settings.
- Report includes wall time, CPU utilization, peak RSS, internal memory or an explicit unavailable reason, repeated-run variance and image/alpha quality.
- Sequential vs parallel comparison includes total batch throughput and combined peak memory.
- Production job runs CPU-only and keeps measured system headroom; chosen thread/concurrency setting is written to the profile manifest.

## Failure modes and corrections

- **More threads do not improve wall time:** check processor group/NUMA behavior and memory-bandwidth saturation; choose the measured plateau.
- **Parallel jobs slow all workloads or exhaust RAM:** reduce worker count, render sequentially, rerun headroom check and record the limit.
- **Cycles denoise changes visual quality or memory:** benchmark denoising separately and compare the same image regions at native resolution.
- **CPU percentage exceeds 100% in Windows:** normalize process CPU time by elapsed wall time and logical CPU count; state the denominator.

## Validation

- Store per-run logs, JSON results, Windows topology snapshot and representative output PNGs.
- Repeat the selected workload and report median/range; verify outputs are visually equivalent at the agreed preview settings.
- Recheck available RAM and concurrent workload before each Master 4K or multi-process batch.

## References

- [Blender RenderSettings API](https://docs.blender.org/api/4.5/bpy.types.RenderSettings.html), [Cycles manual](https://docs.blender.org/manual/en/4.5/render/cycles/).
- [Asset production standard](../../../docs/3d/ASSET_PRODUCTION_STANDARD.md), [compatibility matrix](../../../docs/3d/BLENDER_COMPATIBILITY_MATRIX.md).
- Pilot runner: `tools/asset-worker-v2/render_banana_tree_v3.py`; benchmark evidence belongs with `banana-tree-v3/qa/`.
