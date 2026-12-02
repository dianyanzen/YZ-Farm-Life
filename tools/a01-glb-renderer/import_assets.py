"""Import the A01 HD candidate archive; never delete source or overwrite assets."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import stat
import tempfile
import time
import zipfile
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / "game-assets/candidates/characters/A01-v2/hd-2d/20261202"
EXPECTED = {f"A01-{clip}-{direction}-{i:02}.png"
            for clip, count in (("idle_9", 8), ("walking", 12), ("running", 12))
            for direction in ("front", "back", "left", "right")
            for i in range(count)}
MAX_TOTAL = 64 * 1024 * 1024
MAX_FILE = 2 * 1024 * 1024
SOURCE_BLOB = "6822e6d3fb4bc37a9dbb999745c5ef67170cd067"

def inspect_archive(source):
    if source.stat().st_size > MAX_TOTAL:
        raise ValueError("Archive too large")
    raw = source.read_bytes()
    blob = hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()
    if blob != SOURCE_BLOB:
        raise ValueError("Archive differs from approved source blob")
    frames = {}
    seen = set()
    hashes = set()
    total = 0
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        for entry in z.infolist():
            name = entry.filename
            parts = name.rstrip("/").split("/")
            if (not name or any(p in ("", ".", "..") or not re.fullmatch(r"[A-Za-z0-9_.-]+", p) for p in parts)
                    or stat.S_ISLNK(entry.external_attr >> 16)):
                raise ValueError("Unsafe archive entry: " + name)
            if entry.is_dir():
                continue
            base = parts[-1]
            if base in seen:
                raise ValueError("Duplicate entry: " + base)
            seen.add(base)
            total += entry.file_size
            if total > MAX_TOTAL or entry.file_size > MAX_FILE:
                raise ValueError("Archive size limit exceeded")
            data = z.read(entry)
            if base.endswith(".json"):
                json.loads(data)
                continue
            if base not in EXPECTED:
                raise ValueError("Unexpected file: " + base)
            with Image.open(io.BytesIO(data)) as im:
                if im.format != "PNG" or im.size != (512, 512) or im.mode != "RGBA":
                    raise ValueError("Invalid PNG: " + base)
                im.load()
                alpha = im.getchannel("A")
                bounds = alpha.getbbox()
                if not bounds or min(bounds[:2]) <= 0 or max(bounds[2:]) >= 512:
                    raise ValueError("Empty or clipped frame: " + base)
                if alpha.getextrema()[0] != 0:
                    raise ValueError("Missing transparent background: " + base)
            digest = hashlib.sha256(data).hexdigest()
            if digest in hashes:
                raise ValueError("Duplicate frame content: " + base)
            hashes.add(digest)
            frames[base] = (data, digest, bounds)
    if set(frames) != EXPECTED:
        raise ValueError("Missing frames: " + str(sorted(EXPECTED - set(frames))))
    manifest = {"status": "EXPERIMENTAL_CANDIDATE", "source_git_blob": blob,
                "source_sha256": hashlib.sha256(raw).hexdigest(),
                "frame_count": len(frames), "visual_qa": "PENDING",
                "frames": [{"file": name, "sha256": digest, "alpha_bounds": bounds}
                           for name, (_, digest, bounds) in sorted(frames.items())]}
    return frames, manifest


def verify_existing(dest, frames, manifest):
    """Idempotent read-only recovery. No partial/foreign destination accepted."""
    if dest.is_symlink() or not dest.is_dir():
        raise ValueError("Candidate destination is not a normal directory")
    expected = set(frames) | {"manifest.json"}
    if {p.name for p in dest.iterdir()} != expected:
        raise ValueError("Existing candidate file set differs")
    for name, (_, digest, _) in frames.items():
        path = dest / name
        if path.is_symlink() or not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError("Existing candidate differs: " + name)
    path = dest / "manifest.json"
    if path.is_symlink() or not path.is_file():
        raise ValueError("Invalid existing manifest")
    expected_manifest = json.loads(json.dumps(manifest))
    if json.loads(path.read_text(encoding="utf-8")) != expected_manifest:
        raise ValueError("Existing manifest differs")
    return True

def publish_stage(stage, dest):
    """Retry transient Windows directory locks, never replace an existing target."""
    for attempt in range(5):
        if dest.exists() or dest.is_symlink():
            raise FileExistsError("Destination appeared during import")
        try:
            os.rename(stage, dest)
            return
        except PermissionError:
            if attempt == 4:
                raise
            time.sleep(0.15 * (2 ** attempt))

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", type=Path, default=ROOT / "tmp/A01-HD-128-frames.zip")
    p.add_argument("--apply", action="store_true", help="Write candidate files; default dry run")
    args = p.parse_args()
    frames, manifest = inspect_archive(args.source)
    print(json.dumps(manifest, indent=2))
    if not args.apply:
        return
    if not DEST.resolve().is_relative_to(ROOT.resolve()):
        raise ValueError("Destination escapes repository")
    if DEST.exists() or DEST.is_symlink():
        verify_existing(DEST, frames, manifest)
        print("Existing 128 candidate files and manifest verified; no write or deletion.")
        return
    DEST.parent.mkdir(parents=True, exist_ok=True)
    stage = Path(tempfile.mkdtemp(prefix=".a01-import-", dir=DEST.parent))
    try:
        for name, (data, digest, _) in frames.items():
            target = stage / name
            target.write_bytes(data)
            if hashlib.sha256(target.read_bytes()).hexdigest() != digest:
                raise IOError("Write verification failed: " + name)
        (stage / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        publish_stage(stage, DEST)
    finally:
        if stage.exists():
            shutil.rmtree(stage)
    print("Imported 128 candidate frames. Source retained. No git commit or deployment.")

if __name__ == "__main__":
    main()
