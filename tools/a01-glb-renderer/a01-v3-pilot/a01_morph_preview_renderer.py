"""A01 ContactIK pilot renderer, no Blender. Requires numpy, scipy, Pillow, numba,
and a01_foot_contact_ik.py alongside this file. Not a runtime asset importer.
Usage: python a01_morph_preview_renderer.py INPUT.glb OUTPUT_DIR
"""
import argparse, hashlib, io, json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from numba import njit
from a01_foot_contact_ik import Model,read
EXPECTED='14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079'
@njit
def raster(p,uv,shade,faces,tex,size):
 out=np.zeros((size,size,4),np.uint8); depth=np.full((size,size),-1e10)
 for a,b,c in faces:
  x0,y0,z0=p[a];x1,y1,z1=p[b];x2,y2,z2=p[c];den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(den)<1e-8:continue
  for y in range(max(0,int(np.floor(min(y0,y1,y2)))),min(size,int(np.ceil(max(y0,y1,y2)))+1)):
   for x in range(max(0,int(np.floor(min(x0,x1,x2)))),min(size,int(np.ceil(max(x0,x1,x2)))+1)):
    u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den;v=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den;w=1-u-v
    if min(u,v,w)<0:continue
    z=u*z0+v*z1+w*z2
    if z<=depth[y,x]:continue
    tx=(u*uv[a,0]+v*uv[b,0]+w*uv[c,0])*tex.shape[1]-.5;ty=(u*uv[a,1]+v*uv[b,1]+w*uv[c,1])*tex.shape[0]-.5;ix=int(np.floor(tx));iy=int(np.floor(ty));fx=tx-ix;fy=ty-iy;s=u*shade[a]+v*shade[b]+w*shade[c];depth[y,x]=z
    for k in range(3):
     c0=tex[iy%tex.shape[0],ix%tex.shape[1],k]*(1-fx)+tex[iy%tex.shape[0],(ix+1)%tex.shape[1],k]*fx;c1=tex[(iy+1)%tex.shape[0],ix%tex.shape[1],k]*(1-fx)+tex[(iy+1)%tex.shape[0],(ix+1)%tex.shape[1],k]*fx
     linear=min(1.,max(0.,(c0*(1-fy)+c1*fy)*s));srgb=12.92*linear if linear<=.0031308 else 1.055*linear**(1/2.4)-.055;out[y,x,k]=min(255,max(0,int(srgb*255+.5)))
    out[y,x,3]=255
 return out

