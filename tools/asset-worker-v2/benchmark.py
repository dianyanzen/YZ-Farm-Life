#!/usr/bin/env python3
"""Measure Blender CPU, RAM, thread scaling, denoising, and the three quality tiers."""
from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from pathlib import Path

import psutil


ROOT = Path(__file__).resolve().parents[2]
BLENDER = Path(r"C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe")
ASSET_DIR = ROOT / "experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree"
BLEND = ASSET_DIR / "banana-tree-v2-master.blend"
RENDER_SCRIPT = ROOT / "tools/asset-worker-v2/render_profile.py"
BENCH_DIR = ASSET_DIR / "benchmarks"


TRIALS = [
    {"id": "preview-front-512-t4", "profile": "preview", "angleDeg": 0, "threads": 4, "denoise": "off", "sourceFrontOnly": True},
    {"id": "preview-scale-512-t1", "profile": "preview", "angleDeg": 180, "threads": 1, "denoise": "off"},
    {"id": "preview-scale-512-t2", "profile": "preview", "angleDeg": 180, "threads": 2, "denoise": "off"},
    {"id": "preview-scale-512-t4", "profile": "preview", "angleDeg": 180, "threads": 4, "denoise": "off"},
    {"id": "preview-scale-512-t8", "profile": "preview", "angleDeg": 180, "threads": 8, "denoise": "off"},
    {"id": "preview-scale-512-t16", "profile": "preview", "angleDeg": 180, "threads": 16, "denoise": "off"},
    {"id": "preview-scale-512-t28", "profile": "preview", "angleDeg": 180, "threads": 28, "denoise": "off"},
    {"id": "preview-denoise-512-t4-on", "profile": "preview", "angleDeg": 180, "threads": 4, "denoise": "on"},
    {"id": "master-4k-4096-t28-denoise-on", "profile": "master-4k", "angleDeg": 0, "threads": 28, "denoise": "on", "sourceFrontOnly": True},
]


def run_trial(trial: dict) -> dict:
    if trial["id"] == "preview-front-512-t4":
        trial_dir = ASSET_DIR / "renders/preview"
    elif trial["profile"] == "master-4k":
        trial_dir = ASSET_DIR / "renders/master-4k"
    else:
        trial_dir = BENCH_DIR / "render-output" / trial["id"]
    trial_dir.mkdir(parents=True, exist_ok=True)
    cmd = [
        str(BLENDER), "--background", str(BLEND), "--python", str(RENDER_SCRIPT), "--",
        "--profile", trial["profile"], "--angles", str(trial.get("angleDeg", 0)), "--output-dir", str(trial_dir),
        "--threads", str(trial["threads"]), "--denoise", trial["denoise"],
    ]
    if trial.get("sourceFrontOnly"):
        cmd.append("--source-front-only")
    log_path = trial_dir / "blender.log"
    started = time.perf_counter()
    process = subprocess.Popen(
        cmd,
        cwd=ROOT,
        stdout=log_path.open("w", encoding="utf-8"),
        stderr=subprocess.STDOUT,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    child = psutil.Process(process.pid)
    peak_rss = 0
    cpu_start = child.cpu_times()
    child_create_time = child.create_time()
    last_cpu_seconds = 0.0
    while process.poll() is None:
        try:
            if not child.is_running() or child.create_time() != child_create_time:
                break
            peak_rss = max(peak_rss, child.memory_info().rss)
            current_cpu = child.cpu_times()
            last_cpu_seconds = max(
                last_cpu_seconds,
                current_cpu.user + current_cpu.system - cpu_start.user - cpu_start.system,
            )
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass
        time.sleep(0.1)
    exit_code = process.wait()
    elapsed = time.perf_counter() - started
    cpu_seconds = max(0.0, last_cpu_seconds)
    average_cpu_cores = cpu_seconds / elapsed if elapsed else 0.0
    cpu_metric_valid = average_cpu_cores <= max(1.5, trial["threads"] * 1.5)
    if exit_code != 0:
        raise RuntimeError(f"Blender trial {trial['id']} failed; inspect {log_path}")
    profile_result = json.loads((trial_dir / "profile-run.json").read_text(encoding="utf-8"))
    render = profile_result["renders"][0]
    return {
        **trial,
        "resolution": profile_result["resolution"],
        "samples": profile_result["samples"],
        "device": profile_result["device"],
        "blenderVersion": profile_result["blenderVersion"],
        "renderSeconds": render["seconds"],
        "processWallSeconds": round(elapsed, 4),
        "processCpuSeconds": round(cpu_seconds, 4) if cpu_metric_valid else None,
        "averageCpuCoreEquivalent": round(average_cpu_cores, 3) if cpu_metric_valid else None,
        "cpuMetricValid": cpu_metric_valid,
        "peakRssBytes": peak_rss,
        "peakRssMiB": round(peak_rss / (1024 * 1024), 2),
        "outputPng": str((trial_dir / render["path"]).relative_to(ROOT)).replace("\\", "/"),
        "log": str(log_path.relative_to(ROOT)).replace("\\", "/"),
        "exitCode": exit_code,
    }


def main() -> None:
    if not BLENDER.is_file():
        raise FileNotFoundError(f"Blender not found: {BLENDER}")
    if not BLEND.is_file():
        raise FileNotFoundError(f"Master blend not found: {BLEND}")
    BENCH_DIR.mkdir(parents=True, exist_ok=True)
    results = []
    for trial in TRIALS:
        result = run_trial(trial)
        results.append(result)
        print(
            f"{trial['id']}: render={result['renderSeconds']:.3f}s, "
            f"wall={result['processWallSeconds']:.3f}s, peakRAM={result['peakRssMiB']:.1f}MiB"
        )

    thread_trials = [
        row for row in results
        if row["profile"] == "preview" and row.get("angleDeg") == 180 and row["denoise"] == "off"
    ]
    machine = {
        "platform": sys.platform,
        "processor": os.environ.get("PROCESSOR_IDENTIFIER", "unknown"),
        "physicalCpuCores": psutil.cpu_count(logical=False),
        "logicalCpuCores": psutil.cpu_count(logical=True),
        "totalRamBytes": psutil.virtual_memory().total,
        "blenderExecutable": str(BLENDER),
        "blenderVersion": results[0]["blenderVersion"],
        "processing": {"device": "CPU", "cuda": False, "externalAI": False},
    }
    summary = {
        "schemaVersion": 1,
        "title": "YZ Asset Worker V2 real-asset CPU benchmark",
        "assetId": "PSL02-BANANA-01",
        "machine": machine,
        "threadScaling": thread_trials,
        "trials": results,
        "notes": [
            "All trials rendered the actual Banana Tree V2 BLEND with Cycles CPU.",
            "Thread scaling uses the same volumetric 180-degree view at 512x512, 32 samples, denoising off; only thread count changes.",
            "Denoising comparison uses the same 512x512 volumetric view and 4 threads, on versus off.",
        "Master tier uses 4096x4096, 128 samples, denoising on, with 28 physical-core threads.",
            "Peak RAM is sampled process RSS and may miss sub-100ms peaks.",
        ],
    }
    output = BENCH_DIR / "benchmark.json"
    output.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print(f"BENCHMARK_RESULT {output}")


if __name__ == "__main__":
    main()
