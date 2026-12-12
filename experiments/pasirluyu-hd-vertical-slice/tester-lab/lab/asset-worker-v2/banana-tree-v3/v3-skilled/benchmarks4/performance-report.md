# Banana Tree V3 CPU Performance Report

**Host:** Windows Server 2025, dual Intel Xeon Platinum 8176, 56 physical cores / 112 logical processors, 63.66 GiB RAM. The process reports 56 processors through `.NET Environment.ProcessorCount`, while Kernel32 reports two 56-logical processor groups and two NUMA nodes. **Renderer:** Blender 4.5.17 LTS, headless, Cycles CPU. No CUDA/GPU.

All values below are measured on the skill-guided V3 candidate. Wall time includes process startup and scene load; render time is the Blender render timer. A batch is a separate workload and memory is sampled at process level. Background server activity may affect results.

## Runtime HD thread scaling

Workload: one 1024 x 1024 angle, 64 samples, denoised, transparent RGBA. Each test is a separate Blender process. RSS is the benchmark monitor's process peak; Blender internal and Cycles memory are parsed from Blender logs.

| Configured threads | Blender render seconds | Wall seconds | Process peak RSS MB | Blender internal peak MB | Cycles internal peak MB | Minimum free RAM MB | CPU-equivalent cores |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 4 | 26.8150 | 27.776 | 1242.87 | 237.84 | 126.42 | 9592.5 | 3.87 |
| 8 | 14.2102 | 15.044 | 1245.44 | 237.89 | 126.42 | 9525.2 | 7.00 |
| 16 | 7.8856 | 9.226 | 1248.30 | 237.98 | 126.42 | 9563.9 | 12.79 |
| 32 | 4.5760 | 5.672 | 1158.30 | 238.21 | 126.42 | 10326.0 | 18.50 |
| 56 | 3.3068 | 4.042 | 1256.95 | 238.42 | 126.42 | 9551.2 | 37.69 |
| 112 | 3.1724 | 4.246 | 470.67 | 239.19 | 126.42 | 10342.0 | 34.69 |
| Automatic | 3.1158 | 4.120 | 470.71 | 239.19 | 126.42 | 10374.1 | 33.56 |
| 16 repeat | 7.6513 | 9.390 | 1248.32 | 237.98 | 126.42 | 9547.5 | 12.25 |

The 4-to-16 thread test reduces render time from 26.82 to 7.89 seconds. Moving from 56 to 112 threads only reduces this render by about 4%; automatic selection is similar. These results do not justify assigning all processors to one render. Use 16 threads as the conservative single-process default when other server work needs CPU; permit wider tests only in an approved idle window.

## Eight-angle Runtime HD batch comparison

Workload: eight 1024 x 1024 angles, 64 samples, denoised. The sequential run uses one process with 16 threads. The parallel run uses two Blender processes with eight threads each.

| Strategy | Wall seconds | Sum of process CPU seconds | CPU-equivalent cores | Sampled combined peak RSS MB | Minimum free RAM MB | Output status |
|---|---:|---:|---:|---:|---:|---|
| One process, 16 threads | 62.640 | 936.594 | 14.95 | 1549.55 | 8827.2 | Pass, 8/8 |
| Two processes, 8 threads each | 59.999 | 876.687 | 14.61 | 2713.48 | 8398.5 | Pass, 8/8 |

The two-worker run is 4.2% faster in this sample and uses 1.75 times the sampled combined peak RSS. All eight corresponding RGBA images were byte-for-byte pixel-identical (mean absolute channel difference 0). The timing difference is small and not a multi-run performance claim. Keep one process at 16 threads as the safer default; use two workers only when the measured memory headroom is available.

## Master 4K

Workload: four angles at 4096 x 4096, 128 samples, denoised, transparent RGBA, one process with 16 CPU threads.

| Angle | Render seconds |
|---:|---:|
| 0 | 160.6526 |
| 90 | 139.8468 |
| 180 | 204.2382 |
| 270 | 119.9456 |
| **Total** | **624.6832** |

| Metric | Measured value |
|---|---:|
| Process wall time | 625.600 s (10 min 25.6 s) |
| Process CPU time | 9734.875 s |
| Average CPU-equivalent cores | 15.56 |
| Host logical utilization | 13.89% |
| Process peak RSS | 5516.94 MB |
| Blender internal peak | 1633.02 MB |
| Cycles internal peak | 1216.01 MB |
| Minimum system free RAM | 5342.6 MB |
| Outputs | 4/4, all 4096 x 4096, denoised, CPU |

Peak process RSS is materially higher than Blender's internal memory log; both are reported. Minimum free RAM was about 5.22 GiB during this run. Do not schedule Master 4K alongside parallel renders. The pilot supports a single 16-thread process as the default, but does not establish a safe concurrency limit for unrelated server workloads. Recheck available memory and current server load before running 4K production work; run it in a quieter window if other services need the measured headroom.

## Reproduction

Run from the repository root with the installed Blender 4.5.17 executable:

```powershell
.\tools\asset-worker-v2\benchmark_v3_cpu.ps1 -Mode scaling -Profile runtime-hd -OutputRoot experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree-v3\v3-skilled\benchmarks4
.\tools\asset-worker-v2\benchmark_v3_cpu.ps1 -Mode batch -Profile runtime-hd -ParallelWorkers 2 -WorkerThreads 8 -OutputRoot experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree-v3\v3-skilled\benchmarks4
.\tools\asset-worker-v2\benchmark_v3_cpu.ps1 -Mode master -Profile master-4k -OutputRoot experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree-v3\v3-skilled\benchmarks4
```

Raw JSON reports: `scaling-runtime-hd-report.json`, `batch-runtime-hd-report.json`, `batch-quality-comparison.json`, and `master-master-4k-report.json`.
