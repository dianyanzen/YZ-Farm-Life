"""Recover only the known completed A01 contact render; no rerender, source edit or release approval."""
import argparse
import hashlib
import json
import shutil
import subprocess
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RENDER_SHA = "637d4c9996fdd4af0c84b79774e8cb14b8f99074"
RENDER_BLOB = "f0586f4558db65dc1ead512751b7dcf7140e0801"
SOURCE = "f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53"
OLD_RUN = "YZ-QA-a01-contact-pilot-2026-12-03T04-35-01-623Z-637d4c9996fd-ce4c5db2"
OLD_EVIDENCE = "4bd79fd91ff0a57551889abc3239e66dcb488590"
GLB = ROOT / "game-assets/candidates/characters/A01-v2/rigged-3d/20261202/yanzen-master-v2-rigged.glb"
CLIPS = {"idle_9": 8, "walking": 12, "running": 12}
DIRECTIONS = ("front", "back", "left", "right")


def require(ok, code):
    if not ok:
        raise ValueError(code)


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_file(path, limit):
    require(path.resolve() == path and path.is_file() and not path.is_symlink(), "UNSAFE_INPUT_PATH")
    require(0 < path.stat().st_size <= limit, "INPUT_SIZE_INVALID")
    return path.read_bytes()


def expected_files():
    return {f"camera-25/A01-{clip}-{d}-{i:02}.png"
            for clip, count in CLIPS.items() for d in DIRECTIONS for i in range(count)}


def review_files():
    return {f"camera-25/A01-{clip}-{d}-{phase}.png"
            for clip, phase in (("walking", "00"), ("running", "02"), ("running", "08")) for d in DIRECTIONS}


