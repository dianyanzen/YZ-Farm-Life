"""Sample all ten clips with STEP and LINEAR semantics and all three morphs."""
import argparse,json
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R,Slerp
from a01_foot_contact_ik import Model,read
PIN='134c9a21cfa53652b009150c0dfab4d5c6d8acdf70d186a09fd94bb5b9ba6fa5'
def build(path):
 g,b,sha=read(path);assert sha==PIN;m=Model(g,b);deltas=np.stack([m.acc(t['POSITION']) for t in g['meshes'][0]['primitives'][0]['targets']]);rows={}
 for a in g['animations']:
  tr={};time=[]
  for ch in a['channels']:
   s=a['samplers'][ch['sampler']];i,k=ch['target']['node'],ch['target']['path'];t=m.acc(s['input']).ravel();v=m.acc(s['output']);v=v.reshape(-1,3) if k=='weights' else v;mode=s.get('interpolation','LINEAR');assert mode in ('LINEAR','STEP');tr[i,k]=(t,v,mode,Slerp(t,R.from_quat(v)) if mode=='LINEAR' and k=='rotation' else None);time.extend(t)
  T=float(max(time));step=all(x[2]=='STEP' for x in tr.values());ts=np.unique(np.array(time)) if step else np.linspace(0,T,round(T*240)+1);floor=[];feet=[];angles=[];weights=[];poses=[]
  for t in ts:
   freeze={};w=np.zeros(3)
   for key,(tt,v,mode,s) in tr.items():
    if mode=='STEP':val=v[max(0,np.searchsorted(tt,t,side='right')-1)]
    elif s is not None:val=s(np.clip(t,tt[0],tt[-1])).as_quat()
    else:val=np.array([np.interp(t,tt,v[:,j]) for j in range(v.shape[1])])
    if key[1]=='weights':w=val;continue
    freeze[key]=(np.array([0.,1.]),np.stack([val,val]),None,0)
   gl,_=m.pose(freeze,0);blend=np.sum((np.array([gl[i] for i in m.joints])@m.ib)[m.j]*m.w[:,:,None,None],axis=1);v=m.p+np.einsum('i,ijk->jk',w,deltas);p=np.einsum('nij,nj->ni',blend,np.c_[v,np.ones(len(v))])[:,:3];floor.append(float(p[:,1].min()));feet.append([float(p[z,1].min()) for z in m.masks]);weights.append(w.tolist());row=[]
   for i,j,k in [(18,17,16),(22,21,20),(6,5,4),(10,9,8)]:
    u=gl[i][:3,3]-gl[j][:3,3];v=gl[k][:3,3]-gl[j][:3,3];row.append(float(np.degrees(np.arccos(np.clip(u@v/np.linalg.norm(u)/np.linalg.norm(v),-1,1)))))
   angles.append(row)
   if len(poses)==0 or t==ts[-1]:poses.append(p-gl[23][:3,3]*[1,0,1])
  rows[a['name']]={'interpolation':'STEP' if step else 'LINEAR','samples':len(ts),'floor_min_model':min(floor),'floor_pass_tolerance_0_001':min(floor)>=-.001,'foot_min_model':np.min(feet,axis=0).tolist(),'foot_max_model':np.max(feet,axis=0).tolist(),'geometric_angle_min_max_deg':dict(zip(['left_knee','right_knee','left_elbow','right_elbow'],np.stack([np.min(angles,axis=0),np.max(angles,axis=0)],axis=1).tolist())),'morph_weight_min':np.min(weights,axis=0).tolist(),'morph_weight_max':np.max(weights,axis=0).tolist(),'loop_endpoint_max_model':float(np.linalg.norm(poses[-1]-poses[0],axis=1).max()) if not step else None}
  print(a['name'],rows[a['name']]['samples'],min(floor),flush=True)
 return {'status':'ALL_CLIP_SAMPLING_COMPLETE','source_sha256':sha,'clips':rows,'limitations':['Floor plane is not furniture contact or dynamic force validation.','All STEP keys and 240 Hz LINEAR poses sampled; no continuous collision proof.','Geometric joint included angles are not anatomical joint limits.','Khronos, real props, game, missing five action groups and visual approval not tested.']}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('report',type=Path);a=p.parse_args();assert not a.report.exists();a.report.write_text(json.dumps(build(a.source),indent=2)+'\n')
