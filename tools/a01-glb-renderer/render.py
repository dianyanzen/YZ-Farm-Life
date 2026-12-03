import argparse, json, struct, io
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
    args=parser.parse_args()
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
    for clip,count in [('Walking',12),('Running',12),('Idle_9',8)]:
        anim=next(a for a in g['animations'] if a['name']==clip)
        tracks=[]
        for c in anim['channels']:
            s=anim['samplers'][c['sampler']]
            if s.get('interpolation','LINEAR')!='LINEAR': raise ValueError('Unsupported interpolation')
            t=acc(s['input']).ravel(); val=acc(s['output']); path=c['target']['path']
            tracks.append((c['target']['node'],path,t,val,Slerp(t,Rotation.from_quat(val)) if path=='rotation' else None))
        duration=max(t[-1] for _,_,t,_,_ in tracks)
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
        root=poses[0][2]
        batches[clip]=[(p-np.array([h[0]-root[0],0,h[2]-root[2]]),n) for p,n,h in poses]
    low=min(p[:,1].min() for poses in batches.values() for p,n in poses)
    high=max(p[:,1].max() for poses in batches.values() for p,n in poses)
    scale=440/(high-low)
    args.output.mkdir(parents=True,exist_ok=True)
    for clip,poses in batches.items():
        for name,angle in [('front',0),('back',180),('left',90),('right',-90)]:
            a=np.deg2rad(angle); right=np.array([np.cos(a),0,-np.sin(a)]); forward=np.array([np.sin(a),0,np.cos(a)])
            light=forward*.7+np.array([0,.7,0])-right*.3; light/=np.linalg.norm(light)
            for i,(p,n) in enumerate(poses):
                pp=np.column_stack([256+(p@right)*scale,480-(p[:,1]-low)*scale,p@forward])
                shade=.72+.28*np.maximum(0,n@light)
                im=Image.fromarray(raster(pp,uv,shade,faces,tex,512))
                if im.getbbox() is None: raise ValueError('Empty frame')
                im.save(args.output/f'A01-{clip.lower()}-{name}-{i:02}.png')

if __name__=='__main__':
    main()
