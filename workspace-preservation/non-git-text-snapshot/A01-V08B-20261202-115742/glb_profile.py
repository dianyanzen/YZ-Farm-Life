"""Bounded, read-only GLB preflight. A candidate profile is not renderer approval."""
import argparse
import hashlib
import json
import math
import struct
from pathlib import Path

MAX_BYTES = 64 * 1024 * 1024
ROLES = ('Hips', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'LeftHand', 'RightHand')
ATTRS = {'POSITION': ('VEC3', (5126,)), 'NORMAL': ('VEC3', (5126,)),
         'TEXCOORD_0': ('VEC2', (5126,)), 'JOINTS_0': ('VEC4', (5121, 5123)),
         'WEIGHTS_0': ('VEC4', (5126,))}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
SIZE = {5121: 1, 5123: 2, 5125: 4, 5126: 4}


def need(ok, message):
    if not ok:
        raise ValueError(message)


def at(items, i):
    need(type(i) is int and 0 <= i < len(items), 'Invalid index: '+str(i))
    return items[i]


def parse(path):
    need(20 <= path.stat().st_size <= MAX_BYTES, 'GLB size out of bounds')
    raw = path.read_bytes()
    need(20 <= len(raw) <= MAX_BYTES, 'GLB size out of bounds')
    need(struct.unpack_from('<4sII', raw) == (b'glTF', 2, len(raw)), 'Invalid GLB header')
    n, kind = struct.unpack_from('<I4s', raw, 12)
    need(kind == b'JSON' and n % 4 == 0 and 28+n <= len(raw), 'Invalid JSON chunk')
    g = json.loads(raw[20:20+n])
    nbin, kind = struct.unpack_from('<I4s', raw, 20+n)
    need(kind == b'BIN\0' and nbin % 4 == 0 and 28+n+nbin == len(raw), 'Invalid BIN chunk')
    need(g['asset']['version'] == '2.0', 'Unsupported asset version')
    return g, raw[28+n:], hashlib.sha256(raw).hexdigest()


