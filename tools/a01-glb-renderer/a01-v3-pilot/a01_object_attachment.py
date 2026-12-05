"""Read-only V3 attachment pilot using the exact existing 15px tool artwork.
No runtime asset admission. Preview-only depth billboard, not 3D prop collision.
"""
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from numba import njit
from a01_foot_contact_ik import Model, read
from a01_morph_preview_renderer import camera
EXPECTED='6d194b2cd5b0af971a3549944fa3e6489fb8a40248ace684db6c4438cc0b2e8a'
PROPS={'hoe':'a5fa4ad79ec690a3ef69f2d8d5917056bd4d65e6','water':'d1f263585052df481fc70e0825e235fa56f9e6cb'}
DIRS={'down':0,'up':180,'left':90,'right':-90}
SCALE=220.; ANCHOR=np.array([256.,448.]); PROP_SCALE=331./29.

def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
def blob(data): return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
@njit
def depth_buffer(p,faces):
    depth=np.full((512,512),-1e10)
    for a,b,c in faces:
        x0,y0,z0=p[a];x1,y1,z1=p[b];x2,y2,z2=p[c];den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
        if abs(den)<1e-9:continue
        for y in range(max(0,int(np.floor(min(y0,y1,y2)))),min(512,int(np.ceil(max(y0,y1,y2)))+1)):
            for x in range(max(0,int(np.floor(min(x0,x1,x2)))),min(512,int(np.ceil(max(x0,x1,x2)))+1)):
                u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den;v=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den;w=1-u-v
                if min(u,v,w)>=0:depth[y,x]=max(depth[y,x],u*z0+v*z1+w*z2)
    return depth

def transform(tool,phase,grip):
    if tool=='hoe':
        # Measured provisional shaft endpoints in original 15px artwork.
        a=np.array([3.5,12.5]);b=np.array([8.5,5.5]);pivot=(a+b)/2
        target=(grip['left']+grip['right'])/2;axis=grip['left']-grip['right']
        angle=math.atan2(axis[1],axis[0])-math.atan2(*(b-a)[::-1])
    else:
        # Actual visible handle at right edge; negative image angle tips the left spout down.
        pivot=np.array([14.5,8.5]);target=grip['right'];angle=math.radians([0,-30,0][phase-1]);a=b=pivot
    co,si=math.cos(angle),math.sin(angle);mat=PROP_SCALE*np.array([[co,-si],[si,co]]);offset=target-mat@pivot
    inv=np.linalg.inv(mat);back=-inv@offset
    return mat,offset,tuple(np.c_[inv,back].ravel()),a,b,pivot,angle

