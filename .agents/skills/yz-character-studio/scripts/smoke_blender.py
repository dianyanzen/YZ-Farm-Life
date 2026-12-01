"""Technical fixture only. No A01 identity or artistic approval implied."""
import bpy
import sys, json, math, hashlib
from pathlib import Path
from mathutils import Vector

out = Path(sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "character-studio-smoke").resolve()
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_start, scene.frame_end = 1, 25
scene.render.engine = "CYCLES"
scene.cycles.samples = 4
scene.cycles.use_denoising = False
scene.render.resolution_x, scene.render.resolution_y = 48, 64
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.world = bpy.data.worlds.new("FixtureWorld")
scene.world.use_nodes = True
scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (.7,.7,.7,1)
scene.world.node_tree.nodes.get("Background").inputs[1].default_value = .6

arm = bpy.data.armatures.new("FixtureArmature")
rig = bpy.data.objects.new("FixtureRig_NOT_A01", arm)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
spec = [
 ("root",(0,0,.94),(0,0,1.02),None),
 ("spine",(0,0,1.02),(0,0,1.48),"root"),
 ("head",(0,0,1.48),(0,0,1.8),"spine"),
]
for side,x in [("L",.13),("R",-.13)]:
    spec += [
      ("thigh."+side,(x,0,.98),(x,0,.53),"root"),
      ("shin."+side,(x,0,.53),(x,0,.12),"thigh."+side),
      ("foot."+side,(x,0,.12),(x,-.16,.08),"shin."+side),
      ("arm."+side,(x*2,0,1.45),(x*2,0,1.16),"spine"),
      ("forearm."+side,(x*2,0,1.16),(x*2,0,.90),"arm."+side)]
for name,h,t,parent in spec:
    b=arm.edit_bones.new(name); b.head=h; b.tail=t
    if parent: b.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode="OBJECT")

def mat(name,c):
    m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); m.use_nodes=True
    m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(*c,1)
    return m
navy=mat("navy",(.045,.065,.19))
cream=mat("cream",(.82,.68,.48))
brown=mat("brown",(.25,.12,.065))
skin=mat("skin",(.73,.38,.19))
hair=mat("hair",(.045,.028,.04))
def part(name,bone,loc,scale,material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material)
    vg=o.vertex_groups.new(name=bone); vg.add(list(range(len(o.data.vertices))),1,"REPLACE")
    modifier=o.modifiers.new("FixtureSkin","ARMATURE"); modifier.object=rig
    return o
part("vest","spine",(0,0,1.25),(.23,.135,.30),navy)
part("head","head",(0,0,1.63),(.145,.13,.17),skin)
part("hair","head",(0,.01,1.74),(.15,.135,.09),hair)
part("bag_asymmetry","spine",(.24,.04,1.09),(.11,.10,.14),brown)
for side,x in [("L",.13),("R",-.13)]:
    part("thigh_"+side,"thigh."+side,(x,0,.76),(.105,.11,.25),brown)
    part("shin_"+side,"shin."+side,(x,0,.33),(.085,.09,.23),brown)
    part("boot_"+side,"foot."+side,(x,-.065,.09),(.09,.16,.085),brown)
    part("sleeve_"+side,"arm."+side,(x*2,0,1.31),(.075,.08,.17),cream)
    part("hand_"+side,"forearm."+side,(x*2,0,1.02),(.055,.06,.16),skin)
# Procedural FK is only a smoke fixture, not an approved walk or IK test.
for f in range(1,26):
    phase=2*math.pi*(f-1)/24
    for side,offset in [("L",0),("R",math.pi)]:
        t=phase+offset
        for name,angle in [("thigh",.32*math.sin(t)),("shin",.42*max(0,-math.cos(t))),("foot",-.12*math.sin(t)),("arm",-.26*math.sin(t)),("forearm",.12)]:
            b=rig.pose.bones[name+"."+side]; b.rotation_mode="XYZ"; b.rotation_euler=(angle,0,0)
            b.keyframe_insert("rotation_euler",frame=f)
action=rig.animation_data.action
action.name="SMOKE_FK_Walk_NOT_A01"
scene.frame_set(1)
first={b.name:tuple(b.rotation_euler) for b in rig.pose.bones}
scene.frame_set(25)
assert all(max(abs(a-c) for a,c in zip(first[b.name],b.rotation_euler))<1e-5 for b in rig.pose.bones)
for o in [o for o in scene.objects if o.type=="MESH"]:
    assert all(abs(sum(g.weight for g in v.groups)-1)<1e-4 for v in o.data.vertices)

def aim(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()
for name,loc,power in [("Key",(3,-4,5),260),("Fill",(-3,-2,3),100)]:
    data=bpy.data.lights.new(name,"AREA"); data.energy=power; data.shape="DISK"; data.size=4
    obj=bpy.data.objects.new(name,data); scene.collection.objects.link(obj); obj.location=loc; aim(obj,(0,0,.9))
data=bpy.data.cameras.new("Orthographic"); data.type="ORTHO"; data.ortho_scale=2.15
cam=bpy.data.objects.new("Orthographic",data); scene.collection.objects.link(cam); scene.camera=cam
dirs={"down":(0,-6,.95),"up":(0,6,.95),"left":(6,0,.95),"right":(-6,0,.95)}
scene.frame_set(1); cam.location=dirs["down"]; aim(cam,(0,0,.95))
bpy.ops.wm.save_as_mainfile(filepath=str(out/"fixture.blend"))
frames=[]
for direction,loc in dirs.items():
    cam.location=loc; aim(cam,(0,0,.95))
    for i,f in enumerate((1,5,9,13,17,21)):
        scene.frame_set(f); path=out/f"{direction}-{i:02d}.png"; scene.render.filepath=str(path)
        bpy.ops.render.render(write_still=True)
        image=bpy.data.images.load(str(path),check_existing=False)
        assert tuple(image.size)==(48,64)
        alpha=list(image.pixels)[3::4]
        assert min(alpha)<.01 and max(alpha)>.9, "transparent, nonempty PNG required"
        bpy.data.images.remove(image)
        frames.append({"direction":direction,"frame":f,"file":path.name,"sha256":hashlib.sha256(path.read_bytes()).hexdigest()})
assert len(frames)==24
(out/"report.json").write_text(json.dumps({"blender":bpy.app.version_string,"scope":"technical fixture only","fixture_checks":"PASS","artistic_qa":"NOT_RUN","a01_identity":"NOT_RUN","ik_foot_lock":"NOT_RUN","runtime":"NOT_RUN","release":"NOT_RUN","frames":frames},indent=2))
print("BLENDER_SMOKE_PASS (fixture only; no A01 approval)")
