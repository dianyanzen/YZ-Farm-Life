#!/usr/bin/env python3
"""Local, resource-aware Blender queue for the YZ Asset Worker.

The queue only starts and cancels Blender processes it created. It never
terminates unrelated services. Thread allocation is selected at job start;
Blender's internal thread count is not changed while a render is running.
"""
from __future__ import annotations

import argparse
import csv
import ctypes
import hashlib
import json
import os
import re
import signal
import subprocess
import sys
import threading
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

import psutil


ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CONFIG = Path(__file__).with_name("resource_scheduler_config.json")
DEFAULT_QUEUE = Path(__file__).with_name("render_queue.json")


class MEMORYSTATUSEX(ctypes.Structure):
    _fields_ = [
        ("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
        ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
        ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
        ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
        ("ullAvailExtendedVirtual", ctypes.c_ulonglong),
    ]


class GROUP_AFFINITY(ctypes.Structure):
    _fields_ = [("Mask", ctypes.c_size_t), ("Group", ctypes.c_ushort), ("Reserved", ctypes.c_ushort * 3)]


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def atomic_json(path: Path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    temp.replace(path)


def read_json(path: Path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def windows_memory():
    if os.name != "nt":
        vm = psutil.virtual_memory()
        swap = psutil.swap_memory()
        return {
            "availableBytes": vm.available,
            "committedBytes": None,
            "commitLimitBytes": None,
            "commitAvailableBytes": None,
            "memoryLoadPercent": vm.percent,
            "pagingInBytesSinceBoot": getattr(swap, "sin", None),
            "pagingOutBytesSinceBoot": getattr(swap, "sout", None),
        }
    status = MEMORYSTATUSEX()
    status.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
    if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status)):
        raise ctypes.WinError()
    swap = psutil.swap_memory()
    node_memory = []
    try:
        kernel = ctypes.windll.kernel32
        highest = ctypes.c_ulong()
        if kernel.GetNumaHighestNodeNumber(ctypes.byref(highest)):
            for node in range(highest.value + 1):
                available = ctypes.c_ulonglong()
                affinity = GROUP_AFFINITY()
                ok_mem = kernel.GetNumaAvailableMemoryNode(ctypes.c_ubyte(node), ctypes.byref(available))
                ok_affinity = kernel.GetNumaNodeProcessorMaskEx(ctypes.c_ulong(node), ctypes.byref(affinity))
                node_memory.append({
                    "node": node,
                    "freePagesBytes": int(available.value) if ok_mem else None,
                    "processorGroup": int(affinity.Group) if ok_affinity else None,
                    "processorMaskHex": format(int(affinity.Mask), "X") if ok_affinity else None,
                })
    except (AttributeError, OSError):
        node_memory = []
    return {
        "availableBytes": int(status.ullAvailPhys),
        "committedBytes": int(status.ullTotalPageFile - status.ullAvailPageFile),
        "commitLimitBytes": int(status.ullTotalPageFile),
        "commitAvailableBytes": int(status.ullAvailPageFile),
        "memoryLoadPercent": int(status.dwMemoryLoad),
        "numaNodes": node_memory,
        "pagingInBytesSinceBoot": int(getattr(swap, "sin", 0)),
        "pagingOutBytesSinceBoot": int(getattr(swap, "sout", 0)),
    }


def service_cpu_snapshot(names):
    wanted = {name.casefold() for name in names}
    found = {}
    for proc in psutil.process_iter(["pid", "name"]):
        try:
            name = (proc.info.get("name") or "").casefold()
            if name in wanted:
                proc.cpu_percent(None)
                found.setdefault(name, []).append({"pid": proc.info["pid"], "process": proc})
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
    time.sleep(0.25)
    result = {}
    for name, processes in found.items():
        values = []
        for item in processes:
            try:
                values.append({"pid": item["pid"], "cpuPercentOfOneLogicalProcessor": item["process"].cpu_percent(None)})
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass
        result[name] = values
    return result


def windows_counter_snapshot(numa_node_count=0):
    if os.name != "nt":
        return {}
    counters = [
        r"\Memory\Pages Input/sec",
        r"\Memory\Page Reads/sec",
        r"\Memory\Page Writes/sec",
        r"\Memory\% Committed Bytes In Use",
        r"\Paging File(_Total)\% Usage",
    ]
    counters.extend(rf"\NUMA Node Memory({node})\Available MBytes" for node in range(int(numa_node_count)))
    try:
        result = subprocess.run(["typeperf", *counters, "-sc", "1", "-si", "1"], check=False, capture_output=True, text=True, timeout=8)
        lines = [line for line in result.stdout.splitlines() if line.startswith('"')]
        rows = list(csv.reader(lines))
        if len(rows) < 2:
            return {"counterError": (result.stderr or result.stdout)[-500:]}
        names, values = rows[0][1:], rows[-1][1:]
        output = {}
        numa_available = {}
        for name, raw in zip(names, values):
            label = name.casefold()
            value = float(raw)
            if "pages input/sec" in label:
                output["pagesInputPerSecond"] = value
            elif "page reads/sec" in label:
                output["pageReadsPerSecond"] = value
            elif "page writes/sec" in label:
                output["pageWritesPerSecond"] = value
            elif "% committed bytes in use" in label:
                output["committedPercent"] = value
            elif "paging file(_total)\\% usage" in label:
                output["pageFileUsagePercent"] = value
            else:
                match = re.search(r"numa node memory\((\d+)\)\\available mbytes", label)
                if match:
                    numa_available[match.group(1)] = value
        output["numaAvailableMB"] = numa_available
        return output
    except (OSError, subprocess.TimeoutExpired, ValueError) as error:
        return {"counterError": f"{type(error).__name__}: {error}"}


def system_snapshot(config, prior_paging=None):
    memory = windows_memory()
    paging_in = memory["pagingInBytesSinceBoot"]
    paging_out = memory["pagingOutBytesSinceBoot"]
    delta = None
    if prior_paging:
        delta = {
            "pagingInBytesPerSample": max(0, paging_in - prior_paging[0]),
            "pagingOutBytesPerSample": max(0, paging_out - prior_paging[1]),
        }
    logical_cpu = psutil.cpu_percent(interval=float(config.get("cpuSampleIntervalSeconds", 1.0)), percpu=True)
    host_cpu = sum(logical_cpu) / len(logical_cpu) if logical_cpu else 0.0
    groups = []
    if os.name == "nt":
        try:
            kernel = ctypes.windll.kernel32
            group_count = int(kernel.GetActiveProcessorGroupCount())
            start = 0
            for group in range(group_count):
                count = int(kernel.GetActiveProcessorCount(ctypes.c_ushort(group)))
                values = logical_cpu[start : start + count]
                groups.append({"group": group, "logicalProcessors": count, "averageCpuPercent": round(sum(values) / len(values), 3) if values else None})
                start += count
        except (AttributeError, OSError):
            groups = []
    return {
        "timestampUtc": now(),
        "hostCpuPercent": round(host_cpu, 3),
        "cpuByProcessorGroup": groups,
        "memory": memory,
        "performanceCounters": windows_counter_snapshot(len(memory.get("numaNodes", []))),
        "pagingDelta": delta,
        "protectedServiceCpu": service_cpu_snapshot(config.get("protectedServiceProcessNames", [])),
    }


def load_config(path):
    config = read_json(path, {})
    required = ("minAvailableRamGiB", "hardFloorAvailableRamGiB", "maxWorkers", "defaultThreads", "threadChoices")
    missing = [key for key in required if key not in config]
    if missing:
        raise ValueError(f"Scheduler config missing keys: {missing}")
    if int(config["maxWorkers"]) != 1:
        raise ValueError("This pilot is configured for one worker; raise maxWorkers only after a measured safety review.")
    if int(config["defaultThreads"]) not in [int(value) for value in config["threadChoices"]]:
        raise ValueError("defaultThreads must be one of threadChoices")
    return config


def load_queue(path):
    return read_json(path, {"schemaVersion": 1, "jobs": []})


def write_queue(path, queue):
    atomic_json(path, queue)


def identify_job(job):
    pieces = {"kind": job["kind"], "profile": job.get("profile"), "angles": job.get("angles"), "frame": job.get("frame", 1), "threadsPolicy": job.get("threadsPolicy")}
    for label, value in (("blend", job.get("blend")), ("script", job.get("script")), ("blender", job.get("blender"))):
        if value:
            path = Path(value)
            pieces[label] = {"path": str(path.resolve()), "sha256": sha256_file(path) if path.is_file() else None}
    if job.get("blender") and Path(job["blender"]).is_file():
        try:
            version = subprocess.run([job["blender"], "--version"], check=False, capture_output=True, text=True, timeout=30)
            pieces["blenderVersion"] = version.stdout.splitlines()[0].strip() if version.stdout else f"exit:{version.returncode}"
        except (OSError, subprocess.TimeoutExpired) as error:
            pieces["blenderVersion"] = f"unavailable:{type(error).__name__}"
    if job.get("extra"):
        pieces["extra"] = job["extra"]
    payload = json.dumps(pieces, sort_keys=True, separators=(",", ":")).encode()
    return hashlib.sha256(payload).hexdigest(), pieces


def add_render_job(queue_path, config, args):
    blender = Path(args.blender).resolve()
    blend = Path(args.blend).resolve()
    script = Path(args.script).resolve()
    if not blender.is_file() or not blend.is_file() or not script.is_file():
        raise FileNotFoundError("Blender executable, .blend file and render script must exist")
    output = Path(args.output_dir).resolve()
    result = Path(args.result_json).resolve()
    job = {
        "id": uuid.uuid4().hex[:12], "kind": "blender-render", "status": "queued", "createdUtc": now(),
        "blender": str(blender), "blend": str(blend), "script": str(script), "profile": args.profile,
        "outputDir": str(output), "resultJson": str(result), "angles": args.angles,
        "prefix": args.prefix, "frame": int(args.frame), "threadsPolicy": "resource-aware", "attempts": 0,
        "maxRetries": int(config.get("maxRetries", 1)), "retryAfterUtc": None,
    }
    key, identity = identify_job(job)
    job["cacheKey"] = key
    job["cacheIdentity"] = identity
    queue = load_queue(queue_path)
    queue["jobs"].append(job)
    write_queue(queue_path, queue)
    print(json.dumps({"jobId": job["id"], "status": job["status"], "cacheKey": key, "queue": str(queue_path.resolve())}, indent=2))


def cache_hit(job):
    marker = Path(job["outputDir"]) / ".yz-asset-worker-cache.json"
    if not marker.is_file():
        return False
    try:
        cache = json.loads(marker.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return False
    if cache.get("cacheKey") != job["cacheKey"]:
        return False
    expected = [Path(item) for item in cache.get("expectedOutputs", [])]
    return bool(expected) and all(path.is_file() and path.stat().st_size > 0 for path in expected)


def expected_outputs(job):
    outputs = [Path(job["resultJson"])]
    try:
        angles = [int(value.strip()) % 360 for value in job["angles"].split(",") if value.strip()]
    except (AttributeError, ValueError):
        angles = []
    outputs.extend(Path(job["outputDir"]) / f"{job['prefix']}-angle-{angle:03d}.png" for angle in angles)
    return outputs


def choose_threads(config, host_cpu):
    if host_cpu >= float(config.get("holdLaunchAtCpuPercent", 70.0)):
        return None, "host CPU busy; queue backpressure"
    if host_cpu >= float(config.get("reducedThreadsAtCpuPercent", 45.0)):
        choices = [int(value) for value in config["threadChoices"] if int(value) <= int(config["defaultThreads"]) // 2]
        return (max(choices) if choices else max(1, int(config["defaultThreads"]) // 2)), "reduced by host CPU load"
    return int(config["defaultThreads"]), "default worker profile"


def terminate_owned_tree(pid):
    """Cancel only the recorded Blender process and descendants of that process."""
    try:
        parent = psutil.Process(int(pid))
    except (psutil.NoSuchProcess, ValueError, TypeError):
        return {"terminated": [], "alreadyExited": True}
    try:
        descendants = parent.children(recursive=True)
    except (psutil.NoSuchProcess, psutil.AccessDenied):
        descendants = []
    targets = descendants + [parent]
    pids = [proc.pid for proc in targets]
    for proc in targets:
        try:
            proc.terminate()
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass
    _, alive = psutil.wait_procs(targets, timeout=5)
    for proc in alive:
        try:
            proc.kill()
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass
    return {"terminated": pids, "alreadyExited": False}


def make_command(job, threads):
    return [
        job["blender"], "--background", job["blend"], "--python", job["script"], "--",
        "--profile", job["profile"], "--output-dir", job["outputDir"], "--angles", job["angles"],
        "--threads", str(threads), "--prefix", job["prefix"], "--result-json", job["resultJson"],
        "--frame", str(job.get("frame", 1)),
    ]


def monitor_job(job, process, config, active_path, cancel_path, threads):
    started = time.monotonic()
    process_obj = psutil.Process(process.pid)
    try:
        process_obj.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS)
    except (psutil.AccessDenied, AttributeError, psutil.NoSuchProcess):
        pass
    process_obj.cpu_percent(None)
    previous_swap = psutil.swap_memory()
    samples = []
    process_samples = []
    sample_lock = threading.Lock()
    stop_sampler = threading.Event()
    breach_state = {"reason": None}

    def resource_sampler():
        nonlocal previous_swap
        while not stop_sampler.is_set():
            try:
                snapshot = system_snapshot(config, (getattr(previous_swap, "sin", 0), getattr(previous_swap, "sout", 0)))
                previous_swap = psutil.swap_memory()
                available = snapshot["memory"]["availableBytes"] / (1024 ** 3)
                perf = snapshot.get("performanceCounters", {})
                node_values = [value * 1024 * 1024 for value in perf.get("numaAvailableMB", {}).values()]
                node_floor = float(config.get("hardFloorNumaAvailableGiBPerNode", 0.0))
                node_breach = bool(node_floor and node_values and min(node_values) / (1024 ** 3) < node_floor)
                pages_in = float(perf.get("pagesInputPerSecond", 0.0))
                page_writes = float(perf.get("pageWritesPerSecond", 0.0))
                total_breach = available < float(config["hardFloorAvailableRamGiB"])
                paging_breach = pages_in >= float(config.get("hardPagesInputPerSecond", 20000.0)) or page_writes >= float(config.get("hardPageWritesPerSecond", 1000.0))
                if total_breach or node_breach or paging_breach:
                    reason = f"resource hard limit: available={available:.2f} GiB"
                    if node_breach:
                        reason += f", minimum NUMA available={min(node_values)/(1024**3):.2f} GiB"
                    if paging_breach:
                        reason += f", paging input={pages_in:.0f}/s writes={page_writes:.0f}/s"
                    breach_state["reason"] = reason
                with sample_lock:
                    samples.append(snapshot)
            except Exception as error:
                with sample_lock:
                    samples.append({"timestampUtc": now(), "samplerError": f"{type(error).__name__}: {error}"})
            stop_sampler.wait(float(config.get("monitorIntervalSeconds", 2.0)))

    sampler = threading.Thread(target=resource_sampler, name=f"yz-resource-monitor-{job['id']}", daemon=True)
    sampler.start()
    cancelled = False
    last_active_write = 0.0
    while process.poll() is None:
        try:
            rss = process_obj.memory_info().rss
            worker_cpu = process_obj.cpu_percent(None)
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            rss, worker_cpu = None, None
        process_sample = {"timestampUtc": now(), "pid": process.pid, "rssBytes": rss, "cpuPercentOfOneLogicalProcessor": worker_cpu}
        process_samples.append(process_sample)
        if cancel_path.exists():
            request = read_json(cancel_path, {})
            if request.get("jobId") == job["id"]:
                cancelled = True
                terminate_owned_tree(process.pid)
                break
        if breach_state["reason"]:
            terminate_owned_tree(process.pid)
            break
        with sample_lock:
            latest_snapshot = dict(samples[-1]) if samples else None
        if latest_snapshot and time.monotonic() - last_active_write >= float(config.get("monitorIntervalSeconds", 2.0)):
            latest_snapshot["worker"] = process_sample
            atomic_json(active_path, {"jobId": job["id"], "pid": process.pid, "threads": threads, "startedUtc": job["startedUtc"], "lastSnapshot": latest_snapshot})
            last_active_write = time.monotonic()
        time.sleep(float(config.get("processSampleIntervalSeconds", 0.25)))
    stop_sampler.set()
    sampler.join(timeout=float(config.get("samplerJoinTimeoutSeconds", 10.0)))
    try:
        return_code = process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        terminate_owned_tree(process.pid)
        return_code = process.poll()
    duration = time.monotonic() - started
    measured_rss = [sample["rssBytes"] for sample in process_samples if sample["rssBytes"] is not None]
    peak_rss = max(measured_rss) if measured_rss else None
    return {
        "returnCode": return_code, "durationSeconds": round(duration, 3), "peakProcessRssBytesSampled": peak_rss,
        "processSampleCount": len(process_samples), "processSamples": process_samples,
        "hostResourceSamples": samples, "cancelled": cancelled, "resourceBreach": breach_state["reason"],
    }


def run_queue(queue_path, config_path, max_jobs=None, max_wait_seconds=None):
    config = load_config(config_path)
    lock = queue_path.with_suffix(queue_path.suffix + ".lock")
    try:
        descriptor = os.open(str(lock), os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        os.write(descriptor, str(os.getpid()).encode())
    except FileExistsError:
        raise RuntimeError(f"Queue lock exists: {lock}; inspect owner PID before recovery")
    active_path = queue_path.with_suffix(queue_path.suffix + ".active.json")
    cancel_path = queue_path.with_suffix(queue_path.suffix + ".cancel.json")
    completed = 0
    wait_started = time.monotonic()
    if max_wait_seconds is None:
        max_wait_seconds = float(config.get("backpressureMaxWaitSeconds", 600.0))
    try:
        queue = load_queue(queue_path)
        # A scheduler restart recovers only jobs previously marked running.
        for job in queue["jobs"]:
            if job.get("status") == "running":
                job["status"] = "queued"
                job["recoveredUtc"] = now()
                job["lastError"] = "Scheduler restarted while the worker was running; output will be revalidated/cache checked."
        write_queue(queue_path, queue)
        while True:
            pending = next((job for job in queue["jobs"] if job.get("status") == "queued"), None)
            if pending is None or (max_jobs is not None and completed >= max_jobs):
                break
            if cache_hit(pending):
                pending["status"] = "cached"
                pending["finishedUtc"] = now()
                write_queue(queue_path, queue)
                completed += 1
                continue
            snapshot = system_snapshot(config)
            available_gib = snapshot["memory"]["availableBytes"] / (1024 ** 3)
            thread_count, reason = choose_threads(config, snapshot["hostCpuPercent"])
            if available_gib < float(config["minAvailableRamGiB"]):
                reason = f"available RAM {available_gib:.2f} GiB below configured floor {config['minAvailableRamGiB']} GiB"
                thread_count = None
            numa_min = float(config.get("minNumaAvailableGiBPerNode", 0.0))
            node_values = [value * 1024 * 1024 for value in snapshot.get("performanceCounters", {}).get("numaAvailableMB", {}).values()]
            if numa_min and node_values and min(node_values) / (1024 ** 3) < numa_min:
                thread_count = None
                reason = f"NUMA node available memory below configured floor {numa_min:.2f} GiB"
            perf = snapshot.get("performanceCounters", {})
            pages_in = float(perf.get("pagesInputPerSecond", 0.0))
            page_reads = float(perf.get("pageReadsPerSecond", 0.0))
            page_writes = float(perf.get("pageWritesPerSecond", 0.0))
            if pages_in >= float(config.get("holdLaunchAtPagesInputPerSecond", 6000.0)) or page_reads >= float(config.get("holdLaunchAtPageReadsPerSecond", 250.0)) or page_writes >= float(config.get("holdLaunchAtPageWritesPerSecond", 250.0)):
                thread_count = None
                reason = f"paging I/O active (pages input={pages_in:.0f}/s, page reads={page_reads:.0f}/s, page writes={page_writes:.0f}/s); queue backpressure"
            if float(perf.get("committedPercent", 0.0)) >= float(config.get("holdLaunchAtCommittedPercent", 85.0)) or float(perf.get("pageFileUsagePercent", 0.0)) >= float(config.get("holdLaunchAtPageFileUsagePercent", 90.0)):
                thread_count = None
                reason = "committed memory or pagefile usage above configured ceiling; queue backpressure"
            protected = snapshot.get("protectedServiceCpu", {})
            protected_busy = any(
                item.get("cpuPercentOfOneLogicalProcessor", 0) >= float(config.get("holdLaunchAtProtectedServiceCpuPercent", 800.0))
                for values in protected.values() for item in values
            )
            if protected_busy:
                thread_count = None
                reason = "protected service CPU threshold reached; queue backpressure"
            if thread_count is None:
                pending["lastDeferredUtc"] = now()
                pending["lastDeferredReason"] = reason
                pending["lastHostSnapshot"] = snapshot
                write_queue(queue_path, queue)
                print(json.dumps({"jobId": pending["id"], "status": "deferred", "reason": reason, "hostCpuPercent": snapshot["hostCpuPercent"], "availableRamGiB": round(available_gib, 2)}), flush=True)
                if time.monotonic() - wait_started >= max_wait_seconds:
                    print(json.dumps({"status": "deferred_timeout", "jobId": pending["id"], "maxWaitSeconds": max_wait_seconds, "jobRemainsQueued": True}), flush=True)
                    break
                time.sleep(float(config.get("backpressurePollSeconds", 20.0)))
                continue
            cancel_path.unlink(missing_ok=True)
            pending["status"] = "running"
            pending["startedUtc"] = now()
            pending["attempts"] = int(pending.get("attempts", 0)) + 1
            pending["workerThreads"] = int(thread_count)
            pending["threadDecision"] = reason
            pending["preRenderSnapshot"] = snapshot
            command = make_command(pending, thread_count)
            work_dir = Path(pending["blend"]).parent
            log_dir = Path(pending["outputDir"]) / "queue-logs"
            log_dir.mkdir(parents=True, exist_ok=True)
            stdout_path = log_dir / f"{pending['id']}-attempt-{pending['attempts']}.stdout.log"
            stderr_path = log_dir / f"{pending['id']}-attempt-{pending['attempts']}.stderr.log"
            write_queue(queue_path, queue)
            with stdout_path.open("wb") as stdout_file, stderr_path.open("wb") as stderr_file:
                creationflags = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
                with subprocess.Popen(command, cwd=work_dir, stdout=stdout_file, stderr=stderr_file, creationflags=creationflags) as process:
                    atomic_json(active_path, {"jobId": pending["id"], "pid": process.pid, "threads": thread_count, "startedUtc": pending["startedUtc"]})
                    telemetry = monitor_job(pending, process, config, active_path, cancel_path, thread_count)
            pending["telemetry"] = telemetry
            pending["stdoutLog"] = str(stdout_path)
            pending["stderrLog"] = str(stderr_path)
            pending["finishedUtc"] = now()
            active_path.unlink(missing_ok=True)
            result = Path(pending["resultJson"])
            outputs = expected_outputs(pending)
            outputs_ok = result.is_file() and all(path.is_file() and path.stat().st_size > 0 for path in outputs)
            if telemetry["cancelled"]:
                pending["status"] = "cancelled"
            elif telemetry["resourceBreach"]:
                pending["status"] = "failed"
                pending["lastError"] = telemetry["resourceBreach"]
            elif telemetry["returnCode"] == 0 and outputs_ok:
                pending["status"] = "complete"
                pending["renderResult"] = read_json(result, {})
                atomic_json(Path(pending["outputDir"]) / ".yz-asset-worker-cache.json", {"cacheKey": pending["cacheKey"], "cacheIdentity": pending["cacheIdentity"], "completedUtc": now(), "expectedOutputs": [str(path) for path in outputs]})
            else:
                pending["lastError"] = f"worker exit={telemetry['returnCode']} outputs_ok={outputs_ok}"
                if int(pending["attempts"]) <= int(pending.get("maxRetries", 0)):
                    pending["status"] = "queued"
                    pending["retryAfterUtc"] = now()
                    pending["lastError"] += "; queued for retry"
                else:
                    pending["status"] = "failed"
            write_queue(queue_path, queue)
            print(json.dumps({"jobId": pending["id"], "status": pending["status"], "threads": thread_count, "reason": reason, "returnCode": telemetry["returnCode"], "durationSeconds": telemetry["durationSeconds"], "peakProcessRssBytesSampled": telemetry["peakProcessRssBytesSampled"], "outputsOk": outputs_ok}, indent=2), flush=True)
            completed += 1
            if pending["status"] == "queued":
                time.sleep(float(config.get("retryDelaySeconds", 5.0)))
    finally:
        try:
            active_path.unlink(missing_ok=True)
            os.close(descriptor)
        except OSError:
            pass
        lock.unlink(missing_ok=True)


def cancel_job(queue_path, job_id):
    active_path = queue_path.with_suffix(queue_path.suffix + ".active.json")
    cancel_path = queue_path.with_suffix(queue_path.suffix + ".cancel.json")
    active = read_json(active_path, {})
    queue = load_queue(queue_path)
    job = next((item for item in queue["jobs"] if item["id"] == job_id), None)
    if job is None:
        raise KeyError(f"Unknown job id {job_id}")
    if active.get("jobId") == job_id:
        atomic_json(cancel_path, {"jobId": job_id, "requestedUtc": now()})
        stopped = terminate_owned_tree(active.get("pid"))
        print(json.dumps({"jobId": job_id, "cancelRequested": True, "ownedProcessTermination": stopped}, indent=2))
    elif job.get("status") == "queued":
        job["status"] = "cancelled"
        job["finishedUtc"] = now()
        write_queue(queue_path, queue)
        print(json.dumps({"jobId": job_id, "status": "cancelled"}, indent=2))
    else:
        print(json.dumps({"jobId": job_id, "status": job.get("status"), "cancelRequested": False}, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    parser.add_argument("--queue", type=Path, default=DEFAULT_QUEUE)
    sub = parser.add_subparsers(dest="command", required=True)
    enqueue = sub.add_parser("enqueue-render")
    enqueue.add_argument("--blender", required=True)
    enqueue.add_argument("--blend", required=True)
    enqueue.add_argument("--script", required=True)
    enqueue.add_argument("--profile", choices=("preview", "runtime-hd", "master-4k"), required=True)
    enqueue.add_argument("--output-dir", required=True)
    enqueue.add_argument("--result-json", required=True)
    enqueue.add_argument("--angles", required=True)
    enqueue.add_argument("--prefix", default="banana-tree-v3-1")
    enqueue.add_argument("--frame", type=int, default=1)
    run = sub.add_parser("run")
    run.add_argument("--max-jobs", type=int)
    run.add_argument("--max-wait-seconds", type=float)
    sub.add_parser("list")
    cancel = sub.add_parser("cancel")
    cancel.add_argument("job_id")
    args = parser.parse_args()
    config_path = args.config.resolve()
    queue_path = args.queue.resolve()
    if args.command == "enqueue-render":
        add_render_job(queue_path, load_config(config_path), args)
    elif args.command == "run":
        run_queue(queue_path, config_path, args.max_jobs, args.max_wait_seconds)
    elif args.command == "list":
        print(json.dumps(load_queue(queue_path), indent=2))
    elif args.command == "cancel":
        cancel_job(queue_path, args.job_id)


if __name__ == "__main__":
    main()
