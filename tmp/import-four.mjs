import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const root=fs.realpathSync(process.argv[2]||process.cwd());
const sha=b=>createHash('sha256').update(b).digest('hex');
const files=JSON.parse(fs.readFileSync(path.join(dir,'checksums.json'),'utf8'));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'game-assets/catalog/yanzen-identity-v2-batch-001.json'),'utf8'));
if(files.length!==4||new Set(files.map(f=>f.filename)).size!==4)throw Error('Expected four directions');
const verified=files.map(f=>{
 if(!/^body-(front|left|right|back)\.png$/.test(f.filename)||f.path!=='game-assets/masters/characters/A01/identity-v2/'+f.filename)throw Error('Invalid path');
 const m=manifest.files.find(x=>x.filename===f.filename); if(!m||m.path!==f.path||m.sha256!==f.sha256||m.bytes!==f.bytes||m.width!==1024||m.height!==1536)throw Error('Manifest mismatch: '+f.filename);
 const b=fs.readFileSync(path.join(dir,f.filename)); const target=path.join(root,f.path);
 if(b.length!==f.bytes||sha(b)!==f.sha256||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||b.readUInt32BE(16)!==1024||b.readUInt32BE(20)!==1536||b[25]!==6)throw Error('Invalid PNG: '+f.filename);
 for(let q=target;q!==root;q=path.dirname(q)){if(fs.existsSync(q)&&fs.lstatSync(q).isSymbolicLink())throw Error('Symlink refused: '+q);}
 if(fs.existsSync(target)&&sha(fs.readFileSync(target))!==f.sha256)throw Error('Existing differing file; stop: '+target);
 return {target,b,f};
});
for(const {target,b,f} of verified){fs.mkdirSync(path.dirname(target),{recursive:true});if(!fs.existsSync(target))fs.writeFileSync(target,b,{flag:'wx'});if(sha(fs.readFileSync(target))!==f.sha256)throw Error('Post-write mismatch');console.log('VERIFIED '+f.path);}
console.log('Four candidate masters verified; no runtime activation or git commit.');
