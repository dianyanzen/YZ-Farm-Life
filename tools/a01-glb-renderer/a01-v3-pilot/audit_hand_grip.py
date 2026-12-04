"""Conservative shaft capsule clearance test for A01 grip pilot, at authored STEP keys."""
import argparse,json,hashlib
from pathlib import Path
import numpy as np
import trimesh
from a01_foot_contact_ik import Model,read
EXPECTED='6d194b2cd5b0af971a3549944fa3e6489fb8a40248ace684db6c4438cc0b2e8a'
def point_seg(p,a,b):
 d=b-a;t=np.clip(np.sum((p-a)*d,axis=-1)/np.maximum(np.sum(d*d,axis=-1),1e-20),0,1)
 return np.linalg.norm(p-a-t[...,None]*d,axis=-1)
def edge_dist(a,b,c,d):
 # Pair of segment endpoints and the unconstrained interior closest points.
 u=b-a;v=d-c;w=a-c;aa=u@u;bb=v@u;cc=np.sum(v*v,axis=1);dd=w@u;ee=np.sum(v*w,axis=1);den=aa*cc-bb*bb
 s=(bb*ee-cc*dd)/np.where(np.abs(den)>1e-20,den,1);t=(aa*ee-bb*dd)/np.where(np.abs(den)>1e-20,den,1)
 q=np.linalg.norm(w+s[:,None]*u-t[:,None]*v,axis=1);q[(den<=1e-20)|(s<0)|(s>1)|(t<0)|(t>1)]=np.inf
 return np.minimum.reduce([q,point_seg(a,c,d),point_seg(b,c,d),point_seg(c,a,b),point_seg(d,a,b)])
def tri_segment(a,b,tr):
 # Segment/triangle crossing + minimum edge and endpoint/triangle distances.
 e1=tr[:,1]-tr[:,0];e2=tr[:,2]-tr[:,0];direction=b-a;h=np.cross(direction,e2);det=np.sum(e1*h,axis=1);valid=np.abs(det)>1e-12;inv=1/np.where(valid,det,1);s=a-tr[:,0];u=inv*np.sum(s*h,axis=1);q=np.cross(s,e1);v=inv*(q@direction);t=inv*np.sum(e2*q,axis=1);cross=valid&(u>=0)&(v>=0)&(u+v<=1)&(t>=0)&(t<=1)
 da=np.linalg.norm(trimesh.triangles.closest_point(tr,np.broadcast_to(a,(len(tr),3)).copy())-a,axis=1);db=np.linalg.norm(trimesh.triangles.closest_point(tr,np.broadcast_to(b,(len(tr),3)).copy())-b,axis=1)
 distances=np.minimum.reduce([da,db,*[edge_dist(a,b,tr[:,i],tr[:,(i+1)%3]) for i in range(3)]])
 distances[cross]=0.;return distances

def main():
 p=argparse.ArgumentParser();p.add_argument('folder',type=Path);a=p.parse_args();f=a.folder;g,b,sha=read(f/'A01_V3_HandGrip_Candidate.glb');assert sha==EXPECTED;mf=json.loads((f/'manifest.json').read_text());m=Model(g,b);pr=g['meshes'][0]['primitives'][0];deltas=[m.acc(x['POSITION']) for x in pr['targets']];faces=m.acc(pr['indices']).reshape(-1,3);results={};rad=mf['gauge_radius_world']
 for anim in g['animations']:
  name=anim['name']
  if name not in mf['clips']:continue
  track={}
  for c in anim['channels']:
   sam=anim['samplers'][c['sampler']];key=(c['target']['node'],c['target']['path']);v=m.acc(sam['output']);times=m.acc(sam['input']).ravel();track[key]=(times,v.reshape(-1,3) if key[1]=='weights' else v)
  results[name]=[]
  for k,row in enumerate(mf['clips'][name]):
   weights=track[24,'weights'][1][k];pose={key:(np.array([0.,1.]),np.stack([v[k],v[k]]),None,0) for key,(_,v) in track.items() if key[1]!='weights'};gl,_=m.pose(pose,0);blend=np.sum((np.array([gl[i] for i in m.joints])@m.ib)[m.j]*m.w[:,:,None,None],axis=1);points=m.p+sum(w*d for w,d in zip(weights,deltas));verts=np.einsum('nij,nj->ni',blend,np.c_[points,np.ones(len(points))])[:,:3];tris=verts[faces];a,b=np.array(row['gauge_endpoints_world']);lo=np.minimum(a,b)-rad;hi=np.maximum(a,b)+rad;sel=((tris.max(axis=1)>=lo)&(tris.min(axis=1)<=hi)).all(1);tri=tris[sel];tri=tri[np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)>1e-12];dist=tri_segment(a,b,tri);result={'phase':k+1,'tested_triangles':len(tri),'min_distance_world':float(dist.min()) if len(tri) else None,'capsule_intersecting_triangles':int((dist<rad-1e-6).sum()),'gauge_radius_world':rad};results[name].append(result);print(name,result)
 report={'status':'CAPSULE_CLEARANCE_PASS' if all(r['capsule_intersecting_triangles']==0 for rows in results.values() for r in rows) else 'CAPSULE_CLEARANCE_REVIEW_REQUIRED','source_sha256':sha,'clips':results,'limitations':['Conservative capsule includes rounded shaft endpoints.','At authored STEP poses only; no real prop geometry, self-intersection, or continuous-motion proof.','Trimesh numerical proximity, not external glTF validation.']};(f/'capsule_QA.json').write_text(json.dumps(report,indent=2)+'\n');print(report['status'])
if __name__=='__main__':main()