def camera(yaw):
 a,e=np.deg2rad([yaw,25]);right=np.array([np.cos(a),0,-np.sin(a)]);h=np.array([np.sin(a),0,np.cos(a)]);v=np.array([0.,1.,0.]);return right,v*np.cos(e)-h*np.sin(e),h*np.cos(e)+v*np.sin(e)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('output',type=Path);args=ap.parse_args();g,b,sha=read(args.source)
 if sha!=EXPECTED or args.output.exists():raise ValueError('Source hash mismatch or output already exists')
 m=Model(g,b);pr=g['meshes'][0]['primitives'][0];at=pr['attributes'];n=m.acc(at['NORMAL']);dn=m.acc(pr['targets'][0]['NORMAL']);uv=m.acc(at['TEXCOORD_0']);faces=m.acc(pr['indices']).reshape(-1,3);v=g['bufferViews'][g['images'][g['textures'][1]['source']]['bufferView']];off=v.get('byteOffset',0);rgba=np.asarray(Image.open(io.BytesIO(b[off:off+v['byteLength']])).convert('RGBA'));assert (rgba[:,:,3]==255).all();srgb=rgba[:,:,:3].astype(np.float32)/255;tex=np.where(srgb<=.04045,srgb/12.92,((srgb+.055)/1.055)**2.4).astype(np.float32)
 spec={'Idle_9':4,'Walking':8,'Running':8};dirs={'front':0,'back':180,'left':90,'right':-90};poses={};stats={};durations={};scale=220.;anchor=(256,448);ss=2
 for a in g['animations']:
  name=a['name'];tr=m.tracks(a);dur=max(t[-1] for t,_,_,_ in tr.values());durations[name]=float(dur);poses[name]=[];maxm=0.;floor=1e9;weights=[]
  for i in range(spec[name]):
   t=dur*i/spec[name];gl,w=m.pose(tr,t);p=m.mesh(gl,w);p0=m.mesh(gl,0);maxm=max(maxm,float(np.linalg.norm(p-p0,axis=1).max()));floor=min(floor,float(p[:,1].min()));weights.append(w);mats=np.array([gl[j] for j in m.joints])@m.ib;blend=np.sum(mats[m.j]*m.w[:,:,None,None],axis=1);nn=np.einsum('nij,nj->ni',blend[:,:3,:3],n+w*dn);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);hip=gl[23][:3,3];p-=np.array([hip[0],0,hip[2]])
   poses[name].append((p,nn))
  stats[name]={'sampled_morph_weights':weights,'max_morph_world_displacement':maxm,'min_mesh_y':floor}
  assert (name=='Idle_9' and maxm==0) or (name!='Idle_9' and maxm>0)
 for frames in poses.values():
  for p,n in frames:
   for yaw in dirs.values():
    r,u,f=camera(yaw);x=anchor[0]+p@r*scale;y=anchor[1]-p@u*scale
    assert min(x.min(),y.min())>4 and max(x.max(),y.max())<508,'Pilot frame clipping'
 args.output.mkdir();frames=[];images={}
 for name,ps in poses.items():
  for d,yaw in dirs.items():
   r,u,f=camera(yaw);images[name,d]=[]
   for i,(p,n) in enumerate(ps):
    pp=np.column_stack([(anchor[0]+p@r)*ss,(anchor[1]-p@u)*ss,p@f]);pp[:,0]=(anchor[0]+p@r*scale)*ss;pp[:,1]=(anchor[1]-p@u*scale)*ss;shade=.8+.2*np.maximum(0,n[:,1]);im=Image.fromarray(raster(pp,uv,shade,faces,tex,512*ss)).convert('RGBa').resize((512,512),Image.Resampling.BOX).convert('RGBA');bounds=im.getchannel('A').getbbox();assert bounds and min(bounds[:2])>0 and max(bounds[2:])<512 and im.getchannel('A').getextrema()==(0,255);file=f'A01-{name.lower()}-{d}-{i:02}.png';im.save(args.output/file);frames.append({'file':file,'clip':name,'direction':d,'index':i,'alpha_bounds':bounds,'sha256':hashlib.sha256((args.output/file).read_bytes()).hexdigest()});images[name,d].append(im)
  print(name,'rendered',flush=True)
 sheet=Image.new('RGB',(1024,840),'#e9e9e2');draw=ImageDraw.Draw(sheet);draw.text((12,10),'A01 V3 | 25-degree camera | Contact IK + Finger Curl',fill='#182c38')
 for col,d in enumerate(dirs):draw.text((col*256+90,32),d.upper(),fill='#182c38')
 for row,name in enumerate(spec):
  draw.text((8,54+row*260),name,fill='#182c38')
  for col,d in enumerate(dirs):
   im=images[name,d][0 if name=='Idle_9' else 2].resize((256,256),Image.Resampling.LANCZOS);sheet.paste(im,(col*256,55+row*260),im)
 sheet.save(args.output/'preview.png')
 for name,count in spec.items():
  seq=[]
  for i in range(count):
   board=Image.new('RGB',(1024,280),'#e9e9e2');dr=ImageDraw.Draw(board)
   for col,d in enumerate(dirs):
    dr.text((col*256+90,5),d.upper(),fill='#182c38');im=images[name,d][i].resize((256,256),Image.Resampling.LANCZOS);board.paste(im,(col*256,24),im)
   seq.append(board)
  seq[0].save(args.output/f'{name}.gif',save_all=True,append_images=seq[1:],duration=round(durations[name]*1000/count),loop=0,disposal=2)
 report={'status':'PILOT_ONLY','source_sha256':sha,'camera_elevation_deg':25,'anchor_px':anchor,'pixels_per_world_unit':scale,'size':[512,512],'supersample':ss,'clips':stats,'durations':durations,'frame_count':len(frames),'frames':frames,'limitations':['Only trusted A01 ContactIK source, one morph target.','Base-color and normals shading only; tangent and PBR maps not rendered.','Fixed 220 px/world pilot scale, not approved runtime calibration.','No mesh intersection test or runtime/visual approval.','No release asset import.']};(args.output/'manifest.json').write_text(json.dumps(report,indent=2));print('PASS',len(frames),'pilot frames',flush=True)
if __name__=='__main__':main()
