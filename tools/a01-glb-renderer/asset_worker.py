"""Offline candidate worker; no import, commit, cleanup or deployment."""
import argparse
import hashlib
import importlib.metadata
import json
import platform
import re
import subprocess
import sys
from pathlib import Path
from PIL import Image
from glb_profile import inspect

ROOT = Path(__file__).resolve().parent


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path, obj):
    with path.open('x', encoding='utf-8') as f:
        json.dump(obj, f, indent=2, allow_nan=False)
        f.write('\n')


def verify(folder, cfg, ph, ss):
    m = json.loads((folder/'manifest.json').read_bytes())
    checks = {'status':'EXPERIMENTAL_CANDIDATE','visual_qa':'PENDING','owner_id':cfg['owner_id'],
              'source_sha256':cfg['source_sha256'],'profile_sha256':ph,'size':[512,512],
              'anchor_px':[256,448],'elevations':[0,15,25],'supersample':ss,
              'clip_mapping':cfg['clips'],'renderer':'profile_driven_v08b',
              'forward_yaw_degrees':cfg['forward_yaw_degrees'],
              'pixels_per_world_unit':cfg['pixels_per_world_unit'],
              'texture_to_logical_scale':cfg['standing_logical_px']/cfg['reference_texture_height_px']}
    for k,v in checks.items():
        require(m[k]==v, 'Manifest mismatch: '+k)
    expected = {f"camera-{e:02}/{cfg['owner_id']}-{c['name'].lower()}-{d}-{i:02}.png":(c['name'],i)
                for e in (0,15,25) for c in cfg['clips'].values()
                for d in ('front','back','left','right') for i in range(c['frames'])}
    entries = {f['file']:f for f in m['frames']}
    require(len(m['frames'])==len(expected)==len(entries) and set(entries)==set(expected), 'Frame set mismatch')
    actual = {p.relative_to(folder).as_posix() for p in folder.rglob('*') if p.is_file()}
    require(actual==set(expected)|{'manifest.json'}, 'Unexpected output files')
    hashes = set()
    for name,(clip,index) in expected.items():
        f=entries[name]; p=folder/name
        require(not p.is_symlink() and p.resolve().is_relative_to(folder.resolve()), 'Unsafe output path')
        require((f['clip'],f['frame_index'])==(clip,index), 'Frame identity mismatch')
        require(digest(p)==f['sha256'], 'Hash mismatch: '+name)
        hashes.add(f['sha256'])
        with Image.open(p) as im:
            require(im.format=='PNG' and im.mode=='RGBA' and im.size==(512,512), 'Invalid PNG: '+name)
            alpha=im.getchannel('A'); bounds=alpha.getbbox()
            require(bounds and list(bounds)==f['alpha_bounds'] and min(bounds[:2])>0 and max(bounds[2:])<512 and alpha.getextrema()[0]==0, 'Invalid alpha: '+name)
    require(len(hashes)==len(expected), 'Duplicate PNG bytes: review required')
    return {'frames':len(expected),'unique_hashes':len(hashes),'manifest_sha256':digest(folder/'manifest.json')}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('glb',type=Path); p.add_argument('profile',type=Path); p.add_argument('output',type=Path)
    p.add_argument('--reference',type=Path,help='Optional same-model A01 v0.7 regression baseline')
    p.add_argument('--supersample',type=int,choices=(1,2),default=2)
    args=p.parse_args()
    glb=args.glb.resolve(); output=args.output.resolve()
    raw=args.profile.read_bytes(); cfg=json.loads(raw); ph=hashlib.sha256(raw).hexdigest()
    require(re.fullmatch(r'[A-Z][A-Z0-9_-]{0,31}',cfg['owner_id']) is not None, 'Invalid owner')
    require(set(cfg['clips'])=={'idle','walk','run'}, 'Invalid clip roles')
    require(not output.exists(), 'Use a new output directory')
    require(args.reference is None or cfg['owner_id']=='A01', 'A01-only reference comparator')
    pre=inspect(glb,cfg['bone_prefix'],cfg['source_sha256'])
    output.mkdir(parents=True,exist_ok=False)
    snapshot=output/'profile.json'
    with snapshot.open('xb') as f: f.write(raw)
    write_json(output/'GLB-PROFILE.json',pre)
    scripts={name:digest(ROOT/name) for name in ('asset_worker.py','glb_profile.py','render_profile_v08.py','compare_render.py')}
    frames=output/'frames'
    subprocess.run([sys.executable,str(ROOT/'render_profile_v08.py'),str(glb),str(frames),'--profile',str(snapshot),'--supersample',str(args.supersample)],check=True)
    result=verify(frames,cfg,ph,args.supersample)
    regression='NOT_RUN'
    if args.reference is not None:
        subprocess.run([sys.executable,str(ROOT/'compare_render.py'),str(args.reference.resolve()),str(frames),str(output/'REGRESSION-QA.json')],check=True)
        regression='PASS'
    require(digest(glb)==cfg['source_sha256'] and digest(snapshot)==ph, 'Input changed during run')
    require(all(digest(ROOT/name)==h for name,h in scripts.items()), 'Tool changed during run')
    report={'status':'TECHNICAL_QA_PASS','admission':'EXPERIMENTAL_CANDIDATE_ONLY','owner_id':cfg['owner_id'],
            'source_sha256':cfg['source_sha256'],'profile_sha256':ph,'tool_sha256':scripts,
            'environment':{'python':platform.python_version(),'platform':platform.platform(),
                           'packages':{name:importlib.metadata.version(name) for name in ('numpy','scipy','Pillow','numba','llvmlite')}},
            **result,'a01_pixel_regression':regression,'visual_qa':'PENDING','runtime_approval':'NOT_GRANTED',
            'limitations':['No independent NPC or retargeting validation implied.','No import, git commit, cleanup or deployment.','Failed runs may leave isolated files; only a completed WORKER-QA.json indicates technical completion.']}
    write_json(output/'WORKER-QA.json',report)
    print(json.dumps(report,indent=2))


if __name__=='__main__': main()
