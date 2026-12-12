#!/usr/bin/env python3
from __future__ import annotations
import json, sys
from pathlib import Path
import bpy
from mathutils import Vector

argv=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
out=Path(argv[0]).resolve()
bpy.context.scene.frame_set(1)
bpy.context.view_layer.update()
rows=[]
for obj in sorted(bpy.context.scene.objects,key=lambda item:item.name):
    if not (obj.name.startswith("V3_Textured_leaf_") or obj.name.startswith("V3_LeafMidrib_") or obj.name.startswith("V3_Petiole_") or obj.name.startswith("V31_WindRoot_") or obj.name in {"V3_Volumetric_Tapered_Pseudostem","V3_Textured_sheath_center"}):
        continue
    world_bounds=[]
    if obj.type=="MESH":
        world_bounds=[obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    minimum=[min(point[i] for point in world_bounds) for i in range(3)] if world_bounds else None
    maximum=[max(point[i] for point in world_bounds) for i in range(3)] if world_bounds else None
    rows.append({"name":obj.name,"type":obj.type,"parent":obj.parent.name if obj.parent else None,"location":list(obj.location),"matrixWorld":[[float(v) for v in row] for row in obj.matrix_world],"matrixParentInverse":[[float(v) for v in row] for row in obj.matrix_parent_inverse],"boundsWorld":[minimum,maximum] if minimum else None})
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps({"blend":bpy.data.filepath,"objects":rows},indent=2),encoding="utf-8")
print(json.dumps({"blend":bpy.data.filepath,"count":len(rows),"items":[{k:r[k] for k in ("name","type","parent","location","boundsWorld")} for r in rows]},indent=2))
