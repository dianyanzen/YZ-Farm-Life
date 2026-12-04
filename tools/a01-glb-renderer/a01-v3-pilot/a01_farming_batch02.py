"""Experimental A01 farming poses. No runtime admission or object baked into sprites."""
import argparse, hashlib, io, json, struct
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R, Slerp
from PIL import Image, ImageDraw
from a01_foot_contact_ik import Model, read, align
from a01_morph_preview_renderer import raster, camera

EXPECTED='9f1b8e687dbba63ad924c507392f446f939890812701e2e10baf46d3eff59b27'
TIMES={'Hoe_Pilot':[0,.135,.275,.420], 'Seed_Pilot':[0,.090,.170,.290], 'Water_Pilot':[0,.130,.350,.500], 'Harvest_Pilot':[0,.115,.245,.520]}
DIRS={'down':0,'up':180,'left':90,'right':-90}

def build(source,out):
 g,b,sha=read(source)
 if sha!=EXPECTED or out.exists(): raise ValueError('Pinned source or new output required')
 m=Model(g,b); old=bytes(b); idle=m.tracks(next(a for a in g['animations'] if a['name']=='Idle_9'))
 base={k:(s(0).as_quat() if s else v[0].copy()) for k,(t,v,s,_) in idle.items()}
 def globals(p):
  tr={k:(np.array([0.,1.]),np.stack([v,v]),None,0) for k,v in p.items()}
  # Model.pose interpolates constant quaternion components, which remain normalized.
  return m.pose(tr,0)
 def rotate(p,i,delta):
  gl,_=globals(p); parent=R.from_matrix(gl[m.parents[i]][:3,:3]/.01)
  p[i,'rotation']=(parent.inv()*delta*parent*R.from_quat(p[i,'rotation'])).as_quat()
 def aim(p,i,child,vec,strength=1.):
  gl,_=globals(p); d=align(gl[child][:3,3]-gl[i][:3,3],np.array(vec))
  rotate(p,i,R.from_rotvec(d.as_rotvec()*strength))
 def translate(p,delta):
  gl,_=globals(p); p[23,'translation']+=np.linalg.solve(gl[25][:3,:3],delta)
 def pose(action,k):
  p={key:v.copy() for key,v in base.items()}
  bend={'Hoe_Pilot':[.15,.55,.25],'Seed_Pilot':[.4,.95,.45],'Water_Pilot':[.05,.25,.10],'Harvest_Pilot':[.4,.9,.25]}[action][k]
  for upper,knee,foot,side in [(18,17,16,1),(22,21,20,-1)]:
   gl,_=globals(p); f=R.from_matrix(gl[foot][:3,:3]/.01)
   aim(p,upper,knee,[side*.09,-.55,.85],bend);aim(p,knee,foot,[side*.03,-.80,-.65],bend)
   gl,_=globals(p);rotate(p,foot,f*R.from_matrix(gl[foot][:3,:3]/.01).inv())
  rotate(p,14,R.from_euler('x',{'Hoe_Pilot':[3,38,12],'Seed_Pilot':[18,48,22],'Water_Pilot':[5,18,8],'Harvest_Pilot':[18,46,10]}[action][k],degrees=True))
  def arm(side,target):
   a,j,f=(6,5,4) if side=='left' else (10,9,8)
   gl,_=globals(p);A,K,F=[gl[i][:3,3] for i in (a,j,f)];L1,L2=np.linalg.norm(K-A),np.linalg.norm(F-K)
   axis=target-A;dist=np.linalg.norm(axis);axis/=dist;d=np.clip(dist,abs(L1-L2)+.001,L1+L2-.001);goal=A+axis*d
   along=(L1*L1-L2*L2+d*d)/(2*d);pole=np.array([1 if side=='left' else -1,-.65,0.]);pole-=axis*(pole@axis);pole/=np.linalg.norm(pole)
   knee=A+axis*along+pole*np.sqrt(max(0,L1*L1-along*along));aim(p,a,j,knee-A);aim(p,j,f,goal-knee)
  gl,_=globals(p);H=gl[23][:3,3]
  if action=='Hoe_Pilot':
   c=H+np.array([[-.05,.36,.20],[0,.04,.30],[-.06,.14,.25]][k]);axis=np.array([[.40,.80,.44],[.12,-.55,.83],[.28,.65,.70]][k]);axis/=np.linalg.norm(axis)
   arm('left',c+axis*.075);arm('right',c-axis*.075);w=[.85,1.,.85][k]
  elif action=='Water_Pilot':
   arm('right',H+np.array([[-.15,.12,.22],[-.14,.04,.31],[-.17,.12,.22]][k]));w=.75
  else:
   arm('right',H+np.array([[-.13,.08,.26],[-.12,-.16,.35],[-.12,.17,.22]][k]));w=([.55,0.,.15] if action=='Seed_Pilot' else [.05,.85,.6])[k]
  p[24,'weights']=np.array([w])
  gl,w=globals(p); mesh=m.mesh(gl,w)
  # Preserve scale; calibrate the authored pose to a common support plane.
  translate(p,np.array([-gl[23][0,3],-mesh[:,1].min()+.001,-gl[23][2,3]]))
  return p
 poses={a:[pose(a,k) for k in range(len(t)-1)] for a,t in TIMES.items()}
 def append(values,kind,bounds=False):
  a=np.ascontiguousarray(values,dtype='<f4'); off=len(b);b.extend(a.tobytes());vi=len(g['bufferViews']);g['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':a.nbytes});x={'bufferView':vi,'componentType':5126,'count':len(a),'type':kind}
  if bounds:x.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  i=len(g['accessors']);g['accessors'].append(x);return i
 for name,seq in poses.items():
  # Exact existing hold intervals for discrete sprites; GLB uses STEP, not invented blended transitions.
  ti=append(np.array(TIMES[name])[:,None],'SCALAR',True);a={'name':name,'channels':[],'samplers':[]}
  for (i,k) in base:
   values=np.stack([p[i,k] for p in seq]+[seq[-1][i,k]])
   if k=='rotation':
    for j in range(1,len(values)):
     if values[j]@values[j-1]<0:values[j]*=-1
   ai=append(values,{'rotation':'VEC4','translation':'VEC3','scale':'VEC3','weights':'SCALAR'}[k]);s=len(a['samplers']);a['samplers'].append({'input':ti,'output':ai,'interpolation':'STEP'});a['channels'].append({'sampler':s,'target':{'node':i,'path':k}})
  g['animations'].append(a)
 assert bytes(b[:len(old)])==old
 g['buffers'][0]['byteLength']=len(b);jb=json.dumps(g,separators=(',',':')).encode();jb+=b' '*(-len(jb)%4)
 raw=struct.pack('<4sII',b'glTF',2,28+len(jb)+len(b))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(b),b'BIN\0')+b
 out.mkdir();(out/'A01_V3_FarmingBatch02_Candidate.glb').write_bytes(raw)
 pr=g['meshes'][0]['primitives'][0];at=pr['attributes'];n=m.acc(at['NORMAL']).copy();dn=m.acc(pr['targets'][0]['NORMAL']).copy();uv=m.acc(at['TEXCOORD_0']).copy();faces=m.acc(pr['indices']).reshape(-1,3).copy();v=g['bufferViews'][g['images'][g['textures'][1]['source']]['bufferView']];off=v.get('byteOffset',0);rgba=np.asarray(Image.open(io.BytesIO(b[off:off+v['byteLength']])).convert('RGBA'));srgb=rgba[:,:,:3].astype(np.float32)/255;tex=np.where(srgb<=.04045,srgb/12.92,((srgb+.055)/1.055)**2.4).astype(np.float32)
 frames=[];images={};scale=220.;anchor=(256,448);ss=2
 for name,seq in poses.items():
  for k,p in enumerate(seq):
   gl,w=globals(p);verts=m.mesh(gl,w);mats=np.array([gl[j] for j in m.joints])@m.ib;blend=np.sum(mats[m.j]*m.w[:,:,None,None],axis=1);nn=np.einsum('nij,nj->ni',blend[:,:3,:3],n+w*dn);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
   for d,yaw in DIRS.items():
    r,u,f=camera(yaw);pp=np.column_stack([(anchor[0]+verts@r*scale)*ss,(anchor[1]-verts@u*scale)*ss,verts@f]);im=Image.fromarray(raster(pp,uv,.8+.2*np.maximum(0,nn[:,1]),faces,tex,512*ss)).convert('RGBa').resize((512,512),Image.Resampling.BOX).convert('RGBA');bounds=im.getchannel('A').getbbox();assert bounds and min(bounds[:2])>0 and max(bounds[2:])<512
    file=f'A01-{name.split("_")[0].lower()}-{d}-{k+1:02}.png';im.save(out/file);images[name,d,k]=im;frames.append({'file':file,'clip':name,'direction':d,'index':k+1,'alpha_bounds':bounds,'sha256':hashlib.sha256((out/file).read_bytes()).hexdigest(),'min_mesh_y':float(verts[:,1].min()),'hip_world':gl[23][:3,3].tolist(),'right_hand_world':gl[8][:3,3].tolist(),'left_hand_world':gl[4][:3,3].tolist(),'foot_min_y':[float(verts[z,1].min()) for z in m.masks],'wrist_px':{side:[float(anchor[0]+gl[i][:3,3]@r*scale),float(anchor[1]-gl[i][:3,3]@u*scale)] for side,i in [('left',4),('right',8)]}})
 board=Image.new('RGB',(768,8*256),'#e9e9e2');draw=ImageDraw.Draw(board)
 for row,(name,d) in enumerate([(a,d) for a in TIMES for d in ('down','right')]):
  for k in range(len(poses[name])):
   im=images[name,d,k].resize((256,256),Image.Resampling.LANCZOS);board.paste(im,(k*256,row*256),im)
   draw.text((k*256+8,row*256+8),f'{name} {d} {k+1}',fill='#182c38')
 board.save(out/'review.png')
 report={'status':'FARMING_POSE_PILOT_ONLY','source_sha256':sha,'candidate_sha256':hashlib.sha256(raw).hexdigest(),'frame_count':len(frames),'scale':scale,'anchor_px':anchor,'camera_deg':25,'timelines_seconds':TIMES,'frames':frames,'limitations':['STEP pose holds, not smooth motion.','Wrist joint positions are provisional attachment references, not verified grip pivots.','Arm targets may be clamped to reach; no actual tool, soil contact or collision validation.','Seed and harvest use empty hands; grouped curl is not individual finger grip.','Support-plane calibration per pose; not foot IK or approved seat/bed anchor.','Khronos and visual/runtime approval pending.']};(out/'manifest.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items() if k!='frames'},indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args();build(a.source,a.output)
