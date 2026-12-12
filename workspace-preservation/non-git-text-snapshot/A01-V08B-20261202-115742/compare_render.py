"""Read-only regression comparison of two isolated candidate render folders."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image


def require(condition, message):
    if not condition:
        raise ValueError(message)


def compare(reference, candidate, reference_owner, candidate_owner):
    a=json.loads((reference/'manifest.json').read_bytes())
    b=json.loads((candidate/'manifest.json').read_bytes())
    keys=('size','anchor_px','ground_origin_world','pixels_per_world_unit','texture_to_logical_scale','offset_world_units','clip_duration_seconds','elevations','supersample','diagnostics','quality_profile')
    for key in keys:
        require(a[key]==b[key], 'Calibration mismatch: '+key)
    def index(manifest,owner):
        frames={}
        for f in manifest['frames']:
            path=Path(f['file'])
            require(len(path.parts)==2 and path.parts[0] in ('camera-00','camera-15','camera-25') and path.name.startswith(owner+'-') and path.suffix=='.png','Invalid frame path')
            key=path.parts[0]+'/'+path.name[len(owner)+1:]
            require(key not in frames,'Duplicate frame')
            frames[key]=f
        return frames
    old=index(a,reference_owner); new=index(b,candidate_owner)
    require(len(old)==len(new)==384 and set(old)==set(new),'Frame set mismatch')
    require(len({f['sha256'] for f in new.values()})==384,'Nonunique hashes')
    pixel_matches=hash_matches=alpha_matches=0
    for key in sorted(old):
        arrays=[]
        for root,f in ((reference,old[key]),(candidate,new[key])):
            path=root/f['file']
            require(hashlib.sha256(path.read_bytes()).hexdigest()==f['sha256'],'Hash mismatch: '+key)
            with Image.open(path) as im:
                require(im.format=='PNG' and im.mode=='RGBA' and im.size==(512,512),'Invalid PNG: '+key)
                require(list(im.getchannel('A').getbbox())==f['alpha_bounds'],'Bounds mismatch: '+key)
                arrays.append(np.array(im))
        for field in ('alpha_bounds','landmark_delta_px','view_depth_delta_world'):
            require(old[key][field]==new[key][field],'Frame metadata mismatch: '+key)
        hash_matches+=old[key]['sha256']==new[key]['sha256']
        alpha_matches+=np.array_equal(arrays[0][:,:,3],arrays[1][:,:,3])
        pixel_matches+=np.array_equal(*arrays)
    return {'status':'TECHNICAL_QA_PASS' if pixel_matches==384 else 'FAIL','frames':384,'pixel_identical':int(pixel_matches),'alpha_identical':int(alpha_matches),'sha256_identical':int(hash_matches),'calibration_preserved':True,'reference_manifest_sha256':hashlib.sha256((reference/'manifest.json').read_bytes()).hexdigest(),'candidate_manifest_sha256':hashlib.sha256((candidate/'manifest.json').read_bytes()).hexdigest(),'visual_qa':'PENDING'}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('reference',type=Path); p.add_argument('candidate',type=Path); p.add_argument('report',type=Path)
    p.add_argument('--reference-owner',default='A01'); p.add_argument('--candidate-owner',default='A01'); args=p.parse_args()
    result=compare(args.reference,args.candidate,args.reference_owner,args.candidate_owner)
    with args.report.open('x',encoding='utf-8') as f: json.dump(result,f,indent=2); f.write('\n')
    print(json.dumps(result,indent=2))
    if result['status']!='TECHNICAL_QA_PASS': raise SystemExit(1)

if __name__=='__main__': main()
