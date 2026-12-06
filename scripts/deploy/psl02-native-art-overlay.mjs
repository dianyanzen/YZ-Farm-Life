// Isolated PSL-02 native master overlay; keep gameplay core byte-identical.
export function transform(html,plan){
  const replace=(from,to)=>{if(html.split(from).length!==2)throw Error("Expected unique source marker: "+from);html=html.replace(from,to)};
  const code=`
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
  replace('function paintReviewProp(id,x,y) {','function paintReviewProp(id,x,y) {\n  if(paintNativeMaster(id,x,y))return true;');
  replace('const reviewScenery=[["yard-banana",0.86,6.25],["yard-fence",8,0.88],["river-rock",19.83,17.6]];','const reviewScenery=[["yard-banana",0.86,6.25],["yard-fence",8,0.88],["river-rock",19.83,17.6],...nativeMasterPlan.filter(r=>r.at).map(r=>[r.owner,...r.at])];');
  replace('<label><input id="grid" type="checkbox"> Debug collision</label>','<label><input id="grid" type="checkbox"> Debug collision</label><p><label><input id="native-art-toggle" type="checkbox" checked disabled> Artwork HD asli (kandidat)</label></p><small id="native-art-status" role="status">Memuat artwork...</small><p><a href="/lab/psl02-review/">Bukti pengujian visual</a></p>');
  replace('proceduralImages=loaded;$("world").hidden=false;','proceduralImages=loaded;await loadNativeMasters();$("world").hidden=false;');
  replace('V3_READY • HD World V2 • Pilot lokal • 80 frame + 22 aset • tanpa login/DB • visual PENDING','V3_READY • HD World V2 • '+ '"+nativeMasterImages.size+"' +' artwork asli • tanpa login/DB • visual PENDING');
  return html;
}
