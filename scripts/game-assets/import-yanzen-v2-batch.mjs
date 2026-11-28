import {readFileSync,writeFileSync,existsSync,mkdirSync,lstatSync,realpathSync} from "node:fs";
import {resolve,dirname,relative,isAbsolute} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
const root=realpathSync(fileURLToPath(new URL("../../",import.meta.url)));
const manifest=JSON.parse(readFileSync(resolve(root,"game-assets/catalog/yanzen-identity-v2-batch-001.json"),"utf8"));
if(process.argv.length!==3)throw new Error("Usage: node scripts/game-assets/import-yanzen-v2-batch.mjs <extracted package folder>");
const source=realpathSync(process.argv[2]);
const sha=b=>createHash("sha256").update(b).digest("hex");
const prefix="game-assets/masters/characters/A01/identity-v2/";
const inside=(base,path)=>{const r=relative(base,path);return !!r&&!r.startsWith("..")&&!isAbsolute(r);};
const seen=new Set();
const verified=manifest.files.filter(f=>f.status!=="SUPERSEDED_LOCAL_CANDIDATE").map(f=>{
 if(!/^[a-z-]+\.png$/.test(f.filename)||!f.path.startsWith(prefix)||!/^game-assets\/masters\/characters\/A01\/identity-v2\/(?:expressions\/)?[a-z-]+\.png$/.test(f.path)||seen.has(f.path))throw new Error("Invalid/duplicate manifest path");
 seen.add(f.path);
 const input=resolve(source,f.filename),target=resolve(root,f.path);
 if(!inside(source,input)||!inside(root,target)||lstatSync(input).isSymbolicLink())throw new Error("Unsafe path");
 const b=readFileSync(input);
 if(b.length!==f.bytes||sha(b)!==f.sha256||b.length<33||b.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||b.toString("ascii",12,16)!=="IHDR"||b.readUInt32BE(16)!==f.width||b.readUInt32BE(20)!==f.height||b[25]!==6)throw new Error("PNG validation failed: "+f.filename);
 for(let p=target;p!==root;p=dirname(p)){if(existsSync(p)&&lstatSync(p).isSymbolicLink())throw new Error("Symlink rejected: "+p);}
 if(existsSync(target)&&sha(readFileSync(target))!==f.sha256)throw new Error("Refusing overwrite: "+f.path);
 return {f,b,target};
});
for(const {f,b,target} of verified){
 if(!existsSync(target)){mkdirSync(dirname(target),{recursive:true});writeFileSync(target,b,{flag:"wx"});}
 if(sha(readFileSync(target))!==f.sha256)throw new Error("Post-write hash mismatch");
 console.log("VERIFIED "+f.path);
}
console.log("Imported "+verified.length+" candidate masters. No git commit, public runtime, or approval changed. Stage these paths and regenerate asset indexes before committing.");
