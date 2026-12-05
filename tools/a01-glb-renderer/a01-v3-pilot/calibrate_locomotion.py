"""Reproducible ContactIK calibration; no missing FootLock reconstruction."""
import json,sys,hashlib
from pathlib import Path
import numpy as np
from a01_foot_contact_ik import Model,read
root=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
base=root/'game-assets/candidates/characters/A01-v3/20261204'
g,b,sha=read(base/'rigged-3d/A01_V3_ContactIK_Candidate.glb')
assert sha=='14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079'
assert all(s.get('interpolation','LINEAR')=='LINEAR' for a in g['animations'] for s in a['samplers'])
m=Model(g,b);scale=220*29/331;clips={}
for a in g['animations']:
 if a['name'] not in ('Walking','Running'):continue
 tr=m.tracks(a);duration=float(max(v[0][-1] for v in tr.values()));times=np.linspace(0,duration,241)
 feet=[];heights=[];knees=[];hips=[]
 for t in times:
  gl,w=m.pose(tr,t);hip=gl[23][:3,3];q=m.mesh(gl,w,m.foot_union)
  feet.append([(gl[i][:3,3]-np.array([hip[0],0,hip[2]])).tolist() for i in (15,19)])
  heights.append([float(q[mask,1].min()) for mask in m.subm]);hips.append(hip.tolist())
  angles=[]
  for ids in ((18,17,16),(22,21,20)):
   p,k,f=[gl[i][:3,3] for i in ids];u=p-k;v=f-k;angles.append(float(np.degrees(np.arccos(np.clip(u@v/np.linalg.norm(u)/np.linalg.norm(v),-1,1)))))
  knees.append(angles)
 feet=np.array(feet);heights=np.array(heights);vel=np.diff(feet,axis=0)/(duration/240)
 contact=(heights[:-1]<=.02)&(heights[1:]<=.02)
 # Fit forward uniform root speed to compensated toe-joint velocity; proxy only.
 fitted=max(0,float(-np.mean(vel[:,:,2][contact])));assert fitted>0
 stride=fitted*duration*scale
 sensitivity={str(h):float(np.mean(np.all(heights[:-1]>h,axis=1))) for h in (.01,.02,.03)}
 clips[a['name']]={'duration':duration,'fittedStrideGroundPx':stride,'fittedSpeedModelUnitsPerSecond':fitted,'contactFraction':np.mean(contact,axis=0).tolist(),'neitherContactFraction':sensitivity,'kneeRangeDeg':[np.min(knees,axis=0).tolist(),np.max(knees,axis=0).tolist()],'hipEndpointDelta':(np.array(hips[-1])-hips[0]).tolist(),'samples':[{'phase':i/240,'feet':feet[i].tolist(),'heights':heights[i].tolist(),'knees':knees[i]} for i in range(241)]}
report={'status':'EXPERIMENTAL_CONTACTIK_CALIBRATION_NOT_ADMITTED','sourceSHA256':sha,'logicalPixelsPerModelUnit':scale,'cameraElevationDeg':25,'standingLogicalPx':29,'distancePx':200,'clips':clips,'limitations':['Toe joints and foot-weighted minimum height are proxies, not physical contact.','Full cycle assumed from source endpoints; two steps per cycle is a labeled gait convention.','FootLock exact bytes unavailable; no FootLock metrics attributed to this candidate.']}
(out/'calibration.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:{x:v[x] for x in ('duration','fittedStrideGroundPx','contactFraction','neitherContactFraction','kneeRangeDeg')} for k,v in clips.items()},indent=2))
