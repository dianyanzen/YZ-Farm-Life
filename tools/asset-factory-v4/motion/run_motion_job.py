#!/usr/bin/env python3
"""Launch one owned Blender motion job through existing Server7 resource guards.

This adapter deliberately reuses the V3.1 scheduler's host/NUMA/commit/paging
sampler and owned-process monitor. It does not modify or stop other services.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import subprocess
import time
from pathlib import Path


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--factory-root",type=Path,required=True)
    ap.add_argument("--source",type=Path,required=True)
    ap.add_argument("--output-dir",type=Path,required=True)
    ap.add_argument("--blender",type=Path,default=Path(r"C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe"))
    ap.add_argument("--max-wait-seconds",type=int,default=300)
    ap.add_argument("--build-only",action="store_true")
    ap.add_argument("--mode",choices=("motion","templates"),default="motion")
    a=ap.parse_args()
    scheduler_path=a.factory_root/"tools/asset-worker-v2/resource_queue.py"
    spec=importlib.util.spec_from_file_location("yz_existing_scheduler",scheduler_path)
    scheduler=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(scheduler)
    config=scheduler.load_config(scheduler_path.with_name("resource_scheduler_config.json"))
    out=a.output_dir.resolve()
    out.mkdir(parents=True,exist_ok=True)
    record=out/"motion-job-resource-result.json"
    started=time.monotonic()
    while True:
        snapshot=scheduler.system_snapshot(config)
        memory=snapshot["memory"]
        perf=snapshot.get("performanceCounters",{})
        threads,reason=scheduler.choose_threads(config,snapshot["hostCpuPercent"])
        reasons=[]
        if memory["availableBytes"]/1024**3 < config["minAvailableRamGiB"]:
            reasons.append("available RAM below configured launch floor")
        numa=list(perf.get("numaAvailableMB",{}).values())
        if numa and min(numa)/1024 < config["minNumaAvailableGiBPerNode"]:
            reasons.append("NUMA available RAM below configured launch floor")
        for metric,threshold in (("pagesInputPerSecond","holdLaunchAtPagesInputPerSecond"),("pageReadsPerSecond","holdLaunchAtPageReadsPerSecond"),("pageWritesPerSecond","holdLaunchAtPageWritesPerSecond"),("committedPercent","holdLaunchAtCommittedPercent"),("pageFileUsagePercent","holdLaunchAtPageFileUsagePercent")):
            if float(perf.get(metric,0)) >= float(config[threshold]):
                reasons.append(metric+" above configured launch threshold")
        protected=max((p["cpuPercentOfOneLogicalProcessor"] for values in snapshot.get("protectedServiceCpu",{}).values() for p in values),default=0)
        if protected >= config["holdLaunchAtProtectedServiceCpuPercent"]:
            reasons.append("protected service CPU above configured launch threshold")
        if threads is None:
            reasons.append(reason)
        scheduler.atomic_json(record,{"status":"HELD" if reasons else "PREFLIGHT_PASSED","reasons":reasons,"snapshot":snapshot})
        if not reasons:
            break
        if time.monotonic()-started>a.max_wait_seconds:
            print(json.dumps({"status":"DEFERRED_RESOURCE_PRESSURE","reasons":reasons}))
            return 2
        print(json.dumps({"status":"backpressure","reasons":reasons}),flush=True)
        time.sleep(min(20,config["backpressurePollSeconds"]))
    script="banana_natural_motion.py" if a.mode=="motion" else "build_reference_templates.py"
    command=[str(a.blender),"--background","--python-exit-code","1","--python",str(Path(__file__).resolve().parents[1]/"blender"/script),"--","--source",str(a.source.resolve()),"--output-dir",str(out),"--threads",str(threads)]
    if a.mode=="templates":
        command.extend(["--factory-root",str(a.factory_root.resolve())])
    if a.build_only and a.mode=="motion":
        command.append("--build-only")
    active=out/"motion-job.active.json"
    cancel=out/"motion-job.cancel.json"
    job={"id":"v4-banana-motion","startedUtc":scheduler.now()}
    try:
        with (out/"blender.stdout.log").open("wb") as stdout,(out/"blender.stderr.log").open("wb") as stderr:
            with subprocess.Popen(command,stdout=stdout,stderr=stderr,creationflags=getattr(subprocess,"CREATE_NEW_PROCESS_GROUP",0)) as process:
                telemetry=scheduler.monitor_job(job,process,config,active,cancel,threads)
        report={"status":"COMPLETE" if telemetry["returnCode"]==0 else "FAILED","preflight":snapshot,"threads":threads,"threadDecision":reason,"telemetry":telemetry}
        scheduler.atomic_json(record,report)
        print(json.dumps({"status":report["status"],"threads":threads,"wallSeconds":telemetry["durationSeconds"],"sampledPeakRSS":telemetry["peakProcessRssBytesSampled"],"returnCode":telemetry["returnCode"]}),flush=True)
        return telemetry["returnCode"] or 0
    finally:
        active.unlink(missing_ok=True)


if __name__=="__main__":
    raise SystemExit(main())
