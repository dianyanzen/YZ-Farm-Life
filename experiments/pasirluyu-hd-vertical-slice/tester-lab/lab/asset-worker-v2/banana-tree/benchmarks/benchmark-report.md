# YZ Asset Worker V2 — CPU performance benchmark

Benchmarked on the real Banana Tree V2 scene with Blender Cycles CPU. Render times are measured inside Blender; process wall time includes Blender startup and PNG output. RAM columns show sampled process RSS and the highest Blender memory value reported in its render log; they measure different layers of memory accounting.

Machine: `Intel64 Family 6 Model 85 Stepping 4, GenuineIntel`; 56 physical cores / 112 logical processors; 63.7 GiB RAM; Blender 4.5.17 LTS.

## Preview thread scaling

Same 512×512, 32-sample, denoise-off volumetric view at 180°; only thread count changes.

| Threads | Render | Avg CPU cores* | Process RSS peak | Blender log peak |
|---:|---:|---:|---:|---:|
| 1 | 86.514s | n/a | 263.8 MiB | 45.18 MiB |
| 2 | 10.308s | 1.91 | 253.8 MiB | 45.19 MiB |
| 4 | 5.287s | 3.506 | 254.2 MiB | 45.21 MiB |
| 8 | 2.807s | 6.264 | 260.1 MiB | 45.26 MiB |
| 16 | 1.608s | 10.114 | 260.4 MiB | 45.36 MiB |
| 28 | 0.988s | 13.844 | 267.0 MiB | 45.45 MiB |

## Denoising and master tier

*Average CPU cores is process CPU time divided by wall time. An implausible Windows sample is marked `n/a` and is not used for timing comparisons.
The isolated 1-thread repeat was 77.731s versus 86.514s initially (10.2% difference). Thread scaling is non-linear on this host; use the recorded render times instead of extrapolating a parallel efficiency curve.
Preview denoising at 4 threads: 5.287s off → 6.728s on; sampled process peak RSS 254.2 → 514.2 MiB.
Master 4096×4096, 128 samples, denoising on, 28 threads: 96.409s render, 97.353s process wall time, 5231.6 MiB sampled RSS, 1615.33 MiB Blender-log peak.

## Runtime HD

The eight 1024×1024/64-sample denoised views took 217.238s in total (27.155s average per angle) at 4 threads.

Peak process RSS is sampled every 100 ms and can include allocations not reflected in Cycles' own log. Blender log peak is parsed separately; both are reported without converting one into the other.
