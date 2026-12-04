"""Read-only A01 pilot gate: inventory, all frames, and all locomotion clips.
Run from any directory: python audit_locomotion.py REPOSITORY_ROOT
Not a Khronos, physical contact, visual or runtime approval.
"""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image
from a01_foot_contact_ik import Model, read

BASE = 'game-assets/candidates/characters/A01-v3/20261204'
SOURCE = '14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079'
COUNTS = {'Idle_9': 4, 'Walking': 8, 'Running': 8}
DIRECTIONS = ('front', 'back', 'left', 'right')

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def audit(root):
    root = root.resolve()
    base = root / BASE
    inventory = json.loads((base / 'qa/handoff-inventory.json').read_text())
    entries = inventory['files']
    require(len(entries) == inventory['file_count_excluding_inventory'] == 111, 'Inventory count')
    require(len({e['path'] for e in entries}) == len(entries), 'Duplicate inventory path')
    for e in entries:
        p = (root / e['path']).resolve()
        require(p.is_relative_to(root) and p.is_file(), 'Missing or unsafe inventory path')
        require(p.stat().st_size == e['bytes'] and digest(p) == e['sha256'], 'Inventory mismatch: ' + e['path'])
    folder = base / 'pilot25'
    manifest = json.loads((folder / 'manifest.json').read_text())
    require(manifest['source_sha256'] == SOURCE and manifest['status'] == 'PILOT_ONLY', 'Source/status')
    require(manifest['size'] == [512,512] and manifest['anchor_px'] == [256,448] and manifest['camera_elevation_deg'] == 25 and manifest['pixels_per_world_unit'] == 220, 'Calibration')
    expected = {(c,d,i) for c,n in COUNTS.items() for d in DIRECTIONS for i in range(n)}
    require(len(manifest['frames']) == manifest['frame_count'] == len(expected) == 80, 'Frame count')
    seen = set(); names = set(); margins = []
    for f in manifest['frames']:
        key = (f['clip'], f['direction'], f['index'])
        require(key in expected and key not in seen, 'Invalid/duplicate slot')
        seen.add(key)
        name = f'A01-{key[0].lower()}-{key[1]}-{key[2]:02}.png'
        require(f['file'] == name, 'Frame name')
        names.add(name); p = folder / name
        require(digest(p) == f['sha256'], 'Frame digest: ' + name)
        with Image.open(p) as im:
            require(im.mode == 'RGBA' and im.size == (512,512), 'Frame format')
            alpha = im.getchannel('A'); b = alpha.getbbox()
            require(b is not None and list(b) == f['alpha_bounds'] and alpha.getextrema() == (0,255), 'Alpha metadata')
            margin = min(b[0],b[1],512-b[2],512-b[3]); require(margin > 0, 'Canvas clipping'); margins.append(margin)
    require(seen == expected and names == {p.name for p in folder.glob('*.png')}, 'Frame inventory')
    g,b,sha = read(base / 'rigged-3d/A01_V3_ContactIK_Candidate.glb')
    require(sha == SOURCE, 'GLB digest')
    model = Model(g,b)
    require({a['name'] for a in g['animations']} == set(COUNTS), 'Clip inventory')
    results = {}
    for anim in g['animations']:
        name = anim['name']; tracks = model.tracks(anim)
        duration = float(max(t[-1] for t,_,_,_ in tracks.values()))
        require(abs(duration - manifest['durations'][name]) < 1e-6, 'Clip duration')
        for (_,kind),(t,val,_,_) in tracks.items():
            require(np.isfinite(t).all() and np.isfinite(val).all() and (np.diff(t)>0).all(), 'Track data')
            if kind == 'rotation':
                require(np.max(np.abs(np.linalg.norm(val,axis=1)-1)) < 1e-3, 'Quaternion norm')
        g0,w0 = model.pose(tracks,0); g1,w1 = model.pose(tracks,duration)
        p0 = model.mesh(g0,w0); p1 = model.mesh(g1,w1)
        # Match the renderer: subtract horizontal hip motion only.
        p0 -= np.array([g0[23][0,3],0,g0[23][2,3]])
        p1 -= np.array([g1[23][0,3],0,g1[23][2,3]])
        delta = np.linalg.norm(p1-p0,axis=1)
        stats,_,_ = model.sample(tracks)
        require(stats['min_mesh_world'] >= -.001, 'Sampled ground penetration')
        results[name] = {'duration_seconds':duration,'tracks':len(tracks), 'loop_vertex_max_world':float(delta.max()), 'loop_vertex_rms_world':float(np.sqrt(np.mean(delta**2))), 'morph_weight_endpoints':[w0,w1], 'sampled_contact':stats}
    return {'status':'PILOT_INTEGRITY_PASS','inventory_files':len(entries),'frames':len(seen),'min_canvas_margin_px':min(margins),'source_sha256':sha,'clips':results,'limitations':['Loop displacement is descriptive, not an approval threshold.','Contact proxy is not game-speed calibration.','Khronos, self-intersection, visual and runtime QA not run.']}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root',type=Path)
    print(json.dumps(audit(parser.parse_args().root),indent=2))
