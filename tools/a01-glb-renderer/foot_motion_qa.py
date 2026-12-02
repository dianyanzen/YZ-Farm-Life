"""A01 v0.5 foot-motion diagnostics; no gameplay speed changes or IK."""
import argparse
import hashlib
import json
import struct
import math
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation, Slerp
from PIL import Image

SOURCE = 'f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53'
CLIPS = {'Idle_9': 8, 'Walking': 12, 'Running': 12}
VIEWS = {'front': 0, 'back': 180, 'left': 90, 'right': -90}
ELEVATIONS = (0, 15, 25)
SIDES = ('Left', 'Right')


def camera(yaw, elevation):
    a, e = np.deg2rad([yaw, elevation])
    right = np.array([np.cos(a), 0, -np.sin(a)])
    forward = np.array([np.sin(a), 0, np.cos(a)])
    return right, np.array([0., 1., 0.])*np.cos(e)-forward*np.sin(e), forward*np.cos(e)+np.array([0., 1., 0.])*np.sin(e)


def inspect(glb, render):
    raw = glb.read_bytes()
    if hashlib.sha256(raw).hexdigest() != SOURCE:
        raise ValueError('Unsupported source GLB')
    magic, version, length = struct.unpack_from('<4sII', raw)
    if (magic, version, length) != (b'glTF', 2, len(raw)):
        raise ValueError('Invalid GLB header')
    n, kind = struct.unpack_from('<I4s', raw, 12)
    if kind != b'JSON': raise ValueError('Missing JSON')
    g = json.loads(raw[20:20+n])
    size, kind = struct.unpack_from('<I4s', raw, 20+n)
    if kind != b'BIN\0' or 28+n+size != len(raw): raise ValueError('Invalid BIN')
    binary = raw[28+n:]
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]
        k = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        dt = np.dtype({5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']])
        return np.ndarray((a['count'],k),dtype=dt,buffer=binary,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
    nodes = g['nodes']; skin = g['skins'][0]
    names = {n['name']:i for i,n in enumerate(nodes)}
    def bone(name): return names['mixamorig:'+name]
    attrs = g['meshes'][0]['primitives'][0]['attributes']
    pos,j,w = [acc(attrs[key]) for key in ('POSITION','JOINTS_0','WEIGHTS_0')]
    ib = acc(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    joint_nodes = np.array(skin['joints'])[j]
    masks = {}
    for side in SIDES:
        for part, bones in [('sole',[side+'Foot',side+'ToeBase']),('hand',[side+'Hand'])]:
            masks[side+part] = np.sum(w*np.isin(joint_nodes,[bone(x) for x in bones]),axis=1)>=.5
            if masks[side+part].sum()<10: raise ValueError('Insufficient weighted mesh vertices')
    batches = {}; durations = {}
    for clip,count in CLIPS.items():
        anim = next(a for a in g['animations'] if a['name']==clip)
        tracks=[]
        for c in anim['channels']:
            s=anim['samplers'][c['sampler']]; path=c['target']['path']
            if s.get('interpolation','LINEAR')!='LINEAR': raise ValueError('Unsupported interpolation')
            t=acc(s['input']).ravel(); val=acc(s['output'])
            tracks.append((c['target']['node'],path,t,val,Slerp(t,Rotation.from_quat(val)) if path=='rotation' else None))
        duration=float(max(t[-1] for _,_,t,_,_ in tracks)); durations[clip]=duration
        poses=[]
        times=np.linspace(0,duration,math.ceil(duration*120)+1)
        for time in times:
            trs=[{k:np.array(n.get(k,d),float) for k,d in [('translation',[0,0,0]),('rotation',[0,0,0,1]),('scale',[1,1,1])]} for n in nodes]
            for i,k,t,v,s in tracks:
                tt=np.clip(time,t[0],t[-1]); trs[i][k]=s(tt).as_quat() if s else np.array([np.interp(tt,t,v[:,a]) for a in range(v.shape[1])])
            glob={}
            def walk(i,parent):
                q=trs[i]; m=np.eye(4); m[:3,:3]=Rotation.from_quat(q['rotation']).as_matrix()*q['scale']; m[:3,3]=q['translation']; glob[i]=parent@m
                for child in nodes[i].get('children',[]): walk(child,glob[i])
            for i in g['scenes'][g.get('scene',0)]['nodes']: walk(i,np.eye(4))
            mats=np.array([glob[i] for i in skin['joints']])@ib
            blend=np.sum(mats[j]*w[:,:,None,None],axis=1)
            p=np.einsum('nij,nj->ni',blend,np.c_[pos,np.ones(len(pos))])[:,:3]
            poses.append((p,glob))
        batches[clip]=(times,poses)
    raw_manifest=(render/'manifest.json').read_bytes(); m=json.loads(raw_manifest)
    if m['source_sha256']!=SOURCE or m['ground_calibration']!='constant_clip_offset_v04':
        raise ValueError('Expected v0.4 manifest')
    scale=float(m['pixels_per_world_unit']); logical=scale*29/386
    if not np.isclose(scale,224.35670441666636,rtol=0,atol=1e-7): raise ValueError('Scale mismatch')
    ground=float(m['ground_origin_world'][1])
    if not np.isclose(ground,min(p[:,1].min() for p,_ in batches['Idle_9'][1]),atol=.01,rtol=0):
        raise ValueError('Idle ground mismatch')
    expected={f'camera-{e:02}/A01-{c.lower()}-{d}-{i:02}.png' for e in ELEVATIONS for c,n in CLIPS.items() for d in VIEWS for i in range(n)}
    if len(m['frames'])!=384 or {f['file'] for f in m['frames']}!=expected: raise ValueError('Frame set mismatch')
    for f in m['frames']:
        if hashlib.sha256((render/f['file']).read_bytes()).hexdigest()!=f['sha256']: raise ValueError('PNG hash mismatch')
    stats={}
    for clip,(times,poses) in batches.items():
        lower=float(m['offset_world_units'][clip])*logical
        if not 0<=lower<=.75 or (clip=='Idle_9' and lower!=0): raise ValueError('Invalid offset')
        if abs(m['clip_duration_seconds'][clip]-durations[clip])>1e-6: raise ValueError('Duration mismatch')
        heights=[]; toes=[]
        for p,glob in poses:
            hip=glob[bone('Hips')][:3,3]
            heights.append([(np.percentile(p[masks[s+'sole'],1],5)-ground)*logical-lower for s in SIDES])
            toes.append([(glob[bone(s+'ToeBase')][:3,3]-hip)[[0,2]]*logical for s in SIDES])
        h=np.asarray(heights); toe=np.asarray(toes); dt=float(times[1]-times[0]); vel=np.diff(toe,axis=0)/dt
        metrics={}
        for threshold in (.35,.5,1.):
            near=np.abs(h)<=threshold; mask=near[:-1]&near[1:]
            v=vel[mask]; n=len(v)
            # One nonnegative +Z forward speed, equal time intervals, no lateral correction.
            speed=max(0.,float(-v[:,1].mean())) if n else None
            rms=lambda a:float(np.sqrt(np.mean(np.sum(a*a,axis=1))))
            metrics[str(threshold)]={'intervals':n,'foot_seconds':n*dt,'candidate_forward_speed_logical_px_s':speed,
                'in_place_rms_px_s':rms(v) if n else None,
                'candidate_residual_rms_px_s':rms(v+np.array([0.,speed])) if n else None,
                'lateral_rms_px_s':float(np.sqrt(np.mean(v[:,0]**2))) if n else None}
        stats[clip]={'sample_count':len(times),'duration_seconds':durations[clip],'ground_offset_logical_px':lower,
            'endpoint_to_start_toe_delta_logical_px':np.linalg.norm(toe[-1]-toe[0],axis=1).tolist(),
            'thresholds':metrics}
    return {'status':'DIAGNOSTIC_ONLY','source_sha256':SOURCE,'render_manifest_sha256':hashlib.sha256(raw_manifest).hexdigest(),
        'sample_rate_min_hz':120,'clips':stats,'limitations':['Near-ground weighted mesh p05 and toe joint are contact proxies, not support proof.','+Z forward assumed from front-view calibration; verify orientation in game.','Fit is in model horizontal plane, not game screen projection.','No speed or pose changes, no IK, no runtime pass.']}


def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('glb',type=Path); p.add_argument('render',type=Path); p.add_argument('output',type=Path); args=p.parse_args()
    report=inspect(args.glb,args.render)
    with args.output.open('x',encoding='utf-8') as f: json.dump(report,f,indent=2,allow_nan=False); f.write('\n')
    print(json.dumps(report,indent=2))

if __name__=='__main__': main()