def build(folder,propdir,out):
    g,b,digest=read(folder/'A01_V3_HandGrip_Candidate.glb');require(digest==EXPECTED and not out.exists(),'Pinned source/new output required')
    mf=json.loads((folder/'manifest.json').read_text());require(mf['candidate_sha256']==digest and len(mf['frames'])==24,'Manifest identity')
    m=Model(g,b);pr=g['meshes'][0]['primitives'][0];deltas=[m.acc(t['POSITION']) for t in pr['targets']];faces=m.acc(pr['indices']).reshape(-1,3);props={}
    for name,pin in PROPS.items():
        raw=(propdir/f'held-{name}.png').read_bytes();require(blob(raw)==pin,'Prop hash mismatch: '+name);im=Image.open(propdir/f'held-{name}.png').convert('RGBA');require(im.size==(15,15),'Prop size');props[name]=im
    lookup={f['file']:f for f in mf['frames']};require(len(lookup)==24,'Duplicate frame');out.mkdir();rows=[];images={};yy,xx=np.mgrid[0:512,0:512];pixel=np.stack([xx+.5,yy+.5],axis=-1)
    for anim in g['animations']:
        name=anim['name'];tool={'Hoe_Pilot':'hoe','Water_Pilot':'water'}.get(name)
        if not tool:continue
        tracks={}
        for c in anim['channels']:
            s=anim['samplers'][c['sampler']];key=(c['target']['node'],c['target']['path']);v=m.acc(s['output']);tracks[key]=v.reshape(-1,3) if key[1]=='weights' else v
        for phase,rec in enumerate(mf['clips'][name],1):
            k=phase-1;weights=tracks[24,'weights'][k];tr={key:(np.array([0.,1.]),np.stack([v[k],v[k]]),None,0) for key,v in tracks.items() if key[1]!='weights'};gl,_=m.pose(tr,0)
            blend=np.sum((np.array([gl[i] for i in m.joints])@m.ib)[m.j]*m.w[:,:,None,None],axis=1);verts=np.einsum('nij,nj->ni',blend,np.c_[m.p+sum(w*d for w,d in zip(weights,deltas)),np.ones(len(m.p))])[:,:3]
            world={s:np.array(v) for s,v in rec['grip_centers_world'].items()}
            for d,yaw in DIRS.items():
                r,u,f=camera(yaw);project=lambda v:np.array([ANCHOR[0]+v@r*SCALE,ANCHOR[1]-v@u*SCALE]);grip={s:project(v) for s,v in world.items()}
                fn=f'A01-{tool}-{d}-{phase:02}.png';body=Image.open(folder/fn).convert('RGBA');require(sha((folder/fn).read_bytes())==lookup[fn]['sha256'],'Body hash')
                require(max(np.linalg.norm(p-np.array(lookup[fn]['grip_px'][s])) for s,p in grip.items())<1e-3,'Grip projection mismatch')
                mat,offset,inv,a,bp,pivot,angle=transform(tool,phase,grip);obj=props[tool].transform((512,512),Image.Transform.AFFINE,inv,Image.Resampling.NEAREST)
                arr=np.array(obj);opaque=arr[:,:,3]>0;require(opaque.any(),'Empty prop');bbox=obj.getbbox();require(min(bbox[:2])>0 and max(bbox[2:])<512,'Prop clipped')
                zbody=depth_buffer(np.column_stack([ANCHOR[0]+verts@r*SCALE,ANCHOR[1]-verts@u*SCALE,verts@f]),faces)
                if tool=='hoe':
                    L,R=grip['left'],grip['right'];axis=L-R;t=np.sum((pixel-R)*axis,axis=-1)/(axis@axis);zprop=world['right']@f+t*((world['left']-world['right'])@f)
                else:zprop=np.full((512,512),world['right']@f)
                # Approximate billboard depth only; no full 3D geometry for legacy artwork.
                front=opaque&(zprop>=zbody);rear=opaque&~front
                fore=arr.copy();fore[~front,3]=0;back=arr.copy();back[~rear,3]=0
                result=Image.alpha_composite(Image.alpha_composite(Image.fromarray(back),body),Image.fromarray(fore));result.save(out/f'review-{fn}');images[tool,d,phase]=result
                errs={};inside={};srcpts={};opaque_grips={}
                for side,p in grip.items():
                    q=np.linalg.solve(mat,p-offset);srcpts[side]=q.tolist();v=bp-a
                    if tool=='hoe':
                        t=float((q-a)@v/(v@v));errs[side]=float(np.linalg.norm(q-(a+v*t))*PROP_SCALE);inside[side]=bool(0<=t<=1)
                    else:errs[side]=float(np.linalg.norm(q-pivot)*PROP_SCALE);inside[side]=True
                    px,py=np.floor(q).astype(int);opaque_grips[side]=bool(0<=px<15 and 0<=py<15 and props[tool].getpixel((int(px),int(py)))[3]>0)
                rows.append({'file':fn,'body_sha256':lookup[fn]['sha256'],'prop_blob':PROPS[tool],'matrix_2x3':np.c_[mat,offset].tolist(),'grip_source_px':srcpts,'projected_axis_error_px':errs,'within_shaft':inside,'grip_source_opaque':opaque_grips,'front_prop_pixels':int(front.sum()),'rear_prop_pixels':int(rear.sum()),'prop_bounds':bbox,'wrist_extension_deg':{s:v['extension_deg'] for s,v in rec['arm'].items()},'rotation_deg':math.degrees(angle)})
    require(len(rows)==24,'Output inventory');sheet=Image.new('RGB',(3*240,8*248),'#e9e9e2');dr=ImageDraw.Draw(sheet)
    for i,(tool,d) in enumerate((t,d) for t in ('hoe','water') for d in DIRS):
        for phase in (1,2,3):
            im=images[tool,d,phase].resize((240,240),Image.Resampling.LANCZOS);sheet.paste(im,((phase-1)*240,i*248+8),im);dr.text(((phase-1)*240+6,i*248+8),f'{tool} {d} {phase}',fill='#182c38')
    sheet.save(out/'review.png');report={'status':'ATTACHMENT_PREVIEW_ONLY','source_sha256':digest,'prop_git_blobs':PROPS,'fixed_prop_texture_scale':PROP_SCALE,'frames':rows,'limitations':['Legacy 2D artwork, provisional pivots, approximate billboard occlusion.','Composites are QA only; body and prop sources remain separate.','No physical tool mesh, soil contact, pour alignment or wrist correction; no runtime admission.']};(out/'manifest.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'frames':len(rows),'max_axis_error_px':max(e for row in rows for e in row['projected_axis_error_px'].values()),'within_shaft':sum(all(row['within_shaft'].values()) for row in rows),'opaque_grip_frames':sum(all(row['grip_source_opaque'].values()) for row in rows),'layered_frames':sum(row['front_prop_pixels']>0 and row['rear_prop_pixels']>0 for row in rows)},indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('folder',type=Path);p.add_argument('propdir',type=Path);p.add_argument('out',type=Path);a=p.parse_args();build(a.folder,a.propdir,a.out)
