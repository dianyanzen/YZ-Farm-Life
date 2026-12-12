#!/usr/bin/env python3
"""Render V3 orthographic CPU turntable frames with explicit profile metadata."""
from __future__ import annotations
import argparse, json, math, sys, time
from pathlib import Path
import bpy
from mathutils import Vector

PROFILES={
    "preview":{"resolution":512,"samples":32,"denoise":False},
    "runtime-hd":{"resolution":1024,"samples":64,"denoise":True},
    "master-4k":{"resolution":4096,"samples":128,"denoise":True},
}
def args_cli():
    argv=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    ap=argparse.ArgumentParser()
    ap.add_argument("--profile",choices=PROFILES,required=True)
    ap.add_argument("--output-dir",type=Path,required=True)
    ap.add_argument("--angles",default="0")
    ap.add_argument("--threads",type=int,default=16)
    ap.add_argument("--resolution",type=int)
    ap.add_argument("--samples",type=int)
    ap.add_argument("--denoise",choices=["profile","on","off"],default="profile")
    ap.add_argument("--prefix",default="banana-tree-v3")
    ap.add_argument("--result-json",type=Path)
    ap.add_argument("--frame",type=int,default=1,help="Scene frame to render (supports animation QA).")
    return ap.parse_args(argv)
def camera_at(camera,angle):
    target=Vector((0.0,0.0,1.48))
    a=math.radians(angle);e=math.radians(25.0);d=9.0
    camera.location=(math.sin(a)*d,-math.cos(a)*d,target.z+math.tan(e)*d)
    camera.rotation_euler=(target-camera.location).to_track_quat("-Z","Y").to_euler()
def main():
    a=args_cli();profile=dict(PROFILES[a.profile])
    if a.resolution:profile["resolution"]=a.resolution
    if a.samples:profile["samples"]=a.samples
    if a.denoise=="on":profile["denoise"]=True
    elif a.denoise=="off":profile["denoise"]=False
    scene=bpy.context.scene
    scene.frame_set(a.frame)
    scene.render.engine="CYCLES";scene.cycles.device="CPU"
    scene.cycles.samples=profile["samples"]
    scene.cycles.use_denoising=profile["denoise"]
    scene.cycles.denoiser="OPENIMAGEDENOISE"
    scene.render.threads_mode="AUTO" if a.threads<=0 else "FIXED"
    if a.threads>0:scene.render.threads=a.threads
    scene.render.resolution_x=profile["resolution"];scene.render.resolution_y=profile["resolution"]
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode="RGBA";scene.render.image_settings.color_depth="8"
    scene.view_settings.view_transform="Standard"
    scene.view_settings.look="None"
    camera=scene.camera
    if camera is None:raise RuntimeError("V3 master has no camera")
    out=a.output_dir.resolve();out.mkdir(parents=True,exist_ok=True)
    angles=[int(v.strip())%360 for v in a.angles.split(",") if v.strip()]
    results=[]
    for angle in angles:
        camera_at(camera,angle)
        output=out/f"{a.prefix}-angle-{angle:03d}.png"
        scene.render.filepath=str(output)
        start=time.perf_counter()
        bpy.ops.render.render(write_still=True)
        elapsed=time.perf_counter()-start
        results.append({"angleDeg":angle,"frame":a.frame,"path":str(output),"seconds":round(elapsed,4),"resolution":[profile["resolution"],profile["resolution"]],"samples":profile["samples"],"denoise":profile["denoise"],"threads":a.threads})
        print(json.dumps(results[-1]),flush=True)
    report={"profile":a.profile,"cpuOnly":True,"engine":scene.render.engine,"device":scene.cycles.device,"threads":a.threads,"angles":results,"totalSeconds":round(sum(r["seconds"] for r in results),4)}
    if a.result_json:
        a.result_json.parent.mkdir(parents=True,exist_ok=True)
        a.result_json.write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps(report,indent=2),flush=True)
if __name__=="__main__":main()
