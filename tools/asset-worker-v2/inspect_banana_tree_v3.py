#!/usr/bin/env python3
"""Write a Blender-side geometry, UV, material and bounds inventory for V3."""
import argparse, json, sys
from pathlib import Path
import bpy

argv=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
ap=argparse.ArgumentParser()
ap.add_argument("--output",type=Path,required=True)
ap.add_argument("--only-name",default="")
a=ap.parse_args(argv)
rows=[]
for obj in sorted(bpy.data.objects,key=lambda item:item.name):
    if a.only_name and a.only_name not in obj.name: continue
    row={"name":obj.name,"type":obj.type,"parent":obj.parent.name if obj.parent else None,
         "location":[round(float(v),6) for v in obj.location],
         "dimensions":[round(float(v),6) for v in obj.dimensions],
         "materials":[m.name if m else None for m in obj.data.materials] if hasattr(obj.data,"materials") else []}
    if obj.type=="MESH":
        mesh=obj.data
        row.update({"vertices":len(mesh.vertices),"edges":len(mesh.edges),"faces":len(mesh.polygons),
                    "uvLayers":[uv.name for uv in mesh.uv_layers],
                    "materialFaceCounts":{str(i):sum(p.material_index==i for p in mesh.polygons) for i in range(len(mesh.materials))}})
        if mesh.uv_layers.active:
            uv=[loop.uv for loop in mesh.uv_layers.active.data]
            if uv: row["uvBounds"]=[round(min(v.x for v in uv),5),round(min(v.y for v in uv),5),round(max(v.x for v in uv),5),round(max(v.y for v in uv),5)]
    mats=[]
    for mat in row["materials"]:
        if not mat: continue
        material=bpy.data.materials.get(mat)
        if not material or not material.use_nodes: continue
        images=[]
        for node in material.node_tree.nodes:
            if node.type=="TEX_IMAGE" and node.image:
                images.append({"name":node.image.name,"path":node.image.filepath,"size":list(node.image.size),"alphaMode":node.image.alpha_mode})
        mats.append({"name":material.name,"backfaceCulling":material.use_backface_culling,"surfaceRenderMethod":getattr(material,"surface_render_method","unknown"),"imageNodes":images})
    if mats: row["materialDetails"]=mats
    rows.append(row)
out={"blenderVersion":bpy.app.version_string,"engine":bpy.context.scene.render.engine,
     "cyclesDevice":bpy.context.scene.cycles.device,"meshObjects":sum(o["type"]=="MESH" for o in rows),
     "curveObjects":sum(o["type"]=="CURVE" for o in rows),"objects":rows}
a.output.parent.mkdir(parents=True,exist_ok=True)
a.output.write_text(json.dumps(out,indent=2),encoding="utf-8")
print(json.dumps({k:out[k] for k in ("blenderVersion","engine","cyclesDevice","meshObjects","curveObjects")},indent=2))
