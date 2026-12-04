"""Repair stale float animation accessor bounds in embedded GLB 2.0 files.
No geometry, animation samples, textures, skeleton, or BIN chunk changes.
Usage: python repair_animation_bounds.py INPUT.glb OUTPUT.glb
"""
import argparse
import copy
import hashlib
import json
import math
import struct
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def parse(raw):
    require(len(raw) >= 28 and struct.unpack_from('<4sII', raw) == (b'glTF', 2, len(raw)), 'Invalid GLB header')
    size, kind = struct.unpack_from('<I4s', raw, 12)
    require(kind == b'JSON' and size % 4 == 0 and size + 28 <= len(raw), 'Invalid JSON chunk')
    length, kind = struct.unpack_from('<I4s', raw, 20 + size)
    require(kind == b'BIN\x00' and length % 4 == 0 and 28 + size + length == len(raw), 'Expected a single embedded BIN chunk')
    g = json.loads(raw[20:20+size])
    binary = raw[28+size:]
    require(g['asset']['version'] == '2.0' and len(g['buffers']) == 1 and 'uri' not in g['buffers'][0], 'Unsupported buffer layout')
    require(0 < g['buffers'][0]['byteLength'] <= len(binary) <= g['buffers'][0]['byteLength'] + 3, 'Invalid buffer length')
    return g, binary


def bounds(g, binary, idx):
    a = g['accessors'][idx]
    require(a['componentType'] == 5126 and a['type'] in ('SCALAR','VEC3','VEC4') and not a.get('normalized') and 'sparse' not in a, f'Unsupported animation accessor {idx}')
    width = {'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
    v = g['bufferViews'][a['bufferView']]
    base = v.get('byteOffset',0)
    offset = a.get('byteOffset',0)
    stride = v.get('byteStride',4*width)
    count = a['count']
    require(v['buffer'] == 0 and base >= 0 and offset >= 0 and count > 0 and stride >= 4*width and stride % 4 == 0 and base + v['byteLength'] <= g['buffers'][0]['byteLength'] and offset+(count-1)*stride+4*width <= v['byteLength'], f'Invalid accessor layout {idx}')
    lo, hi = [math.inf]*width, [-math.inf]*width
    for i in range(count):
        values = struct.unpack_from('<' + 'f'*width, binary, base+offset+i*stride)
        require(all(math.isfinite(x) for x in values), f'Nonfinite animation data {idx}')
        lo = [min(x,y) for x,y in zip(lo,values)]
        hi = [max(x,y) for x,y in zip(hi,values)]
    return {'min':lo,'max':hi}


def f32(x):
    return struct.unpack('<f',struct.pack('<f',x))[0]


def repair(source, output):
    require(source.resolve() != output.resolve(), 'Refusing to overwrite source')
    require(not output.exists(), 'Output already exists')
    raw = source.read_bytes()
    original, binary = parse(raw)
    g = copy.deepcopy(original)
    indices = sorted({s['output'] for a in g.get('animations',[]) for s in a['samplers']})
    require(indices, 'No animation outputs found')
    changes = []
    for i in indices:
        a = g['accessors'][i]
        if not ('min' in a or 'max' in a):
            continue
        computed = bounds(g,binary,i)
        keys = [k for k in computed if k in a and [f32(x) for x in a[k]] != computed[k]]
        if keys:
            for k in keys:
                a[k] = computed[k]
            changes.append({'accessor':i,'fields':keys})
    # Verify that the only JSON changes are the explicitly repaired bounds.
    restored = copy.deepcopy(g)
    for change in changes:
        for k in change['fields']:
            i = change['accessor']
            restored['accessors'][i][k] = original['accessors'][i][k]
    require(restored == original, 'Unexpected metadata modification')
    payload = json.dumps(g, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode('utf-8')
    payload += b' ' * (-len(payload)%4)
    result = struct.pack('<4sII',b'glTF',2,28+len(payload)+len(binary)) + struct.pack('<I4s',len(payload),b'JSON')+payload+struct.pack('<I4s',len(binary),b'BIN\x00')+binary
    verified, verified_bin = parse(result)
    require(verified == g and verified_bin == binary, 'Round-trip integrity failure')
    for i in indices:
        a = verified['accessors'][i]
        if 'min' not in a and 'max' not in a:
            continue
        computed = bounds(verified,verified_bin,i)
        require(all([f32(x) for x in a[k]] == computed[k] for k in computed if k in a), f'Bounds verification failed: {i}')
    with output.open('xb') as f:
        f.write(result)
    require(output.read_bytes() == result, 'Output verification failed')
    return {'status':'ANIMATION_BOUNDS_PASS','source':source.name,'output':output.name,'source_sha256':hashlib.sha256(raw).hexdigest(),'output_sha256':hashlib.sha256(result).hexdigest(),'binary_sha256':hashlib.sha256(binary).hexdigest(),'binary_unchanged':True,'animation_outputs_checked':len(indices),'repaired_accessors':len(changes),'changes':changes,'khronos_validation':'NOT_RUN'}


if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path); p.add_argument('output',type=Path)
    args=p.parse_args()
    print(json.dumps(repair(args.source,args.output),indent=2))
