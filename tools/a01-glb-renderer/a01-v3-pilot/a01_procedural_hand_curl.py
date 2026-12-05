"""A01 V3-specific experimental grouped finger curl; no external AI or DCC.
Usage: python a01_procedural_hand_curl.py BASE.glb CANDIDATE.glb QA.json
Dense morph target, applied before skinning; source never overwritten.
"""
import argparse, hashlib, json, struct
from pathlib import Path
import numpy as np

EXPECTED = 'b9df8faf22d93610a67aadc51adc53b4293968652a90aaaa3e9a46bb3d044839'

def read_glb(path):
    raw=path.read_bytes()
    magic,ver,total=struct.unpack_from('<4sII',raw)
    assert (magic,ver,total)==(b'glTF',2,len(raw))
    size,kind=struct.unpack_from('<I4s',raw,12); assert kind==b'JSON'
    g=json.loads(raw[20:20+size]); offset=20+size
    n,k=struct.unpack_from('<I4s',raw,offset); assert k==b'BIN\x00' and offset+8+n==len(raw)
    return g, raw[offset+8:], hashlib.sha256(raw).hexdigest()

def accessor(g,b,i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]
    assert 'sparse' not in a and v['buffer']==0
    dt=np.dtype({5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']]); k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.ndarray((a['count'],k),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()

def deform(p,n,t,j,w,joint_ids):
    pp=p.astype(float).copy(); nn=n.astype(float).copy(); tt=t[:,:3].astype(float).copy()
    details={}; all_mask=np.zeros(len(p),bool)
    # These limits refer to A01's measured bind mesh, not arbitrary characters.
    for side,sign,idx in [('Left',1,joint_ids[0]),('Right',-1,joint_ids[1])]:
        x=sign*p[:,0].astype(float); start=.600; length=float(x.max()-start)
        mask=(x>start)&(np.sum(w*(j==idx),axis=1)>.9999)
        assert mask.sum()>400 and np.all(mask[x>start])
        # Distal fused digits only: thumb and wrist remain unchanged.
        angle=np.deg2rad(42.); radius=length/angle; theta=(x[mask]-start)/radius
        z0=.012; z=p[mask,2]-z0; c=np.cos(theta); s=np.sin(theta)
        pp[mask,0]=sign*(start+(radius-z)*s)
        pp[mask,2]=z0+radius*(1-c)+z*c
        for vec,out in [(n,nn),(t[:,:3],tt)]:
            xx=sign*vec[mask,0]; zz=vec[mask,2]
            out[mask,0]=sign*(c*xx-s*zz); out[mask,2]=s*xx+c*zz
        all_mask |= mask
        details[side]={'vertices':int(mask.sum()),'max_bend_degrees':42.,'max_displacement_world':float(np.linalg.norm(pp[mask]-p[mask],axis=1).max())}
    return pp,nn,tt,all_mask,details

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('source',type=Path); ap.add_argument('output',type=Path); ap.add_argument('report',type=Path); a=ap.parse_args()
    assert not a.output.exists() and not a.report.exists(), 'Refusing to overwrite existing output'
    g,b,sha=read_glb(a.source); assert sha==EXPECTED, 'A01-specific source hash mismatch'
    mesh=g['meshes'][0]; prim=mesh['primitives'][0]; at=prim['attributes']; assert 'targets' not in prim
    p,n,t,j,w=[accessor(g,b,at[k]) for k in ('POSITION','NORMAL','TANGENT','JOINTS_0','WEIGHTS_0')]
    joints=g['skins'][0]['joints']; ids=[joints.index(next(i for i,node in enumerate(g['nodes']) if node['name']=='mixamorig:'+s+'Hand')) for s in ('Left','Right')]
    pp,nn,tt,mask,details=deform(p,n,t,j,w,ids)
    faces=accessor(g,b,prim['indices']).reshape(-1,3); affected=faces[mask[faces].any(axis=1)]
    def area(points):
        v=points[affected]; return np.linalg.norm(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]),axis=1)
    orig=area(p.astype(float)); good=orig>1e-12; stats={}
    for weight in (.4,1.):
        moved=p+weight*(pp-p); ratio=area(moved)[good]/orig[good]; assert ratio.min()>.25 and ratio.max()<2.0
        stats[str(weight)]={'affected_triangles':len(affected),'new_degenerate_triangles':int(np.sum((area(moved)<=1e-12)&good)),'area_ratio_min':float(ratio.min()),'area_ratio_max':float(ratio.max())}
    # Preserve every original binary byte and append new accessors.
    buf=bytearray(b)
    def append(x,kind,target=None,bounds=False):
        x=np.ascontiguousarray(x,dtype='<f4'); assert np.isfinite(x).all()
        while len(buf)%4: buf.append(0)
        start=len(buf); buf.extend(x.tobytes()); view={'buffer':0,'byteOffset':start,'byteLength':x.nbytes}
        if target: view['target']=target
        vi=len(g['bufferViews']); g['bufferViews'].append(view)
        entry={'bufferView':vi,'componentType':5126,'count':len(x),'type':kind}
        if bounds: entry.update(min=x.min(axis=0).tolist(),max=x.max(axis=0).tolist())
        ai=len(g['accessors']);g['accessors'].append(entry);return ai
    prim['targets']=[{'POSITION':append(pp-p,'VEC3',34962,True),'NORMAL':append(nn-n,'VEC3',34962),'TANGENT':append(tt-t[:,:3],'VEC3',34962)}]
    mesh['weights']=[0.];mesh.setdefault('extras',{})['targetNames']=['GroupedFingerCurl']
    mesh_node=next(i for i,node in enumerate(g['nodes']) if node.get('mesh')==0)
    weights={'Idle_9':0.,'Walking':.4,'Running':1.}; assert set(weights)=={an['name'] for an in g['animations']}
    for an in g['animations']:
        duration=max(float(accessor(g,b,s['input'])[-1,0]) for s in an['samplers'])
        inp=append([[0.],[duration]],'SCALAR',bounds=True); out=append([[weights[an['name']]],[weights[an['name']]]],'SCALAR',bounds=True)
        si=len(an['samplers']); an['samplers'].append({'input':inp,'output':out,'interpolation':'LINEAR'}); an['channels'].append({'sampler':si,'target':{'node':mesh_node,'path':'weights'}})
    g['buffers'][0]['byteLength']=len(buf); assert buf[:len(b)]==b
    jb=json.dumps(g,separators=(',',':'),ensure_ascii=True).encode(); jb+=b' '*((-len(jb))%4)
    data=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(buf))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(buf),b'BIN\x00')+buf
    with a.output.open('xb') as f:f.write(data)
    report={'status':'EXPERIMENTAL_CANDIDATE','source_sha256':sha,'candidate_sha256':hashlib.sha256(data).hexdigest(),'original_binary_prefix_identical':True,'base_positions_and_textures_unchanged':True,'joint_count':len(joints),'new_morph_targets':1,'affected_vertices':int(mask.sum()),'hands':details,'clip_weights':weights,'triangle_area_checks':stats,'limitations':['Grouped distal bend only; no individual fingers or thumb curl.','Area check is not self-intersection testing.','Khronos and in-game visual QA pending.','Existing renderer must implement morph weights before skinning; otherwise it cannot render this correction.']}
    a.report.write_text(json.dumps(report,indent=2)+'\n'); print(json.dumps(report,indent=2))
if __name__=='__main__': main()
