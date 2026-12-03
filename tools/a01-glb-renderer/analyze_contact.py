"""Read-only source-locked A01 contact diagnostic; not an animation editor or release gate."""
import os
for key in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[key] = "2"
import argparse
import hashlib
import json
import re
import struct
import subprocess
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation, Slerp

SOURCE = "f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "game-assets/candidates/characters/A01-v2/rigged-3d/20261202/yanzen-master-v2-rigged.glb"
CLIPS = {"Idle_9": 8, "Walking": 12, "Running": 12}


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def milli(value, height):
    return int(round(1000 * float(value) / height))


def classify(value):
    # Descriptive only. An idle-plane gap is not a certified biomechanical contact.
    return "ABOVE_IDLE_PLANE" if value > 5 else "BELOW_IDLE_PLANE" if value < -5 else "NEAR_IDLE_PLANE"


def analyze(g, binary):
    def acc(i):
        a = g["accessors"][i]
        v = g["bufferViews"][a["bufferView"]]
        k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
        dt = np.dtype({5126: "<f4", 5121: "u1", 5123: "<u2", 5125: "<u4"}[a["componentType"]])
        require("sparse" not in a and not a.get("normalized"), "Unsupported accessor")
        return np.ndarray((a["count"], k), dtype=dt, buffer=binary,
                          offset=v.get("byteOffset", 0) + a.get("byteOffset", 0),
                          strides=(v.get("byteStride", dt.itemsize * k), dt.itemsize)).copy()

    # Exactly the same pinned model and skinning convention as render_v02.py.
    pos, joints, weights = [acc(i) for i in (0, 4, 5)]
    skin = g["skins"][0]
    nodes = g["nodes"]
    ib = acc(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
    require(np.isfinite(pos).all() and np.isfinite(weights).all(), "Invalid skin data")
    names = [re.sub(r"[^a-z0-9]", "", nodes[i].get("name", "").lower()) for i in skin["joints"]]
    masks = {}
    for side in ("left", "right"):
        indices = [i for i, name in enumerate(names)
                   if any(name.endswith(side + part) for part in ("foot", "toe", "toebase", "toeend"))
                   or any(name.endswith(part + side) for part in ("foot", "toe", "toebase", "toeend"))]
        mask = np.sum(np.where(np.isin(joints, indices), weights, 0), axis=1) >= .5
        masks[side] = mask
    require(not np.any(masks["left"] & masks["right"]), "Ambiguous foot mesh membership")
    positions = np.c_[pos, np.ones(len(pos))]
    batches = {}
    for clip, count in CLIPS.items():
        anim = next(a for a in g["animations"] if a["name"] == clip)
        tracks = []
        for c in anim["channels"]:
            sampler = anim["samplers"][c["sampler"]]
            require(sampler.get("interpolation", "LINEAR") == "LINEAR", "Unsupported interpolation")
            t = acc(sampler["input"]).ravel()
            v = acc(sampler["output"])
            kind = c["target"]["path"]
            require(kind in ("translation", "rotation", "scale"), "Unsupported animation target")
            tracks.append((c["target"]["node"], kind, t, v, Slerp(t, Rotation.from_quat(v)) if kind == "rotation" else None))
        duration = max(t[-1] for _, _, t, _, _ in tracks)
        require(np.isfinite(duration) and duration > 0, "Invalid duration")

        def pose(time):
            trs = [{k: np.array(n.get(k, default), float) for k, default in
                    (("translation", [0, 0, 0]), ("rotation", [0, 0, 0, 1]), ("scale", [1, 1, 1]))}
                   for n in nodes]
            for i, kind, t, v, spline in tracks:
                tt = np.clip(time, t[0], t[-1])
                trs[i][kind] = spline(tt).as_quat() if spline is not None else np.array(
                    [np.interp(tt, t, v[:, a]) for a in range(v.shape[1])])
            glob = {}

            def walk(i, parent):
                q = trs[i]
                m = np.eye(4)
                m[:3, :3] = Rotation.from_quat(q["rotation"]).as_matrix() * q["scale"]
                m[:3, 3] = q["translation"]
                glob[i] = parent @ m
                for child in nodes[i].get("children", []):
                    walk(child, glob[i])

            for i in g["scenes"][g.get("scene", 0)]["nodes"]:
                walk(i, np.eye(4))
            matrices = np.array([glob[i] for i in skin["joints"]]) @ ib
            blend = np.sum(matrices[joints] * weights[:, :, None, None], axis=1)
            points = np.einsum("nij,nj->ni", blend, positions)[:, :3]
            require(np.isfinite(points).all(), "Invalid deformed mesh")
            return points, glob[23][:3, 3]

        batches[clip] = [pose(duration * i / count) for i in range(count)]

    idle = batches["Idle_9"]
    ground = min(points[:, 1].min() for points, _ in idle)
    height = max(points[:, 1].max() for points, _ in idle) - ground
    require(np.isfinite(height) and height > 0, "Invalid idle body height")
    hip_ref = idle[0][1][1]
    rows = []
    for clip, poses in batches.items():
        for phase, (points, hip) in enumerate(poses):
            mesh = milli(points[:, 1].min() - ground, height)
            feet = {}
            for side, mask in masks.items():
                feet[side] = milli(points[mask, 1].min() - ground, height) if np.any(mask) else None
            rows.append({"clip": clip, "phase": phase, "meshClearanceMilli": mesh,
                         "leftClearanceMilli": feet["left"], "rightClearanceMilli": feet["right"],
                         "hipLiftMilli": milli(hip[1] - hip_ref, height), "classification": classify(mesh)})
    return {"status": "PASS", "sourceSha256": SOURCE, "sampleCount": len(rows),
            "leftFootVertices": int(masks["left"].sum()), "rightFootVertices": int(masks["right"].sum()),
            "rows": rows, "interpretation": "IDLE_PLANE_DIAGNOSTIC_ONLY", "visualApproval": "NOT_GRANTED"}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path, nargs="?")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        require(classify(6) == "ABOVE_IDLE_PLANE" and classify(-6) == "BELOW_IDLE_PLANE", "Classification")
        require(classify(5) == "NEAR_IDLE_PLANE" and milli(.025, 1) == 25, "Scale")
        require(sum(CLIPS.values()) == 32, "Sample count")
        print("CONTACT_MATH_SELF_TEST=PASS")
        return
    require(args.output is not None, "Output directory required")
    out = args.output.resolve()
    require(out != ROOT and ROOT not in out.parents and not out.exists(), "New external output directory required")
    require(not git("status", "--porcelain"), "Clean checkout required")
    sha = git("rev-parse", "HEAD")
    data = GLB.read_bytes()
    require(hashlib.sha256(data).hexdigest() == SOURCE, "Unexpected GLB source hash")
    require(len(data) >= 28 and data[:4] == b"glTF", "Invalid GLB")
    version, length = struct.unpack_from("<II", data, 4)
    require(version == 2 and length == len(data), "Invalid GLB header")
    n, kind = struct.unpack_from("<II", data, 12)
    require(kind == 0x4E4F534A, "Expected JSON chunk")
    g = json.loads(data[20:20+n])
    bn, bk = struct.unpack_from("<II", data, 20+n)
    require(bk == 0x004E4942 and 28+n+bn == len(data), "Expected exact BIN chunk")
    report = analyze(g, memoryview(data)[28+n:])
    report["revision"] = sha
    report["clean"] = not git("status", "--porcelain") and git("rev-parse", "HEAD") == sha
    require(report["sampleCount"] == 32, "Unexpected samples")
    if not report["clean"]:
        report["status"] = "FAIL"
    out.mkdir()
    with (out / "A01-CONTACT.json").open("x", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
        f.write("\n")
    print("CONTACT_DIAGNOSTIC=" + report["status"])
    if report["status"] != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
