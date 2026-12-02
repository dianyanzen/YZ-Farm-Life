"""Resume-safe intake of the locked legacy A01 archive; never overwrite or delete."""
import argparse
import hashlib
import io
import json
import os
import stat
import zipfile
from pathlib import Path
from PIL import Image

BLOB = '6822e6d3fb4bc37a9dbb999745c5ef67170cd067'
SHA = '83e482e37948bb1a4381a9f40209f02046b6213d36caf7639e7675812072c91e'
EXPECTED = {f'A01-{clip}-{direction}-{i:02}.png'
            for clip,n in (('idle_9',8),('walking',12),('running',12))
            for direction in ('front','back','left','right') for i in range(n)}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def inspect_archive(source):
    require(source.stat().st_size <= 64*1024*1024, 'Archive too large')
    raw = source.read_bytes()
    require(len(raw)<=64*1024*1024 and hashlib.sha256(raw).hexdigest()==SHA and
            hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==BLOB, 'Archive identity mismatch')
    frames = {}; hashes = set(); total = 0
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        entries=z.infolist()
        require(len(entries)==129 and {x.filename for x in entries}==EXPECTED|{'manifest.json'}, 'Unexpected archive inventory')
        for entry in entries:
            total+=entry.file_size
            require(not entry.is_dir() and not stat.S_ISLNK(entry.external_attr>>16) and entry.file_size<=2*1024*1024 and total<=64*1024*1024, 'Unsafe archive entry')
            data=z.read(entry)
            if entry.filename=='manifest.json':
                json.loads(data); continue
            with Image.open(io.BytesIO(data)) as im:
                require(im.format=='PNG' and im.mode=='RGBA' and im.size==(512,512), 'Invalid PNG')
                alpha=im.getchannel('A'); bounds=alpha.getbbox()
                require(bounds and min(bounds[:2])>0 and max(bounds[2:])<512 and alpha.getextrema()[0]==0, 'Invalid alpha')
            digest=hashlib.sha256(data).hexdigest()
            require(digest not in hashes, 'Duplicate PNG'); hashes.add(digest)
            frames[entry.filename]=data
    manifest={'status':'EXPERIMENTAL_CANDIDATE','source_git_blob':BLOB,'source_sha256':SHA,
              'frame_count':len(frames),'visual_qa':'PENDING','frames':[]}
    for name,data in sorted(frames.items()):
        with Image.open(io.BytesIO(data)) as im:
            manifest['frames'].append({'file':name,'sha256':hashlib.sha256(data).hexdigest(),'alpha_bounds':list(im.getchannel('A').getbbox())})
    return frames,manifest


def safe_type(path, directory):
    s=path.lstat()
    require(not stat.S_ISLNK(s.st_mode) and not (getattr(s,'st_file_attributes',0)&0x400), 'Link/reparse point: '+str(path))
    require(stat.S_ISDIR(s.st_mode) if directory else stat.S_ISREG(s.st_mode), 'Unexpected file type: '+str(path))


def check_ancestors(dest):
    for p in reversed(dest.parents):
        safe_type(p,True)


def inventory(dest, frames, manifest):
    safe_type(dest,True)
    names={p.name for p in dest.iterdir()}
    require(names<=set(frames)|{'manifest.json'}, 'Foreign destination content')
    for name in names-{'manifest.json'}:
        p=dest/name; safe_type(p,False)
        require(p.read_bytes()==frames[name], 'Existing frame differs: '+name)
    if 'manifest.json' in names:
        p=dest/'manifest.json'; safe_type(p,False)
        require(names==set(frames)|{'manifest.json'}, 'Incomplete published destination')
        require(json.loads(p.read_bytes())==manifest, 'Existing manifest differs')
    return names


def create(path,data):
    with path.open('xb') as f:
        f.write(data); f.flush(); os.fsync(f.fileno())
    safe_type(path,False)
    require(path.read_bytes()==data, 'Write verification failed: '+path.name)


def publish(dest, frames, manifest):
    # Single operator, trusted local directory; no concurrent writer supported.
    dest=Path(os.path.abspath(dest))
    check_ancestors(dest)
    if not dest.exists() and not dest.is_symlink():
        dest.mkdir(exist_ok=False)
    names=inventory(dest,frames,manifest)
    if 'manifest.json' in names:
        return 'ALREADY_VERIFIED',0
    written=0
    for name,data in sorted(frames.items()):
        if name not in names:
            create(dest/name,data); written+=1
    require(inventory(dest,frames,manifest)==set(frames), 'Incomplete frame set')
    create(dest/'manifest.json',(json.dumps(manifest,indent=2)+'\n').encode())
    inventory(dest,frames,manifest)
    return 'CANDIDATE_VERIFIED',written


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source',type=Path,required=True)
    p.add_argument('--destination',type=Path,required=True)
    p.add_argument('--apply',action='store_true')
    args=p.parse_args()
    frames,manifest=inspect_archive(args.source)
    if args.apply:
        status,written=publish(args.destination,frames,manifest)
    else:
        status,written='ARCHIVE_VERIFIED_DRY_RUN',0
    print(json.dumps({'status':status,'frames':len(frames),'new_frames':written,
                      'source_sha256':SHA,'visual_qa':'PENDING','runtime_approval':'NOT_GRANTED'},indent=2))


if __name__=='__main__': main()