def validate_calibration(cal):
    require(isinstance(cal, dict) and set(cal) == {"Walking", "Running"}, "CALIBRATION_MISSING")
    keys = ("offsetMilli", "denseBeforeMinMilli", "denseBeforeMaxMilli", "denseAfterMinMilli", "denseAfterMaxMilli")
    for row in cal.values():
        require(all(type(row.get(k)) is int and abs(row[k]) <= 1000 for k in keys), "CALIBRATION_METRIC_INVALID")
        require(row.get("relativeMotionPreserved") is True and row["offsetMilli"] == row["denseBeforeMinMilli"]
                and abs(row["offsetMilli"]) <= 100 and row["denseAfterMinMilli"] == 0
                and abs(row["denseBeforeMaxMilli"] - row["denseBeforeMinMilli"] - row["denseAfterMaxMilli"]) <= 1,
                "CALIBRATION_INVARIANT_FAILED")
        values = row.get("sampledAfterMilli")
        require(isinstance(values, list) and len(values) == 12
                and all(type(v) is int and 0 <= v <= row["denseAfterMaxMilli"] + 1 for v in values),
                "CALIBRATION_SAMPLE_INVALID")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("output", type=Path)
    args = p.parse_args()
    out = args.output.resolve()
    require(out != ROOT and ROOT not in out.parents and not out.exists(), "OUTPUT_NOT_EXTERNAL_NEW")
    require(not git("status", "--porcelain"), "WORKTREE_DIRTY")
    sha = git("rev-parse", "HEAD")
    require(git("rev-parse", RENDER_SHA + ":tools/a01-glb-renderer/render_v02.py") == RENDER_BLOB, "RENDER_SOURCE_MISMATCH")
    require(subprocess.run(["git", "merge-base", "--is-ancestor", RENDER_SHA, sha], cwd=ROOT).returncode == 0,
            "RENDER_REVISION_NOT_ANCESTOR")
    require(digest(GLB.read_bytes()) == SOURCE, "GLB_HASH_MISMATCH")
    old = out.parent.parent / OLD_RUN
    detail = old / "detail"
    require(old.resolve() == old and detail.resolve() == detail, "UNSAFE_INPUT_PATH")
    prior = json.loads(read_file(old / "summary.json", 1024 * 1024))
    require(prior.get("testedSha") == RENDER_SHA and prior.get("profile") == "a01-contact-pilot"
            and prior.get("status") == "FAIL" and prior.get("exitCode") == 1
            and prior.get("runnerFailure") == "REPORT_MISSING_OR_MISMATCH"
            and prior.get("cleanBefore") is True and prior.get("cleanAfter") is True
            and prior.get("sameRevision") is True, "ORIGINAL_RUN_MISMATCH")
    stdout = read_file(old / "stdout.local.log", 1024 * 1024)
    stderr = read_file(old / "stderr.local.log", 1024 * 1024)
    require(b"Camera 25: 128 candidate frames" in stdout and b"128 candidate PNGs; visual QA pending" in stdout
            and b"TypeError: expected str, bytes or os.PathLike object, not ndarray" in stderr,
            "ORIGINAL_FAILURE_NOT_MATCHED")
    manifest_bytes = read_file(detail / "manifest.json", 1024 * 1024)
    m = json.loads(manifest_bytes)
    require(m.get("mode") == "CONTACT_CALIBRATION_PILOT" and m.get("status") == "EXPERIMENTAL_CANDIDATE"
            and m.get("source_sha256") == SOURCE and m.get("size") == [512, 512]
            and m.get("anchor_px") == [256, 448] and m.get("elevations") == [25]
            and m.get("supersample") == 2 and m.get("dense_samples_per_gait") == 121
            and m.get("visual_qa") == "PENDING", "MANIFEST_MISMATCH")
    validate_calibration(m["clip_calibration"])
    frames = m["frames"]
    require(len(frames) == 128 and {r["file"] for r in frames} == expected_files(), "FRAME_SET_MISMATCH")
    require({f.relative_to(detail).as_posix() for f in detail.rglob("*.png")} == expected_files(), "PNG_INVENTORY_MISMATCH")
    require(len({r["sha256"] for r in frames}) == 128, "DUPLICATE_FRAME_HASH")
    samples = {}
    import io
    for row in frames:
        data = read_file(detail / row["file"], 4 * 1024 * 1024)
        require(digest(data) == row["sha256"], "FRAME_HASH_MISMATCH")
        with Image.open(io.BytesIO(data)) as im:
            require(im.format == "PNG" and im.mode == "RGBA" and im.size == (512, 512)
                    and getattr(im, "n_frames", 1) == 1, "FRAME_FORMAT_INVALID")
            im.load()
            alpha = im.getchannel("A")
            bounds = alpha.getbbox()
            require(bounds is not None and list(bounds) == row["alpha_bounds"]
                    and min(bounds[:2]) > 0 and max(bounds[2:]) < 512
                    and alpha.getextrema()[0] == 0 and alpha.getextrema()[1] > 0, "FRAME_ALPHA_INVALID")
        if row["file"] in review_files():
            samples[row["file"]] = data
    require(len(samples) == 12, "REVIEW_SET_MISSING")
    require(not git("status", "--porcelain") and git("rev-parse", "HEAD") == sha, "CHECKOUT_CHANGED")
    out.mkdir()
    (out / "camera-25").mkdir()
    for name, data in samples.items():
        with (out / name).open("xb") as f:
            f.write(data)
    report = {"revision": sha, "status": "PASS", "clean": True, "sourceSha256": SOURCE,
              "frameCount": 128, "camera": 25, "size": [512, 512], "anchor": [256, 448],
              "denseSamplesPerGait": 121, "calibration": m["clip_calibration"], "frames": frames,
              "sourceRenderRevision": RENDER_SHA, "originalEvidenceCommit": OLD_EVIDENCE,
              "recoveryMode": "VALIDATE_EXISTING_OUTPUT_NO_RERENDER",
              "originalManifestSha256": digest(manifest_bytes), "visualApproval": "NOT_GRANTED"}
    with (out / "CONTACT-CALIBRATION.json").open("x", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
        f.write("\n")
    print("RECOVERED_PNG=128 | REVIEW_PNG=12 | NO_RERENDER")


if __name__ == "__main__":
    main()
