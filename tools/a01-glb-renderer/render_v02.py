import argparse, json, struct, io, hashlib, os, subprocess
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):
    os.environ[key]='2'
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation, Slerp
from numba import njit

@njit
def raster(p, uv, shade, faces, tex, size):
    out=np.zeros((size,size,4),np.uint8)
    depth=np.full((size,size),-1e10)
    for a,b,c in faces:
        x0,y0,z0=p[a]; x1,y1,z1=p[b]; x2,y2,z2=p[c]
        den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
        if abs(den)<1e-8: continue
        for y in range(max(0,int(np.floor(min(y0,y1,y2)))),min(size,int(np.ceil(max(y0,y1,y2)))+1)):
            for x in range(max(0,int(np.floor(min(x0,x1,x2)))),min(size,int(np.ceil(max(x0,x1,x2)))+1)):
                u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den
                v=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den
                w=1-u-v
                if min(u,v,w)<0: continue
                z=u*z0+v*z1+w*z2
                if z<=depth[y,x]: continue
                tx=int((u*uv[a,0]+v*uv[b,0]+w*uv[c,0])%1*tex.shape[1])
                ty=int((u*uv[a,1]+v*uv[b,1]+w*uv[c,1])%1*tex.shape[0])
                s=u*shade[a]+v*shade[b]+w*shade[c]
                depth[y,x]=z
                for k in range(3): out[y,x,k]=min(255,tex[ty,tx,k]*s)
                out[y,x,3]=255
    return out

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('glb',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--supersample',type=int,choices=(1,2),default=2)
    parser.add_argument('--contact-pilot',action='store_true',help='Experimental constant clip ground calibration at camera 25; never canonical')
    args=parser.parse_args()
    repo_root=Path(__file__).resolve().parents[2]
    def git(*items):
        return subprocess.check_output(['git',*items],cwd=repo_root,text=True).strip()
    if args.contact_pilot:
        target=args.output.resolve()
        if target==repo_root or repo_root in target.parents or git('status','--porcelain'):
            raise ValueError('Pilot requires clean checkout and external output')
        revision=git('rev-parse','HEAD')
    source_hash=hashlib.sha256(args.glb.read_bytes()).hexdigest()
    if source_hash!='f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53':
        raise ValueError('Unsupported A01 source GLB')
    if args.output.exists():
        raise FileExistsError('Use a new output directory')
    with args.glb.open('rb') as f:
        if f.read(4)!=b'glTF': raise ValueError('Not GLB')
        f.read(8)
        n,_=struct.unpack('<II',f.read(8)); g=json.loads(f.read(n))
        n,_=struct.unpack('<II',f.read(8)); binary=f.read(n)
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]
        k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        dt=np.dtype({5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']])
        return np.ndarray((a['count'],k),dtype=dt,buffer=binary,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
    pos,norm,uv,j,w=[acc(i) for i in (0,1,2,4,5)]
    faces=acc(6).reshape(-1,3)
    skin=g['skins'][0]
    ib=acc(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    v=g['bufferViews'][g['images'][g['textures'][0]['source']]['bufferView']]
    offset=v.get('byteOffset',0)
    tex=np.array(Image.open(io.BytesIO(binary[offset:offset+v['byteLength']])).convert('RGBA'))
    nodes=g['nodes']
    batches={}
    durations={}
    dense_min={}
    dense_max={}
    for clip,count in [('Walking',12),('Running',12),('Idle_9',8)]:
        anim=next(a for a in g['animations'] if a['name']==clip)
        tracks=[]
        for c in anim['channels']:
            s=anim['samplers'][c['sampler']]
            if s.get('interpolation','LINEAR')!='LINEAR': raise ValueError('Unsupported interpolation')
            t=acc(s['input']).ravel(); val=acc(s['output']); path=c['target']['path']
            tracks.append((c['target']['node'],path,t,val,Slerp(t,Rotation.from_quat(val)) if path=='rotation' else None))
        duration=max(t[-1] for _,_,t,_,_ in tracks)
        durations[clip]=float(duration)
        def pose(time):
            trs=[{k:np.array(n.get(k,d),float) for k,d in [('translation',[0,0,0]),('rotation',[0,0,0,1]),('scale',[1,1,1])]} for n in nodes]
            for i,k,t,v,s in tracks:
                tt=np.clip(time,t[0],t[-1])
                trs[i][k]=s(tt).as_quat() if s else np.array([np.interp(tt,t,v[:,a]) for a in range(v.shape[1])])
            glob={}
            def walk(i,parent):
                q=trs[i]; m=np.eye(4)
                m[:3,:3]=Rotation.from_quat(q['rotation']).as_matrix()*q['scale']; m[:3,3]=q['translation']
                glob[i]=parent@m
                for c in nodes[i].get('children',[]): walk(c,glob[i])
            for i in g['scenes'][g.get('scene',0)]['nodes']: walk(i,np.eye(4))
            mats=np.array([glob[i] for i in skin['joints']])@ib
            blend=np.sum(mats[j]*w[:,:,None,None],axis=1)
            pp=np.einsum('nij,nj->ni',blend,np.c_[pos,np.ones(len(pos))])[:,:3]
            nn=np.einsum('nij,nj->ni',blend[:,:3,:3],norm)
            nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
            return pp,nn,glob[23][:3,3]
        poses=[pose(duration*i/count) for i in range(count)]
        batches[clip]=poses
        if args.contact_pilot:
            # Sample without retaining full mesh batches. Include exact exported phases.
            lows=[float(pose(duration*i/120)[0][:,1].min()) for i in range(121)]
            lows.extend(float(p[:,1].min()) for p,n,h in poses)
            dense_min[clip],dense_max[clip]=min(lows),max(lows)
    # One world origin and ground plane across all three clips.
    hip_origin=batches['Idle_9'][0][2]
    ground=min(p[:,1].min() for p,n,h in batches['Idle_9'])
    origin=np.array([hip_origin[0],ground,hip_origin[2]])
    batches={clip:[(p-np.array([h[0]-hip_origin[0],0,h[2]-hip_origin[2]])-origin,n)
                   for p,n,h in poses] for clip,poses in batches.items()}
    directions=[('front',0),('back',180),('left',90),('right',-90)]
    elevations=(0,15,25)
    anchor=(256,448)
    def camera(yaw,elevation):
        a,e=np.deg2rad([yaw,elevation])
        right=np.array([np.cos(a),0,-np.sin(a)])
        horizontal=np.array([np.sin(a),0,np.cos(a)])
        vertical=np.array([0.,1.,0.])
        return right,vertical*np.cos(e)-horizontal*np.sin(e),horizontal*np.cos(e)+vertical*np.sin(e)
    # Fit once across every pose and view, not per frame or camera.
    limits=[]
    for elevation in elevations:
        for _,yaw in directions:
            right,up,_=camera(yaw,elevation)
            for poses in batches.values():
                for p,_ in poses:
                    x,y=p@right,p@up
                    for extent,room in [(x.max(),240),(-x.min(),240),(y.max(),432),(-y.min(),48)]:
                        if extent>0: limits.append(room/extent)
    height=max(p[:,1].max() for poses in batches.values() for p,n in poses)
    scale=float(min(400/height,min(limits)))
    if not np.isfinite(scale) or scale<=0: raise ValueError('Invalid calibration')
    calibration={}
    if args.contact_pilot:
        # Fit the unmodified reference once, then use that same scale. Idle is unchanged.
        idle_height=max(p[:,1].max() for p,n in batches['Idle_9'])
        for clip in ('Walking','Running'):
            shift=dense_min[clip]-ground
            if abs(shift)>idle_height*.10:
                raise ValueError('Excessive clip offset; rig review required')
            before=np.array([float(p[:,1].min()) for p,n in batches[clip]])
            batches[clip]=[(p-np.array([0,shift,0]),n) for p,n in batches[clip]]
            after=np.array([float(p[:,1].min()) for p,n in batches[clip]])
            if not np.allclose(before-before[0],after-after[0],atol=1e-8,rtol=0):
                raise RuntimeError('Vertical motion changed')
            milli=lambda v:int(round(float(v)*1000/idle_height))
            calibration[clip]={'offsetMilli':milli(shift),'denseBeforeMinMilli':milli(dense_min[clip]-ground),'denseBeforeMaxMilli':milli(dense_max[clip]-ground),'denseAfterMinMilli':0,'denseAfterMaxMilli':milli(dense_max[clip]-dense_min[clip]),'sampledAfterMilli':[milli(v) for v in after], 'relativeMotionPreserved':True}
        elevations=(25,)
    args.output.mkdir(parents=True,exist_ok=False)
    ss=args.supersample
    manifest={'status':'EXPERIMENTAL_CANDIDATE','source_sha256':source_hash,
              'size':[512,512],'anchor_px':list(anchor),'ground_origin_world':origin.tolist(),
              'pixels_per_world_unit':scale,'elevations':list(elevations),'supersample':ss,
              'clip_duration_seconds':durations,'visual_qa':'PENDING','frames':[]}
    if args.contact_pilot:
        manifest['mode']='CONTACT_CALIBRATION_PILOT'
        manifest['clip_calibration']=calibration
        manifest['dense_samples_per_gait']=121
    for elevation in elevations:
        folder=args.output/f'camera-{elevation:02}'
        folder.mkdir()
        for clip,poses in batches.items():
            for name,yaw in directions:
                right,up,forward=camera(yaw,elevation)
                horizontal=camera(yaw,0)[2]
                light=horizontal*.7+np.array([0,.7,0])-right*.3
                light/=np.linalg.norm(light)
                for i,(p,n) in enumerate(poses):
                    pp=np.column_stack([(anchor[0]+(p@right)*scale)*ss,
                                        (anchor[1]-(p@up)*scale)*ss,p@forward])
                    shade=.72+.28*np.maximum(0,n@light)
                    im=Image.fromarray(raster(pp,uv,shade,faces,tex,512*ss))
                    if ss>1:
                        im=im.convert('RGBa').resize((512,512),Image.Resampling.BOX).convert('RGBA')
                    alpha=im.getchannel('A')
                    bounds=alpha.getbbox()
                    if not bounds or min(bounds[:2])<=0 or max(bounds[2:])>=512 or alpha.getextrema()[0]!=0:
                        raise ValueError('Empty, clipped or opaque frame')
                    path=folder/f'A01-{clip.lower()}-{name}-{i:02}.png'
                    im.save(path)
                    manifest['frames'].append({'file':path.relative_to(args.output).as_posix(),
                        'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'alpha_bounds':list(bounds)})
        print(f'Camera {elevation}: 128 candidate frames',flush=True)
    expected=128 if args.contact_pilot else 384
    if len(manifest['frames'])!=expected or (args.contact_pilot and len({r['sha256'] for r in manifest['frames']})!=expected): raise RuntimeError('Unexpected frame count or duplicate pilot output')
    (args.output/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    print(f'{expected} candidate PNGs; visual QA pending')
    if args.contact_pilot:
        clean=git('status','--porcelain')=='' and git('rev-parse','HEAD')==revision
        report={'revision':revision,'status':'PASS' if clean else 'FAIL','clean':clean,'sourceSha256':source_hash,'frameCount':expected,'camera':25,'size':[512,512],'anchor':[256,448],'denseSamplesPerGait':121,'calibration':calibration,'frames':manifest['frames'],'visualApproval':'NOT_GRANTED'}
        (args.output/'CONTACT-CALIBRATION.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
        if not clean: raise SystemExit(1)

if __name__=='__main__':
    main()
