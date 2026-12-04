"""A01-specific experimental two-bone contact correction. Python/Numpy/SciPy.
Usage: python a01_foot_contact_ik.py SOURCE.glb OUTPUT.glb REPORT.json
Preserves source mesh, morphs, texture, translations and upper body tracks.
"""
import argparse,hashlib,json,struct
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R,Slerp
EXPECTED='88c6ff6bf82640e2408435f47070670d15bf2c86c5d365b8407b0b07b7b579cb'

def read(path):
 raw=path.read_bytes(); assert struct.unpack_from('<4sII',raw)==(b'glTF',2,len(raw)); n,k=struct.unpack_from('<I4s',raw,12); assert k==b'JSON';g=json.loads(raw[20:20+n]);i=20+n;size,k=struct.unpack_from('<I4s',raw,i);assert k==b'BIN\0' and i+8+size==len(raw);return g,bytearray(raw[i+8:]),hashlib.sha256(raw).hexdigest()
def smooth(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def align(u,v):
 u=u/np.linalg.norm(u);v=v/np.linalg.norm(v);cross=np.cross(u,v);s=np.linalg.norm(cross);c=np.clip(u@v,-1,1)
 if s<1e-10:
  if c<0:raise ValueError('Antiparallel correction')
  return R.identity()
 return R.from_rotvec(cross/s*np.arctan2(s,c))
class Model:
 def __init__(self,g,b):
  self.g=g;self.b=b;self.nodes=g['nodes'];self.joints=np.array(g['skins'][0]['joints']);self.parents={c:i for i,n in enumerate(self.nodes) for c in n.get('children',[])}
  prim=g['meshes'][0]['primitives'][0];at=prim['attributes'];self.p,self.j,self.w=[self.acc(at[k]) for k in ('POSITION','JOINTS_0','WEIGHTS_0')];self.d=self.acc(prim['targets'][0]['POSITION']);self.ib=self.acc(g['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);jn=self.joints[self.j];self.masks=[np.sum(self.w*np.isin(jn,s),axis=1)>.9 for s in ([15,16],[19,20])];self.foot_union=self.masks[0]|self.masks[1];self.subm=[m[self.foot_union] for m in self.masks]
 def acc(self,i):
  a=self.g['accessors'][i];v=self.g['bufferViews'][a['bufferView']];assert 'sparse' not in a and v['buffer']==0;dt=np.dtype({5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];return np.ndarray((a['count'],k),dtype=dt,buffer=self.b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize))
 def tracks(self,an):
  tr={}
  for c in an['channels']:
   s=an['samplers'][c['sampler']];ts=self.acc(s['input']).ravel().copy();val=self.acc(s['output']).copy();k=(c['target']['node'],c['target']['path']);tr[k]=(ts,val,Slerp(ts,R.from_quat(val)) if k[1]=='rotation' else None,s['output'])
  return tr
 def pose(self,tr,t):
  trs=[{k:np.array(n.get(k,d),float) for k,d in [('translation',[0,0,0]),('rotation',[0,0,0,1]),('scale',[1,1,1])]} for n in self.nodes];weight=0.
  for (i,k),(ts,vs,s,_) in tr.items():
   x=np.clip(t,ts[0],ts[-1]);val=s(x).as_quat() if s else np.array([np.interp(x,ts,vs[:,a]) for a in range(vs.shape[1])]);
   if k=='weights':weight=float(val[0]);continue
   trs[i][k]=val
  glob={}
  def walk(i,parent):
   q=trs[i];m=np.eye(4);m[:3,:3]=R.from_quat(q['rotation']).as_matrix()*q['scale'];m[:3,3]=q['translation'];glob[i]=parent@m
   for c in self.nodes[i].get('children',[]):walk(c,glob[i])
  walk(25,np.eye(4));return glob,weight
 def mesh(self,glob,weight,sel=None):
  a=slice(None) if sel is None else sel;mats=np.array([glob[i] for i in self.joints])@self.ib;blend=np.sum(mats[self.j[a]]*self.w[a,:,None,None],axis=1);return np.einsum('nij,nj->ni',blend,np.c_[self.p[a]+self.d[a]*weight,np.ones(len(self.p[a]))])[:,:3]
 def sample(self,tr,dense=True):
  dur=max(t[-1] for t,_,_,_ in tr.values());ts=np.unique(np.concatenate([np.linspace(0,dur,round(dur*120)+1)]+[t for t,_,_,_ in tr.values()]));heights=[];floor=[];feet=[];leans=[];anchors=[]
  for t in ts:
   gl,weight=self.pose(tr,t);q=self.mesh(gl,weight);floor.append(q[:,1].min());heights.append([q[m,1].min() for m in self.masks]);hip=gl[23][:3,3];sp=gl[12][:3,3]-hip;leans.append(np.degrees(np.arctan2(sp[2],sp[1])));feet.append([gl[i][:3,3] for i in (16,20)]);anchors.append([gl[i][:3,3] for i in (15,19)])
  h=np.array(heights);feet=np.array(feet);anchors=np.array(anchors);stats={'samples':len(ts),'min_mesh_world':float(min(floor)),'foot_min_world':h.min(0).tolist(),'foot_max_world':h.max(0).tolist(),'contact_samples_at_2cm':(h<.02).sum(0).tolist(),'mean_spine_forward_lean_deg':float(np.mean(leans)),'minmax_spine_lean_deg':[float(min(leans)),float(max(leans))]}
  # Toe joint velocity is only a proxy for contact anchor, not physical slip.
  # Use uniform samples for derivatives (avoid nearly duplicated source times).
  uniform=np.linspace(0,dur,round(dur*120)+1);aa=np.stack([[np.interp(uniform,ts,anchors[:,s,k]) for k in range(3)] for s in range(2)],axis=1).transpose(2,1,0);hh=np.column_stack([np.interp(uniform,ts,h[:,s]) for s in range(2)]);vel=np.diff(aa,axis=0)/np.diff(uniform)[:,None,None];contact=(hh[:-1]<.02)&(hh[1:]<.02);valid=vel[contact];speed=max(0.,float(-np.median(valid[:,2]))) if len(valid) else None
  stats['toe_contact_proxy']={'samples':len(valid),'inferred_forward_speed_world_per_second':speed,'horizontal_residual_rms_world_per_second':float(np.sqrt(np.mean(valid[:,0]**2+(valid[:,2]+speed)**2))) if len(valid) else None,'per_side_contact_intervals':contact.sum(0).tolist()}
  return stats,ts,h
 def patch(self,idx,values):
  a=self.g['accessors'][idx];dest=self.acc(idx);values=np.asarray(values,dtype=dest.dtype);assert values.shape==dest.shape and np.isfinite(values).all();dest[:]=values
  if 'min' in a:a['min']=dest.min(0).tolist()
  if 'max' in a:a['max']=dest.max(0).tolist()
 def ik(self,tr,t,dy):
  gl,_=self.pose(tr,t);a,k,f=(18,17,16);A,K,F=[gl[i][:3,3] for i in (a,k,f)];target=F+np.array([0.,dy,0.]);L1=np.linalg.norm(K-A);L2=np.linalg.norm(F-K);axis=target-A;dist=np.linalg.norm(axis);axis/=dist;dist=np.clip(dist,abs(L1-L2)+1e-6,L1+L2-1e-6);target=A+axis*dist;along=(L1*L1-L2*L2+dist*dist)/(2*dist);plane=K-A-axis*((K-A)@axis);plane/=np.linalg.norm(plane);newK=A+along*axis+plane*np.sqrt(max(0.,L1*L1-along*along));
  rot=lambda i:R.from_matrix(gl[i][:3,:3]/.01)
  ra=align(K-A,newK-A)*rot(a);rk=align(F-K,target-newK)*rot(k);rf=rot(f);q=[(rot(23).inv()*ra).as_quat(),(ra.inv()*rk).as_quat(),(rk.inv()*rf).as_quat()];return q

def main():
 ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('output',type=Path);ap.add_argument('report',type=Path);args=ap.parse_args();assert not args.output.exists() and not args.report.exists();g,b,sha=read(args.source);assert sha==EXPECTED;model=Model(g,b);reports={}
 for an in g['animations']:
  name=an['name'];tr=model.tracks(an);before,_,_=model.sample(tr);entry={'before':before,'after':before};reports[name]=entry
  if name not in ('Walking','Running'):continue
  ts=tr[(18,'rotation')][0];assert all(np.array_equal(ts,tr[(i,'rotation')][0]) for i in (16,17));qout=[[],[],[]];dys=[];maxdelta=[]
  for t in ts:
   gl,weight=model.pose(tr,t);p=model.mesh(gl,weight,model.masks[0]);h=float(p[:,1].min());# Conservative contact envelope, avoid swing correction.
   strength=smooth((.060-h)/.026) if name=='Walking' else smooth((.065-h)/.035)
   dy=-min(.035,max(0.,h-.006))*strength;dys.append(dy);qs=model.ik(tr,t,dy) if abs(dy)>1e-9 else [tr[(i,'rotation')][2](t).as_quat() for i in (18,17,16)];
   oldqs=[tr[(i,'rotation')][2](t).as_quat() for i in (18,17,16)]
   for attempt in range(10):
    if max((R.from_quat(o).inv()*R.from_quat(q)).magnitude()*180/np.pi for o,q in zip(oldqs,qs))<22:break
    dy*=.65;qs=model.ik(tr,t,dy)
   else:qs=oldqs;dy=0.
   dys[-1]=dy
   for n,(i,q) in enumerate(zip((18,17,16),qs)):
    old=tr[(i,'rotation')][2](t).as_quat();q=q if q@old>=0 else -q;qout[n].append(q);maxdelta.append(float((R.from_quat(old).inv()*R.from_quat(q)).magnitude()*180/np.pi))
  assert max(maxdelta)<25
  for i,qs in zip((18,17,16),qout):model.patch(tr[(i,'rotation')][3],qs)
  after,_,_=model.sample(model.tracks(an));entry.update(after=after,max_requested_ankle_lowering_world=float(-min(dys)),max_rotation_change_deg=max(maxdelta));
  # Fail closed if sampled full mesh penetrates, or contact fails to improve.
  assert after['min_mesh_world']>=-.001, (name,after)
  assert after['contact_samples_at_2cm'][0]>before['contact_samples_at_2cm'][0], (name,after)
  print(name,json.dumps(entry),flush=True)
 jb=json.dumps(g,separators=(',',':'),ensure_ascii=True).encode();jb+=b' '*((-len(jb))%4);raw=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(b))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(b),b'BIN\0')+b
 report={'status':'EXPERIMENTAL_CONTACT_IK_CANDIDATE','source_sha256':sha,'candidate_sha256':hashlib.sha256(raw).hexdigest(),'clips':reports,'limitations':['Contact defined as strongly foot-weighted vertex below 0.02 world units, not force/contact proof.','Only left-leg rotations in Walking and Running corrected; Idle unchanged.','Toe velocity proxy does not establish actual in-game sliding or optimal speed.','Spine forward lean measured, not whole-body center of mass or balance.','Khronos, hand self-intersection, and full visual QA pending.','Existing renderer needs morph target support.']};args.output.write_bytes(raw);args.report.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
if __name__=='__main__':main()
