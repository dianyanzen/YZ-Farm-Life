// Isolated PSL-02 native master overlay; keep gameplay core byte-identical.
export function transform(html,plan){
  const replace=(from,to)=>{if(html.split(from).length!==2)throw Error("Expected unique source marker: "+from);html=html.replace(from,to)};
  const code=`
// Latest PSL-02 living-world artwork overlay. Review candidate only.
const livingMasterPlan=[{"owner":"nursery","name":"nursery-01.png","sourceBlob":"e216681f3053a8ff89d814d8c113708003875c87","displayWidth":36,"displayHeight":30,"part":null},{"owner":"faucet","name":"faucet-01.png","sourceBlob":"4c3fdb7b19e3304b2e7ddf88165e3ef3b2eff365","displayWidth":30,"displayHeight":40,"part":null},{"owner":"tank","name":"tank-stand-01.png","sourceBlob":"de878e58d08fea7558e34e865e7a3828c18ca58e","displayWidth":38,"displayHeight":42,"part":"stand"},{"owner":"tank","name":"water-tank-01.png","sourceBlob":"89c707264ab1261cb79abb32cf51b18a6d1e486e","displayWidth":36,"displayHeight":48,"part":"vessel"},{"owner":"compost","name":"compost-01.png","sourceBlob":"62f398822356f123bcd9a153dd2179a2b5b48d5e","displayWidth":36,"displayHeight":36,"part":null},{"owner":"banana","name":"banana-01.png","sourceBlob":"2c9e6bbacc1fe8fbf25f5d7ff6c04a03284e3c1d","displayWidth":96,"displayHeight":82,"part":null},{"owner":"tree1","name":"tree-01.png","sourceBlob":"a66577ad16b0fa76c6d92358a51904406c0c1544","displayWidth":120,"displayHeight":112,"part":null},{"owner":"tree2","name":"tree-02.png","sourceBlob":"0489b293efb1c2ac71d34c2b669e5dc0de5a877e","displayWidth":112,"displayHeight":96,"part":null},{"owner":"tree3","name":"tree-03.png","sourceBlob":"39d0a35b43b94b503b7e6c3d6b418b090f80102d","displayWidth":120,"displayHeight":108,"part":null},{"owner":"tree4","name":"tree-04.png","sourceBlob":"6c36dcc37e42fd79dbb21f54ca299d624bc6a1f0","displayWidth":112,"displayHeight":126,"part":null}];
let livingMasterImages=new Map(),livingMasterError=null;
const livingMasterDrawn=new Set();
const LIVING_PATHS=[[[3,4],[3,6],[8,6],[11,6],[11,4]],[[9,6],[9,7],[10,7],[10,11],[9,11],[9,20]],[[33,7],[33,8],[35,8],[35,15],[39,15],[42,15],[42,17],[45,17],[45,20]],[[33,7],[37,7],[37,10]]];
function livingBounds(bitmap){
 const c=document.createElement("canvas");c.width=bitmap.width;c.height=bitmap.height;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(bitmap,0,0);
 const data=g.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,r=0,b=0,transparent=false;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const a=data[(y*c.width+x)*4+3];if(a===0)transparent=true;if(a>=16){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1)}}
 if(!transparent||r<=l||b<=t)throw Error("Alpha/siluet living artwork invalid");return [l,t,r,b];
}
async function loadLivingMasters(){
 const pending=new Map(),root="/lab/psl02/assets/living/";
 try{
  const res=await fetch(root+"manifest.json",{credentials:"omit",redirect:"error",cache:"no-cache"});if(!res.ok)throw Error("Manifest aset hidup tidak tersedia");
  const m=await res.json();if(m.schemaVersion!==1||m.rows.length!==livingMasterPlan.length)throw Error("Inventaris aset hidup salah");
  for(const p of livingMasterPlan){
   const r=m.rows.find(x=>x.name===p.name);
   if(!r||r.owner!==p.owner||r.part!==p.part||r.sourceBlob!==p.sourceBlob||r.displayWidth!==p.displayWidth||r.displayHeight!==p.displayHeight||!(/^[a-f0-9]{64}$/).test(r.sha256)||!Number.isInteger(r.bytes)||!Number.isInteger(r.width)||!Number.isInteger(r.height))throw Error("Metadata aset hidup salah: "+p.name);
   const response=await fetch(root+r.file,{credentials:"omit",redirect:"error",cache:"no-cache"});if(!response.ok)throw Error("Aset hidup hilang: "+p.name);
   const bytes=await response.arrayBuffer();if(bytes.byteLength!==r.bytes||hex(await crypto.subtle.digest("SHA-256",bytes))!==r.sha256)throw Error("Hash aset hidup salah: "+p.name);
   const im=await createImageBitmap(new Blob([bytes],{type:"image/png"}));
   try{if(im.width!==r.width||im.height!==r.height)throw Error("Dimensi aset hidup salah: "+p.name);pending.set(p.name,{bitmap:im,bounds:livingBounds(im)})}catch(e){im.close();throw e}
  }
  livingMasterImages=pending;livingMasterError=null;$("living-art-toggle").disabled=false;$("living-art-status").textContent="10/10 aset hidup terbaru · Git blob/PNG/alpha PASS · skala kandidat";
 }catch(e){
  for(const entry of pending.values())entry.bitmap.close();livingMasterError=String(e.message||e);$("living-art-toggle").checked=false;$("living-art-toggle").disabled=true;$("living-art-status").textContent="Aset hidup gagal; layer lama tetap aktif: "+livingMasterError;
 }
}
function livingPlacement(row,o,entry,elevation=0){
 const [, ,x,y,w,h]=o,[l,t,r,b]=entry.bounds,k=Math.min(row.displayHeight/2/(b-t),row.displayWidth/2/(r-l));
 return {left:(x+w/2)*TILE-(l+r)/2*k,top:(y+h)*TILE-elevation-b*k,width:entry.bitmap.width*k,height:entry.bitmap.height*k,visibleHeight:(b-t)*k};
}
function paintLivingMaster(id,o){
 if(!$("living-art-toggle").checked||$("blueprint-only").checked)return false;
 const rows=livingMasterPlan.filter(row=>row.owner===id);if(!rows.length||!rows.every(row=>livingMasterImages.has(row.name)))return false;
 let deck=0;ctx.save();ctx.imageSmoothingEnabled=true;
 for(const row of rows){const entry=livingMasterImages.get(row.name),p=livingPlacement(row,o,entry,row.part==="vessel"?deck:0);ctx.drawImage(entry.bitmap,p.left,p.top,p.width,p.height);if(row.part==="stand")deck=p.visibleHeight*.83}
 ctx.restore();livingMasterDrawn.add(id);if($("native-art-toggle").checked&&nativeMasterPlan.some(row=>row.owner===id))nativeMasterDrawn.add(id);return true;
}
function livingPathCheck(){
 let tiles=0;for(const path of LIVING_PATHS)for(let i=1;i<path.length;i++){const [x,y]=path[i-1],[a,b]=path[i];if(x!==a&&y!==b)throw Error("Diagonal living path");const dx=Math.sign(a-x),dy=Math.sign(b-y),n=Math.abs(a-x)+Math.abs(b-y);for(let j=0;j<=n;j++){const px=x+j*dx,py=y+j*dy;if(core.blocked(px,py)||core.farm(px,py))throw Error("Living path intersects blocked/farm tile: "+px+","+py);tiles++}}return tiles;
}
function drawLivingPaths(){
 if(!$("living-paths").checked)return;ctx.save();ctx.lineJoin="round";ctx.lineCap="round";
 for(const path of LIVING_PATHS){ctx.beginPath();path.forEach(([x,y],i)=>{const a=(x+.5)*TILE,b=(y+.5)*TILE;i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.lineWidth=8;ctx.strokeStyle="#a99a70";ctx.stroke();ctx.lineWidth=5;ctx.strokeStyle="#c5b58d";ctx.stroke()}ctx.restore();
}
function drawIrrigationPlan(){
 if(!$("irrigation-plan").checked)return;const routes=[[[10.5,14.5],[10.5,12.5],[9.5,12.5],[9.5,11.5],[1.5,11.5]],[[9.5,11.5],[9.5,7.5],[2.5,7.5]],[[1.5,11.5],[1.5,15.5],[7.5,15.5]]];ctx.save();ctx.strokeStyle=s.irrigation?"#2f9ab0":"#82939b";ctx.lineWidth=2;ctx.setLineDash([3,2]);for(const route of routes){ctx.beginPath();route.forEach(([x,y],i)=>{i?ctx.lineTo(x*TILE,y*TILE):ctx.moveTo(x*TILE,y*TILE)});ctx.stroke()}ctx.restore();
}

// Native HD candidate overlay. The baseline renderer and core remain unchanged.

// Native HD candidate overlay. The baseline renderer and core remain unchanged.
// All dimensions below are review sizes in the renderer's half-world coordinates.
const nativeMasterPlan=${JSON.stringify(plan.rows.map(({owner,id,canvas,bounds,maxW,maxH,at,stream})=>({owner,id,canvas,bounds,maxW,maxH,at,stream})))};
let nativeMasterImages=new Map(),nativeMasterError=null;
const nativeMasterDrawn=new Set();
async function loadNativeMasters(){
 const pending=new Map(),root="/lab/psl02/assets/native/";
 try{
  const res=await fetch(root+"manifest.json",{credentials:"omit",redirect:"error",cache:"no-cache"});
  if(!res.ok)throw Error("Manifest artwork tidak tersedia");
  const m=await res.json();
  if(m.schemaVersion!==1||m.rows.length!==nativeMasterPlan.length)throw Error("Inventaris artwork salah");
  for(let i=0;i<m.rows.length;i+=4){
   const results=await Promise.allSettled(m.rows.slice(i,i+4).map(async(r,j)=>{
    const p=nativeMasterPlan[i+j];
    if(r.owner!==p.owner||r.id!==p.id||r.file!==p.owner+".png"||!(/^[a-f0-9]{64}$/).test(r.sha256)||!Number.isInteger(r.width)||!Number.isInteger(r.height)||r.width<1||r.height<1||r.width>512||r.height>512)throw Error("Metadata artwork salah: "+p.owner);
    const response=await fetch(root+r.file,{credentials:"omit",redirect:"error"});
    if(!response.ok)throw Error("Artwork hilang: "+p.owner);
    const bytes=await response.arrayBuffer();
    if(bytes.byteLength!==r.bytes||bytes.byteLength>1048576||hex(await crypto.subtle.digest("SHA-256",bytes))!==r.sha256)throw Error("Hash artwork salah: "+p.owner);
    const im=await createImageBitmap(new Blob([bytes],{type:"image/png"}));
    if(im.width!==r.width||im.height!==r.height){im.close();throw Error("Dimensi artwork salah: "+p.owner)}
    pending.set(p.owner,im);
   }));
   const failure=results.find(r=>r.status==="rejected");if(failure)throw failure.reason;
  }
  if(pending.size!==nativeMasterPlan.length)throw Error("Artwork tidak lengkap");
  nativeMasterImages=pending;nativeMasterError=null;
  $("native-art-toggle").disabled=false;$("native-art-status").textContent=nativeMasterImages.size+" artwork asli · skala dan visual kandidat";
 }catch(e){
  for(const image of pending.values())image.close();
  nativeMasterError=String(e.message||e);$("native-art-toggle").checked=false;$("native-art-toggle").disabled=true;
  $("native-art-status").textContent="Overlay gagal; baseline tetap aktif: "+nativeMasterError;
 }
}
function paintNativeMaster(id,x,y){
 if(!$("native-art-toggle").checked||$("blueprint-only").checked)return false;
 const p=nativeMasterPlan.find(r=>r.owner===id),im=nativeMasterImages.get(id);
 if(!p||!im)return false;
 const [l,t,r,b]=p.bounds,[cw,ch]=p.canvas;
 const k=Math.min(p.maxW/(r-l),p.maxH/(b-t)),left=x-(l+r)*.5*k,top=y-b*k;
 oval(ctx,x,y,Math.max(2,Math.min(12,(r-l)*k*.22)),Math.max(1,Math.min(3,p.maxH*.075)),"#40593235");
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(im,left,top,cw*k,ch*k);ctx.restore();
 if(p.stream&&s.irrigation){const [[x0,y0],[x1,y1]]=p.stream;stroke(ctx,left+x0*cw*k,top+y0*ch*k,left+x1*cw*k,top+y1*ch*k,.7,"#a8e4e1");}
 nativeMasterDrawn.add(id);return true;
}
`;
  replace('const reviewProps=',code+'\nconst reviewProps=');
  replace('function drawReviewProp(o, id=o[0], fraction=.5) {\n  return paintReviewProp(id, (o[2]+o[4]*fraction)*TILE, (o[3]+o[5])*TILE-2);\n }','function drawReviewProp(o, id=o[0], fraction=.5) {\n  if(paintLivingMaster(id,o))return true;\n  return paintReviewProp(id, (o[2]+o[4]*fraction)*TILE, (o[3]+o[5])*TILE-2);\n }');
  replace('function paintReviewProp(id,x,y) {','function paintReviewProp(id,x,y) {\n  if(paintNativeMaster(id,x,y))return true;');
  replace('const reviewScenery=[["yard-banana",0.86,6.25],["yard-fence",8,0.88],["river-rock",19.83,17.6]];','const reviewScenery=[["yard-banana",0.86,6.25],["yard-fence",8,0.88],["river-rock",19.83,17.6],...nativeMasterPlan.filter(r=>r.at).map(r=>[r.owner,...r.at])];');
  replace('<label><input id="grid" type="checkbox"> Debug collision</label>','<label><input id="grid" type="checkbox"> Debug collision</label><p><label><input id="native-art-toggle" type="checkbox" checked disabled> Artwork HD asli (kandidat)</label><label><input id="living-art-toggle" type="checkbox" checked disabled> Aset hidup terbaru (kandidat)</label><label><input id="living-paths" type="checkbox" checked> Jalur hidup PSL-02</label><label><input id="irrigation-plan" type="checkbox"> Skema irigasi dummy</label></p><small id="native-art-status" role="status">Memuat artwork...</small><small id="living-art-status" role="status">Memuat aset hidup terbaru...</small><p><a href="/lab/psl02-review/">Bukti pengujian visual</a></p>');
  replace('proceduralImages=loaded;$("world").hidden=false;','proceduralImages=loaded;await loadNativeMasters();await loadLivingMasters();$("world").hidden=false;');
  replace(' paintDoorLandings();',' drawLivingPaths();drawIrrigationPlan();\n paintDoorLandings();');
  replace('V3_READY • HD World V2 • Pilot lokal • 80 frame + 22 aset • tanpa login/DB • visual PENDING','V3_READY • HD World V2 • 24 native + 10 living artwork • tanpa login/DB • visual PENDING');
  return html;
}
