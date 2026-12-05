"""Diagnostic search of a full-length hoe shaft at the authored impact pose.
Does not edit GLB. Reports candidates only; actual blade and tool art are separate.
"""
import argparse,json,math
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R
from a01_foot_contact_ik import Model,read,align
from audit_hand_grip import tri_segment
EXPECTED='6d194b2cd5b0af971a3549944fa3e6489fb8a40248ace684db6c4438cc0b2e8a'
HANDS={'left':(6,5,4,1),'right':(10,9,8,-1)}
RADIUS=.018; LOWER_TO_HEAD=.65; BETWEEN=.19; UPPER_TO_TAIL=.14

def unit(v):return v/np.linalg.norm(v,axis=-1,keepdims=True)
def angle(a,b):return np.rad2deg(np.arccos(np.clip(np.sum(unit(a)*unit(b),axis=-1),-1,1)))
def build(folder,out):
 g,b,sha=read(folder/'A01_V3_HandGrip_Candidate.glb');assert sha==EXPECTED and not out.exists();m=Model(g,b)
 an=next(a for a in g['animations'] if a['name']=='Hoe_Pilot');tr={}
 for c in an['channels']:
  sam=an['samplers'][c['sampler']];key=(c['target']['node'],c['target']['path']);v=m.acc(sam['output']);tr[key]=v.reshape(-1,3) if key[1]=='weights' else v
 base={key:v[1].copy() for key,v in tr.items() if key[1]!='weights'}
 def pose(p):return m.pose({key:(np.array([0.,1.]),np.stack([v,v]),None,0) for key,v in p.items()},0)[0]
 gl0=pose(base);hand={};faces=m.acc(g['meshes'][0]['primitives'][0]['indices']).reshape(-1,3);deltas=[m.acc(t['POSITION']) for t in g['meshes'][0]['primitives'][0]['targets']];pp=m.p+sum(w*d for w,d in zip(tr[24,'weights'][1],deltas))
 for side,(a,k,h,sg) in HANDS.items():
  j=list(m.joints).index(h);x=m.p[:,0]*sg;mask=(x>.58)&((m.w*(m.j==j)).sum(1)>.9999);rad=(x[mask].max()-.58)/np.deg2rad(120.);c=np.array([sg*.58,.909,.012+rad]);w=np.linalg.inv(m.ib[j])[:3,3];hand[side]=(j,c,w)
 def rot(gl,i):return R.from_matrix(gl[i][:3,:3]/.01)
 def arm(side,center,axis):
  a,k,h,sg=HANDS[side];j,c,w=hand[side];A,K,F=[gl0[i][:3,3] for i in (a,k,h)];l1=np.linalg.norm(K-A);l2=np.linalg.norm(F-K);old=R.from_matrix((gl0[h]@m.ib[j])[:3,:3]);bind=R.from_matrix(m.ib[j][:3,:3]*.01)
  ds=[]
  for sign in (1.,-1.):
   ax=axis*sign;initial=align(old.apply([0,1,0]),ax)*old;ds.append((R.from_rotvec(np.deg2rad(np.arange(-180,180,15))[:,None]*ax)*initial).as_quat())
  des=R.from_quat(np.concatenate(ds));target=center-des.apply(c-w);v=target-A;dist=np.linalg.norm(v,axis=1);direction=unit(v);d=np.clip(dist,abs(l1-l2)+.001,l1+l2-.001);goal=A+direction*d[:,None];along=(l1*l1-l2*l2+d*d)/(2*d);pole=K-A-direction*np.sum((K-A)*direction,axis=1)[:,None];pole=unit(pole);radius=np.sqrt(np.maximum(0,l1*l1-along*along));rh=des*bind.inv();exts=[]
  for theta in (-60,-30,0,30,60):
   pole2=R.from_rotvec(direction*np.deg2rad(theta)).apply(pole);elbow=A+direction*along[:,None]+pole2*radius[:,None];ext=angle(goal-elbow,des.apply([sg,0,0]));chg=np.rad2deg((rot(gl0,h).inv()*rh).magnitude());upper=angle(elbow-A,K-A);lower=angle(goal-elbow,F-K);cost=2*ext+2*np.maximum(ext-40,0)+.12*chg+.25*(upper+lower)+6000*np.abs(dist-d);exts.append((cost,elbow,ext,chg,upper,lower,theta))
  pick=min(((float(e[0][i]),i,e) for e in exts for i in range(len(d))),key=lambda x:x[0]);cost,i,e=pick;E=e[1][i];ra=align(K-A,E-A)*rot(gl0,a);rk=align(F-K,goal[i]-E)*rot(gl0,k)
  return cost,(ra,rk,rh[i]),{'extension_deg':float(e[2][i]),'wrist_change_deg':float(e[3][i]),'upper_change_deg':float(e[4][i]),'forearm_change_deg':float(e[5][i]),'reach_clamp_world':float(abs(dist[i]-d[i])),'pole_delta_deg':e[6]}
 def evaluate(head,axis):
  targets={'left':head-axis*LOWER_TO_HEAD,'right':head-axis*(LOWER_TO_HEAD+BETWEEN)};p={k:v.copy() for k,v in base.items()};metrics={};cost=0.
  for side,target in targets.items():
   c,rots,met=arm(side,target,axis);cost+=c;metrics[side]=met
   for i,wrot in zip(HANDS[side][:3],rots):
    gl=pose(p);p[i,'rotation']=(rot(gl,m.parents[i]).inv()*wrot).as_quat()
  gl=pose(p);actual={}
  for side,(j,c,w) in hand.items():actual[side]=((gl[HANDS[side][2]]@m.ib[j])@np.r_[c,1])[:3]
  err=max(np.linalg.norm(actual[s]-v) for s,v in targets.items());cost+=10000*err
  return cost,p,metrics,actual,err
 def clearance(p,a,b):
  gl=pose(p);blend=np.sum((np.array([gl[i] for i in m.joints])@m.ib)[m.j]*m.w[:,:,None,None],axis=1);v=np.einsum('nij,nj->ni',blend,np.c_[pp,np.ones(len(pp))])[:,:3];tri=v[faces];lo=np.minimum(a,b)-RADIUS;hi=np.maximum(a,b)+RADIUS;sel=((tri.max(1)>=lo)&(tri.min(1)<=hi)).all(1);tri=tri[sel];tri=tri[np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)>1e-12];dist=tri_segment(a,b,tri) if len(tri) else np.array([float('inf')]);return int((dist<RADIUS-1e-6).sum()),float(dist.min()),float(v[:,1].min())
 results=[];n=0
 for x in (.10,.25,.40):
  for y in (-.95,-.80,-.65):
   for z in (.25,.45,.65):
    axis=unit(np.array([x,y,z]))
    for hx in (.08,.16,.24):
     for hz in (.48,.58,.68):
      head=np.array([hx,.025,hz]);cost,p,met,actual,err=evaluate(head,axis);n+=1
      if err<.004 and max(m['extension_deg'] for m in met.values())<45 and max(m['upper_change_deg'] for m in met.values())<75:
       tail=head-axis*(LOWER_TO_HEAD+BETWEEN+UPPER_TO_TAIL);results.append((cost,head,tail,axis,p,met,actual,err))
 results.sort(key=lambda row:row[0]);valid=[];checks=0
 for cost,head,tail,axis,p,met,actual,err in results[:100]:
  hits,dist,floor=clearance(p,head,tail);checks+=1
  if hits==0 and floor>=-.001:
   valid.append({'cost':cost,'head':head.tolist(),'tail':tail.tolist(),'axis':axis.tolist(),'metrics':met,'grip_centers':{s:v.tolist() for s,v in actual.items()},'max_socket_error_world':err,'intersecting_triangles':hits,'min_distance_world':dist,'min_mesh_y':floor,'rotations':{str(i):p[i,'rotation'].tolist() for side in HANDS for i in HANDS[side][:3]}})
   break
 report={'status':'CONTACT_CANDIDATE_FOUND' if valid else 'NO_FEASIBLE_CANDIDATE_IN_SEARCH','source_sha256':sha,'pose':'Hoe_Pilot phase 2','tested_targets':n,'eligible_targets':len(results),'full_capsule_tests':checks,'shaft_length_world':LOWER_TO_HEAD+BETWEEN+UPPER_TO_TAIL,'shaft_radius_world':RADIUS,'head_target_height_world':.025,'candidate':valid[0] if valid else None,'limitations':['Diagnostic shaft only, no blade shape or soil mesh.','Search thresholds are provisional engineering constraints, not anatomical approval.','No GLB modification or continuous motion validation.']};out.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('folder',type=Path);p.add_argument('output',type=Path);a=p.parse_args();build(a.folder,a.output)