def inspect(path, prefix='mixamorig:', expect=None):
    g, binary, sha = parse(path)
    need(expect is None or expect == sha, 'Source SHA256 mismatch')
    need(not g.get('extensionsUsed') and not g.get('extensionsRequired'), 'Extensions not supported in candidate subset')
    buffers = g['buffers']
    need(len(buffers)==1 and 'uri' not in buffers[0], 'Embedded buffer required')
    length = buffers[0]['byteLength']
    need(type(length) is int and 0 < length <= len(binary) <= length+3, 'Buffer length mismatch')
    views, accessors = g['bufferViews'], g['accessors']
    def view(i):
        v = at(views, i); start=v.get('byteOffset',0); size=v['byteLength']
        need(v['buffer']==0 and type(start) is int and type(size) is int and start>=0 and size>0 and start+size<=length, 'Invalid buffer view')
        return v
    def accessor(i, kind, types):
        a=at(accessors,i)
        need(a['type']==kind and a['componentType'] in types and not a.get('normalized') and 'sparse' not in a, 'Unsupported accessor '+str(i))
        v=view(a['bufferView']); item=WIDTH[kind]*SIZE[a['componentType']]
        count=a['count']; start=a.get('byteOffset',0); stride=v.get('byteStride',item)
        need(all(type(x) is int for x in (count,start,stride)) and count>0 and start>=0 and stride>=item and start+(count-1)*stride+item<=v['byteLength'], 'Accessor exceeds view '+str(i))
        return count
    nodes=g['nodes']; skins=g['skins']; meshes=g['meshes']
    mesh_nodes=[i for i,n in enumerate(nodes) if 'mesh' in n]
    need(len(mesh_nodes)==1 and len(meshes)==1 and len(skins)==1, 'Single skinned mesh required')
    mesh_node=mesh_nodes[0]; node=nodes[mesh_node]; skin=at(skins,node['skin']); mesh=at(meshes,node['mesh'])
    need(len(mesh['primitives'])==1, 'Multiple primitives unsupported')
    p=mesh['primitives'][0]; attrs=p['attributes']
    need(p.get('mode',4)==4 and not p.get('targets') and not any(k.startswith('JOINTS_') and k!='JOINTS_0' or k.startswith('WEIGHTS_') and k!='WEIGHTS_0' for k in attrs), 'Unsupported primitive')
    counts=[accessor(attrs[k],kind,types) for k,(kind,types) in ATTRS.items()]
    need(len(set(counts))==1, 'Vertex count mismatch')
    indices=accessor(p['indices'],'SCALAR',(5121,5123,5125)); need(indices%3==0,'Invalid triangles')
    joints=skin['joints']; need(len(joints)==len(set(joints)) and all(type(i) is int and 0<=i<len(nodes) for i in joints), 'Invalid joints')
    need(accessor(skin['inverseBindMatrices'],'MAT4',(5126,))==len(joints), 'Inverse bind count mismatch')
    scene=at(g['scenes'],g.get('scene',0)); visited=set()
    def walk(i):
        n=at(nodes,i); need(i not in visited, 'Cycle or shared node'); visited.add(i)
        need('matrix' not in n and 'weights' not in n, 'Only TRS nodes supported')
        for child in n.get('children',[]): walk(child)
    for i in scene['nodes']: walk(i)
    need(mesh_node in visited and set(joints)<=visited, 'Skin outside active scene')
    roles={}
    for role in ROLES:
        matches=[i for i in joints if nodes[i].get('name')==prefix+role]
        need(len(matches)==1, 'Missing or ambiguous role: '+role)
        roles[role]=matches[0]
    material=at(g['materials'],p['material']); pbr=material.get('pbrMetallicRoughness',{})
    need(material.get('alphaMode','OPAQUE')=='OPAQUE' and pbr.get('baseColorFactor',[1,1,1,1])==[1,1,1,1], 'Unsupported base material')
    info=pbr['baseColorTexture']; need(info.get('texCoord',0)==0, 'Only TEXCOORD_0 supported')
    texture=at(g['textures'],info['index']); sampler=at(g['samplers'],texture['sampler']) if 'sampler' in texture else {}
    need(sampler.get('wrapS',10497)==sampler.get('wrapT',10497)==10497, 'Only repeat wrapping supported')
    image=at(g['images'],texture['source']); need('uri' not in image and image.get('mimeType') in ('image/png','image/jpeg'), 'Embedded PNG/JPEG required'); view(image['bufferView'])
    clips={}
    for a in g.get('animations',[]):
        name=a['name']; need(name and name not in clips, 'Missing/duplicate animation name')
        channels=a['channels']; targets=set(); end=0.
        for c in channels:
            s=at(a['samplers'],c['sampler']); target=c['target']; idx=target['node']; prop=target['path']
            need(idx in visited and prop in ('translation','rotation','scale') and (idx,prop) not in targets, 'Unsupported animation target')
            targets.add((idx,prop)); need(s.get('interpolation','LINEAR')=='LINEAR', 'Only LINEAR supported')
            count=accessor(s['input'],'SCALAR',(5126,)); need(count>=2 and accessor(s['output'],'VEC4' if prop=='rotation' else 'VEC3',(5126,))==count, 'Invalid animation track count')
            t=at(accessors,s['input']); v=view(t['bufferView']); base=v.get('byteOffset',0)+t.get('byteOffset',0); stride=v.get('byteStride',4)
            times=[struct.unpack_from('<f',binary,base+i*stride)[0] for i in range(count)]
            need(all(math.isfinite(x) for x in times) and times[0]>=0 and all(x<y for x,y in zip(times,times[1:])), 'Invalid animation timestamps')
            end=max(end,times[-1])
        need(end>0,'Empty animation'); clips[name]={'duration_seconds':end,'channels':len(channels)}
    need(clips,'No animation clips')
    return {'status':'STRUCTURE_CANDIDATE','source_sha256':sha,'mesh_node':mesh_node,'mesh':node['mesh'],'skin':node['skin'],
            'attributes':{k:attrs[k] for k in ATTRS},'indices':p['indices'],'vertices':counts[0],'triangles':indices//3,
            'joint_count':len(joints),'joint_roles':roles,'base_color_texture':info['index'],'clips':clips,
            'profile_pending':['owner identity and provenance','clip role and frame count mapping','forward axis and world scale','pixel/pose/render QA'],
            'limitations':['Structural subset only; does not validate all accessor values or decode textures.', 'No rendering, retargeting, PBR, asset admission or runtime approval.']}


def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('glb',type=Path); p.add_argument('output',type=Path); p.add_argument('--bone-prefix',default='mixamorig:'); p.add_argument('--expect-sha256'); args=p.parse_args()
    report=inspect(args.glb,args.bone_prefix,args.expect_sha256)
    with args.output.open('x',encoding='utf-8') as f: json.dump(report,f,indent=2,allow_nan=False); f.write('\n')
    print(json.dumps(report,indent=2))

if __name__=='__main__': main()
