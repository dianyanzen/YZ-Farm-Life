"""A01 v0.6 attachment candidates; no grip, occlusion, or runtime approval."""
import argparse
import hashlib
import json
import math
from pathlib import Path

SOURCE = "f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53"
CLIPS = {"Idle_9": 8, "Walking": 12, "Running": 12}
VIEWS = ("front", "back", "left", "right")
ELEVATIONS = (0, 15, 25)
SIDES = ("Left", "Right")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def require(ok, message):
    if not ok:
        raise ValueError(message)


def close(a, b):
    return math.isclose(a, b, rel_tol=0, abs_tol=1e-7)


def point(p, delta):
    require(len(p) == 2 and all(math.isfinite(x) for x in p), "Invalid point")
    q = [p[0] + delta[0], p[1] + delta[1]]
    require(all(0 <= x < 512 for x in q), "Socket outside canvas")
    return q


def prop_origin(socket, grip, scale, angle):
    """Screen-space transform: rotate uniformly around authored prop grip."""
    require(len(socket) == len(grip) == 2 and scale > 0 and
            all(math.isfinite(x) for x in [*socket, *grip, scale, angle]),
            "Invalid prop transform")
    c, s = math.cos(angle), math.sin(angle)
    x, y = grip
    return [socket[0]-scale*(c*x-s*y), socket[1]-scale*(s*x+c*y)]


def build(reference, skeletal, corrected):
    a = read(reference/"manifest.json")
    b = read(corrected/"manifest.json")
    q = read(skeletal)
    require(all(m["source_sha256"] == SOURCE for m in (a,b,q)), "Source mismatch")
    require(q["render_manifest_sha256"] == digest(reference/"manifest.json"), "Unbound skeletal report")
    require(q["status"] == "DIAGNOSTIC_ONLY" and q["frame_count"] == 384, "Unexpected skeletal report")
    require(b["ground_calibration"] == "constant_clip_offset_v04", "Expected v0.4")
    for k in ("size","anchor_px","elevations","supersample","clip_duration_seconds","ground_origin_world"):
        require(a[k] == b[k], "Baseline mismatch: "+k)
    require(a["size"] == [512,512] and a["anchor_px"] == [256,448], "Unexpected canvas")
    scale = a["pixels_per_world_unit"]
    display = q["texture_to_logical_scale"]
    require(close(scale,b["pixels_per_world_unit"]) and close(display,29/386)
            and close(display,b["texture_to_logical_scale"]), "Scale mismatch")
    expected = {f"camera-{e:02}/A01-{c.lower()}-{d}-{i:02}.png":(c,d,e,i)
                for c,n in CLIPS.items() for d in VIEWS for e in ELEVATIONS for i in range(n)}
    def index(m):
        f = {r["file"]:r for r in m["frames"]}
        require(len(m["frames"]) == 384 and set(f) == set(expected), "Frame set mismatch")
        return f
    af,bf,qf = map(index,(a,b,q))
    out = []
    for name,(clip,direction,elevation,i) in sorted(expected.items()):
        old,new,pose = af[name],bf[name],qf[name]
        require(old["sha256"] == pose["sha256"] == digest(reference/name), "Baseline hash mismatch: "+name)
        require(new["sha256"] == digest(corrected/name), "Corrected hash mismatch: "+name)
        require((pose["clip"],pose["direction"],pose["elevation"],pose["frame_index"]) ==
                (clip,direction,elevation,i) and new["clip"] == clip and new["frame_index"] == i,
                "Pose identity mismatch")
        offset = b["offset_world_units"][clip]
        require(0 <= offset*scale*display <= .75 and (clip!="Idle_9" or offset==0), "Offset out of range")
        delta = [0.,offset*scale*math.cos(math.radians(elevation))]
        depth = -offset*math.sin(math.radians(elevation))
        require(len(new["landmark_delta_px"]) == 2 and all(close(x,y) for x,y in zip(delta,new["landmark_delta_px"]))
                and close(depth,new["view_depth_delta_world"]), "Correction metadata mismatch")
        hands = {}
        for side in SIDES:
            h=pose["hands"][side]
            wrist=point(h["wrist_px"],delta)
            centroid=point(h["hand_centroid_proxy_px"],delta)
            axes=h["local_axes_screen_px"]
            require(len(axes)==3 and all(len(ax)==2 and all(math.isfinite(x) for x in ax) for ax in axes), "Invalid axes")
            z=h["centroid_view_depth"]+depth
            require(math.isfinite(z), "Invalid depth")
            hands[side]={"wrist_px":wrist,"socket_candidate_px":centroid,
                "socket_candidate_logical_offset":[(centroid[k]-b["anchor_px"][k])*display for k in range(2)],
                "local_axes_screen_px":axes,"centroid_view_depth":z,
                "grip_status":"UNCALIBRATED","occlusion_status":"UNVERIFIED"}
        out.append({"file":name,"sha256":new["sha256"],"clip":clip,"direction":direction,
                    "elevation":elevation,"frame_index":i,"ground_pivot_px":b["anchor_px"],"hands":hands})
    return {"status":"DIAGNOSTIC_ONLY","source_sha256":SOURCE,
            "reference_manifest_sha256":digest(reference/"manifest.json"),
            "skeletal_report_sha256":digest(skeletal),
            "corrected_manifest_sha256":digest(corrected/"manifest.json"),
            "frame_count":len(out),"texture_to_logical_scale":display,
            "limitations":["Hand centroid is only a candidate socket, not anatomical grip.",
                "Prop artwork, grip pivot, orientation, face safety, layering and event timing require per-profile QA.",
                "No props or body pixels modified; no runtime activation."],"frames":out}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ("reference","skeletal","corrected","output"):
        p.add_argument(name,type=Path)
    args=p.parse_args()
    report=build(args.reference,args.skeletal,args.corrected)
    with args.output.open("x",encoding="utf-8") as f:
        json.dump(report,f,indent=2,allow_nan=False); f.write("\n")
    print("384 corrected pose records; 768 candidate sockets. Grip/occlusion pending.")


if __name__=="__main__":
    main()
