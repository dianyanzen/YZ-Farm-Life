#!/usr/bin/env python3
import argparse,math,sys
from pathlib import Path
import bpy
from mathutils import Vector
argv=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
ap=argparse.ArgumentParser()
ap.add_argument("--angle",type=int,default=90)
ap.add_argument("--output",type=Path,required=True)
ap.add_argument("--hide-textures",action="store_true")
ap.add_argument("--hide-name",default="")
ap.add_argument("--only-name",default="")
ap.add_argument("--ortho-scale",type=float,default=3.84)
ap.add_argument("--target-x",type=float,default=0.0)
ap.add_argument("--target-z",type=float,default=1.48)
ap.add_argument("--resolution",type=int,default=512)
a=ap.parse_args(argv)
scene=bpy.context.scene
for obj in bpy.data.objects:
    if a.hide_textures and obj.name.startswith("V3_Textured_"):
        obj.hide_render=True
    if a.hide_name and a.hide_name in obj.name:
        obj.hide_render=True
    if a.only_name and a.only_name not in obj.name and obj.type not in {"CAMERA","LIGHT"}:
        obj.hide_render=True
target=Vector((a.target_x,0,a.target_z));az=math.radians(a.angle);elev=math.radians(25);d=9
cam=scene.camera
cam.location=(target.x+math.sin(az)*d,-math.cos(az)*d,target.z+math.tan(elev)*d)
cam.rotation_euler=(target-cam.location).to_track_quat("-Z","Y").to_euler()
cam.data.ortho_scale=a.ortho_scale
scene.render.resolution_x=a.resolution;scene.render.resolution_y=a.resolution;scene.render.resolution_percentage=100
scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.cycles.device="CPU"
scene.render.threads_mode="FIXED";scene.render.threads=8
scene.render.film_transparent=True
scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode="RGBA"
scene.render.filepath=str(a.output.resolve());bpy.ops.render.render(write_still=True)
