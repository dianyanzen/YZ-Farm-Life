"""A01 v0.3 diagnostic sidecar; no pose edits, IK, runtime activation or overwrite."""
import argparse
import hashlib
import json
import struct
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
        for step in range(count):
            time=duration*step/count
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
        batches[clip]=poses
    raw_manifest=(render/'manifest.json').read_bytes(); m=json.loads(raw_manifest)
    if m['source_sha256']!=SOURCE or m['size']!=[512,512] or m['anchor_px']!=[256,448] or m['elevations']!=list(ELEVATIONS): raise ValueError('Unexpected render manifest')
    if any(abs(m['clip_duration_seconds'][c]-durations[c])>1e-6 for c in CLIPS): raise ValueError('Clip duration mismatch')
    expected={f'camera-{e:02}/A01-{c.lower()}-{d}-{i:02}.png' for e in ELEVATIONS for c,n in CLIPS.items() for d in VIEWS for i in range(n)}
    entries={f['file']:f for f in m['frames']}
    if len(m['frames'])!=384 or set(entries)!=expected: raise ValueError('Frame manifest mismatch')
    root=batches['Idle_9'][0][1][bone('Hips')][:3,3]; ground=min(p[:,1].min() for p,_ in batches['Idle_9'])
    origin=np.array([root[0],ground,root[2]])
    if not np.allclose(origin,m['ground_origin_world'],rtol=0,atol=1e-9): raise ValueError('Ground origin mismatch')
    scale=float(m['pixels_per_world_unit']); anchor=np.array(m['anchor_px'])
    idle_heights=[]
    for name,f in entries.items():
        path=render/name
        if hashlib.sha256(path.read_bytes()).hexdigest()!=f['sha256']: raise ValueError('Hash mismatch: '+name)
        with Image.open(path) as im:
            if im.size!=(512,512) or im.mode!='RGBA': raise ValueError('Invalid image: '+name)
            alpha=im.getchannel('A')
            if list(alpha.getbbox())!=f['alpha_bounds']: raise ValueError('Bounds mismatch: '+name)
            if name.startswith('camera-00/A01-idle_9-'):
                b=alpha.point(lambda a:255 if a>50 else 0).getbbox(); idle_heights.append(b[3]-b[1])
    display=29/float(np.median(idle_heights)); logical_per_unit=display*scale
    if not np.isfinite(logical_per_unit) or logical_per_unit<=0: raise ValueError('Invalid scale')
    threshold=.35; records=[]; stats={}
    for clip,poses in batches.items():
        previous={}; heights=[]; minimums=[]; contact_count=0; motion=[]; roots=[]
        for i,(p,glob) in enumerate(poses):
            hip=glob[bone('Hips')][:3,3]; roots.append(hip.tolist()); offset=np.array([hip[0],ground,hip[2]])
            feet={}; hands={}
            for side in SIDES:
                sole=p[masks[side+'sole']]; height=float(np.percentile(sole[:,1],5)-ground)*logical_per_unit
                minimum=float(sole[:,1].min()-ground)*logical_per_unit; minimums.append(minimum)
                toe=glob[bone(side+'ToeBase')][:3,3]-offset
                foot=glob[bone(side+'Foot')][:3,3]-offset
                grounded=abs(height)<=threshold; heights.append(height); contact_count+=int(grounded)
                shift=None
                if side in previous and grounded and previous[side][0]:
                    shift=float(np.linalg.norm((toe-previous[side][1])[[0,2]])*logical_per_unit); motion.append(shift)
                previous[side]=(grounded,toe)
                feet[side]=(foot,toe,height,minimum,grounded,shift)
                mat=glob[bone(side+'Hand')]; wrist=mat[:3,3]-offset
                center=p[masks[side+'hand']].mean(axis=0)-offset
                axes=mat[:3,:3]/np.linalg.norm(mat[:3,:3],axis=0)
                hands[side]=(wrist,center,axes)
            for e in ELEVATIONS:
                for d,yaw in VIEWS.items():
                    right,up,forward=camera(yaw,e)
                    def project(v): return (anchor+scale*np.array([v@right,-v@up])).tolist()
                    name=f'camera-{e:02}/A01-{clip.lower()}-{d}-{i:02}.png'
                    records.append({'file':name,'sha256':entries[name]['sha256'],'clip':clip,'frame_index':i,'direction':d,'elevation':e,'time_seconds':durations[clip]*i/len(poses),'ground_pivot_px':anchor.tolist(),'feet':{s:{'ankle_px':project(f),'toe_px':project(t),'sole_p05_height_logical_px':h,'sole_min_height_logical_px':mn,'near_ground_candidate':c,'consecutive_contact_toe_displacement_logical_px':v} for s,(f,t,h,mn,c,v) in feet.items()},'hands':{s:{'wrist_px':project(wr),'hand_centroid_proxy_px':project(ce),'local_axes_screen_px':[(scale*np.array([a@right,-a@up])).tolist() for a in ax.T],'centroid_view_depth':float(ce@forward)} for s,(wr,ce,ax) in hands.items()}})
        stats[clip]={'pose_count':len(poses),'near_ground_foot_samples':contact_count,'p05_threshold_sensitivity':{str(t):sum(abs(h)<=t for h in heights) for t in (.25,.35,.5,1.)},'sole_min_height_range_logical_px':[min(minimums),max(minimums)],'sampled_hip_span_logical_px':(np.ptp(np.array(roots),axis=0)*logical_per_unit).tolist(),'sole_p05_height_range_logical_px':[min(heights),max(heights)],'consecutive_contact_samples':len(motion),'max_toe_displacement_logical_px':max(motion,default=None)}
    return {'status':'DIAGNOSTIC_ONLY','source_sha256':SOURCE,'render_manifest_sha256':hashlib.sha256(raw_manifest).hexdigest(),'frame_count':len(records),'standing_reference_logical_px':29,'reference_alpha_threshold':50,'texture_to_logical_scale':display,'logical_px_per_world_unit':logical_per_unit,'near_ground_threshold_logical_px':threshold,'limitations':['Sole p05 is a weighted-vertex proxy, not physical ground contact.','Toe displacement is in-place motion, not runtime foot sliding; wrap and game movement not evaluated.','Hand centroid and wrist axes are not calibrated grip sockets or occlusion proof.','No IK or animation edits; no runtime or visual approval.'],'clips':stats,'frames':records}


def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('glb',type=Path); p.add_argument('render',type=Path); p.add_argument('output',type=Path); args=p.parse_args()
    report=inspect(args.glb,args.render)
    with args.output.open('x',encoding='utf-8') as f: json.dump(report,f,indent=2,allow_nan=False); f.write('\n')
    print(json.dumps({k:v for k,v in report.items() if k!='frames'},indent=2))

if __name__=='__main__': main()
