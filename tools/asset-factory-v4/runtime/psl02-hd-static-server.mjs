import {createServer} from 'node:http';
import {access,readFile,realpath,stat} from 'node:fs/promises';
import {constants} from 'node:fs';
import {extname,resolve,sep} from 'node:path';

const root=await realpath(process.env.PSL02_STATIC_ROOT||'/srv/tester');
const port=Number(process.env.PORT||3000);
const identity=JSON.parse(await readFile(resolve(root,'build-identity.json'),'utf8'));
const sceneManifest=JSON.parse(await readFile(resolve(root,'runtime-scene-manifest.json'),'utf8'));
if(identity.sceneId!=='psl02-hd-living-map'||identity.grid?.columns!==48||identity.grid?.rows!==24||identity.farmPlotCount!==48)throw Error('Refusing to serve package without the canonical HD scene identity.');
const mime=new Map([['.html','text/html; charset=utf-8'],['.css','text/css; charset=utf-8'],['.js','text/javascript; charset=utf-8'],['.mjs','text/javascript; charset=utf-8'],['.json','application/json; charset=utf-8'],['.png','image/png'],['.webp','image/webp'],['.svg','image/svg+xml'],['.ico','image/x-icon']]);
function send(res,status,body,type='text/plain; charset=utf-8',headers={}){const bytes=Buffer.isBuffer(body)?body:Buffer.from(body);res.writeHead(status,{'Cache-Control':'no-store','Content-Length':bytes.length,'Content-Type':type,'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',...headers});res.end(bytes);}
const identityScript='<script id="yz-hd-build-identity">window.__YZ_HD_BUILD_IDENTITY='+JSON.stringify(identity).replace(/</g,'\\u003c')+';</script>';
createServer(async(req,res)=>{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');send(res,405,'Method not allowed');return;}
  let pathname;try{pathname=decodeURIComponent(new URL(req.url||'/', 'http://localhost').pathname);}catch{send(res,400,'Bad request');return;}
  if(pathname==='/__health'){send(res,200,JSON.stringify({ok:true,buildId:identity.buildId,sceneId:identity.sceneId,mapRevision:identity.mapRevision,labSha:identity.labSha}),'application/json; charset=utf-8');return;}
  if(pathname==='/'||pathname==='/index.html'||pathname==='/lab/'){res.writeHead(302,{Location:'/lab/psl02/','Cache-Control':'no-store'});res.end();return;}
  if(pathname==='/lab/psl02'){res.writeHead(308,{Location:'/lab/psl02/','Cache-Control':'no-store'});res.end();return;}
  if(pathname==='/build-identity.json'){send(res,200,JSON.stringify(identity,null,2)+'\n','application/json; charset=utf-8');return;}
  if(pathname==='/runtime-scene-manifest.json'){send(res,200,JSON.stringify(sceneManifest,null,2)+'\n','application/json; charset=utf-8');return;}
  const file=resolve(root,'.'+pathname);
  if(file!==root&&!file.startsWith(root+sep)){send(res,403,'Forbidden');return;}
  try{
    let candidate=file;
    const info=await stat(candidate);
    if(info.isDirectory())candidate=resolve(candidate,'index.html');
    const actual=await realpath(candidate);
    if(actual!==root&&!actual.startsWith(root+sep)){send(res,403,'Forbidden');return;}
    await access(actual,constants.R_OK);
    const actualInfo=await stat(actual);
    if(!actualInfo.isFile()){send(res,404,'Not found');return;}
    let body=await readFile(actual);
    if(actual===resolve(root,'lab','psl02','index.html')){
      const html=body.toString('utf8');
      const csp=/<meta http-equiv="Content-Security-Policy"[^>]*>/i;
      if(!csp.test(html))throw Error('HD scene lost its expected CSP marker.');
      body=Buffer.from(html.replace(csp,match=>match+identityScript),'utf8');
    }
    const responseBody=req.method==='HEAD'?Buffer.alloc(0):body;
    send(res,200,responseBody,mime.get(extname(actual).toLowerCase())||'application/octet-stream');
  }catch(e){send(res,e?.code==='EACCES'?403:404,e?.code==='EACCES'?'Forbidden':'Not found');}
}).listen(port,'0.0.0.0',()=>process.stdout.write('Canonical PSL-02 HD QA server listening on port '+port+'; scene='+identity.sceneId+'; revision='+identity.mapRevision+'\n'));
