"""A01 v0.7 candidate: overhead light and linear RGB bilinear sampling."""
import argparse, json, struct, io, hashlib, math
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
                tx=(u*uv[a,0]+v*uv[b,0]+w*uv[c,0])*tex.shape[1]-.5
                ty=(u*uv[a,1]+v*uv[b,1]+w*uv[c,1])*tex.shape[0]-.5
                ix=int(np.floor(tx)); iy=int(np.floor(ty))
                fx=tx-ix; fy=ty-iy
                x0t=ix%tex.shape[1]; x1t=(ix+1)%tex.shape[1]
                y0t=iy%tex.shape[0]; y1t=(iy+1)%tex.shape[0]
                s=u*shade[a]+v*shade[b]+w*shade[c]
                depth[y,x]=z
                for k in range(3):
                    c0=tex[y0t,x0t,k]*(1-fx)+tex[y0t,x1t,k]*fx
                    c1=tex[y1t,x0t,k]*(1-fx)+tex[y1t,x1t,k]*fx
                    linear=min(1.,max(0.,(c0*(1-fy)+c1*fy)*s))
                    srgb=12.92*linear if linear<=.0031308 else 1.055*linear**(1/2.4)-.055
                    out[y,x,k]=min(255,max(0,int(srgb*255+.5)))
                out[y,x,3]=255
    return out

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('glb',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--supersample',type=int,choices=(1,2),default=2)
    args=parser.parse_args()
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
    texture=g['textures'][0]
    sampler=g['samplers'][texture['sampler']]
    if sampler.get('wrapS',10497)!=10497 or sampler.get('wrapT',10497)!=10497:
        raise ValueError('Only repeat texture wrapping supported')
    rgba=np.array(Image.open(io.BytesIO(binary[offset:offset+v['byteLength']])).convert('RGBA'))
    if np.any(rgba[:,:,3]!=255): raise ValueError('Only opaque base-color texture supported')
    srgb=rgba[:,:,:3].astype(np.float32)/255
    tex=np.where(srgb<=.04045,srgb/12.92,((srgb+.055)/1.055)**2.4).astype(np.float32)
    nodes=g['nodes']
    batches={}
    durations={}
    dense={}
    names={node['name']:i for i,node in enumerate(nodes)}
    if names['mixamorig:Hips']!=23: raise ValueError('Unexpected hip joint')
    joint_nodes=np.array(skin['joints'])[j]
    masks={side:np.sum(w*np.isin(joint_nodes,[names['mixamorig:'+side+'Foot'],
                  names['mixamorig:'+side+'ToeBase']]),axis=1)>=.5 for side in ('Left','Right')}
    if any(mask.sum()<10 for mask in masks.values()): raise ValueError('Insufficient sole vertices')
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
        # Dense grid, source keyframes, export frames, and end of loop.
        times=np.unique(np.concatenate([np.linspace(0,duration,math.ceil(float(duration)*120)+1),
             np.array([duration*i/count for i in range(count)])]+[t for _,_,t,_,_ in tracks]))
        values=[]
        for time in times:
            p,_,_=pose(time)
            values.append([p[:,1].min(),*[np.percentile(p[mask,1],5) for mask in masks.values()]])
        dense[clip]=np.array(values)
    # One world origin and ground plane across all three clips.
    root=batches['Idle_9'][0][2]
    ground=min(p[:,1].min() for p,n,h in batches['Idle_9'])
    origin=np.array([root[0],ground,root[2]])
    batches={clip:[(p-np.array([h[0]-root[0],0,h[2]-root[2]])-origin,n)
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
    if not np.isclose(scale,224.35670441666636,rtol=0,atol=1e-7):
        raise ValueError('Unexpected baseline scale')
    # Keep baseline size and anchor. Never normalize individual poses.
    logical=scale*29/386
    offsets={}
    diagnostics={}
    for clip,values in dense.items():
        h=(values-ground)*logical
        lower=0. if clip=='Idle_9' else max(0.,float(h[:,0].min()))
        if lower>.75: raise ValueError('Correction exceeds conservative limit: '+clip)
        if float(h[:,0].min()-lower)<-.01: raise ValueError('Sampled penetration exceeds tolerance: '+clip)
        offsets[clip]=lower/logical
        diagnostics[clip]={'samples':len(h),'downward_offset_logical_px':lower,
            'min_mesh_before':float(h[:,0].min()),'min_mesh_after':float(h[:,0].min()-lower),
            'sole_p05_min_before':float(h[:,1:].min()),'sole_p05_min_after':float(h[:,1:].min()-lower),
            'sole_p05_max_before':float(h[:,1:].max()),'sole_p05_max_after':float(h[:,1:].max()-lower),
            'near_ground_before':int((np.abs(h[:,1:])<=.35).sum()),
            'near_ground_after':int((np.abs(h[:,1:]-lower)<=.35).sum())}
    batches={clip:[(p-np.array([0.,offsets[clip],0.]),n) for p,n in poses]
             for clip,poses in batches.items()}
    args.output.mkdir(parents=True,exist_ok=False)
    ss=args.supersample
    manifest={'status':'EXPERIMENTAL_CANDIDATE','source_sha256':source_hash,
              'size':[512,512],'anchor_px':list(anchor),'ground_origin_world':origin.tolist(),
              'pixels_per_world_unit':scale,'elevations':list(elevations),'supersample':ss,
              'clip_duration_seconds':durations,'visual_qa':'PENDING','frames':[],
              'ground_calibration':'constant_clip_offset_v04',
              'quality_profile':'v07_overhead_bilinear_linear_rgb',
              'lighting':{'direction_model':[0,1,0],'ambient':.8,'diffuse':.2,'space':'linear_rgb'},
              'texture_sampling':'bilinear_repeat_no_mipmaps','source_alpha':'opaque',
              'texture_to_logical_scale':29/386,'offset_world_units':offsets,
              'diagnostics':diagnostics,'contact_threshold_logical_px':.35,
              'limitations':['Sampled mesh floor bound, not continuous collision guarantee.',
                             'Near-ground samples are not proven support phases.',
                             'No IK, runtime sliding or grip approval.']}
    for elevation in elevations:
        folder=args.output/f'camera-{elevation:02}'
        folder.mkdir()
        for clip,poses in batches.items():
            for name,yaw in directions:
                right,up,forward=camera(yaw,elevation)
                # Overhead light is invariant to yaw and camera elevation.
                light=np.array([0.,1.,0.])
                for i,(p,n) in enumerate(poses):
                    pp=np.column_stack([(anchor[0]+(p@right)*scale)*ss,
                                        (anchor[1]-(p@up)*scale)*ss,p@forward])
                    shade=.8+.2*np.maximum(0,n@light)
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
                        'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'alpha_bounds':list(bounds),
                        'clip':clip,'frame_index':i,
                        'landmark_delta_px':[0.,float(offsets[clip]*scale*np.cos(np.deg2rad(elevation)))],
                        'view_depth_delta_world':float(-offsets[clip]*np.sin(np.deg2rad(elevation)))})
        print(f'Camera {elevation}: 128 candidate frames',flush=True)
    if len(manifest['frames'])!=384: raise RuntimeError('Unexpected frame count')
    (args.output/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(diagnostics,indent=2))
    print('384 candidate PNGs; visual QA pending')

if __name__=='__main__':
    main()
