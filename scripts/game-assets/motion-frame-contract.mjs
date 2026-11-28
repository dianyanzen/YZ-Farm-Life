/** Phase 7H production contract. No source-rectangle sampling or generated fallback art. */
export const MOTION_ACTORS = ["A01","A03","C01","C08","A04","C07"];
export const CARDINAL = ["down","left","right","up"];
export const HEADINGS = ["down","down-left","left","up-left","up","up-right","right","down-right"];
export function expectedMotionSlots(){
 const slots=[];
 const add=(ownerId,action,direction,frameIndex,pose,width,height,footAnchor)=>{
  const key=ownerId+"/"+action+"/"+direction+"/frame-"+String(frameIndex).padStart(2,"0");
  slots.push({assetId:"motion:"+key,ownerId:"legacy:"+ownerId,objectId:"body",
   action,direction,frameIndex,pose,canvasSize:[width,height],footAnchor,
   runtimeFile:"public/game/assets/characters/motion/"+key+".png",
   sourceFile:"game-assets/masters/characters/motion/"+key+".png"});
 };
 for(const actor of MOTION_ACTORS)for(const direction of CARDINAL)
  ["left-step","neutral","right-step"].forEach((pose,i)=>add(actor,"basic",direction,i,pose,24,32,[12,30]));
 for(const action of ["walk","run"])for(const direction of CARDINAL)
  for(let i=0;i<6;i++)add("A01",action,direction,i,"cycle-"+i,32,40,[16,36]);
 for(const direction of HEADINGS)
  ["launch","turn","brake"].forEach((pose,i)=>add("A01","weight",direction,i,pose,32,40,[16,36]));
 return slots;
}
/** Pixel QA at alpha > 50; returns normalized RGBA for duplicate-art detection.
 * Ignore invisible RGB, since different transparent bytes are not new artwork.
 * Foot anchor is a ground-contact line (exclusive lower visible boundary).
 */
export function inspectMotionPixels(slot,width,height,rgba){
 const errors=[];
 if(width!==slot.canvasSize[0]||height!==slot.canvasSize[1]||rgba.length!==width*height*4)
  return {errors:["canvas dimensions or RGBA length mismatch"]};
 let x0=width,y0=height,x1=0,y1=0,opaque=0;
 const normalized=new Uint8Array(rgba);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const p=(y*width+x)*4,a=rgba[p+3];
  if(a===0)normalized.fill(0,p,p+3);
  if(a<=50)continue;
  opaque++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);
 }
 if(!opaque)return {errors:["empty visible body"]};
 const [fx,fy]=slot.footAnchor;
 if(x0===0||y0===0||x1===width||y1===height)errors.push("body touches canvas edge");
 if(fx<x0||fx>=x1||y1!==fy)errors.push("body bounds do not align to fixed foot anchor");
 const visibleHeight=y1-y0;
 const neutral=slot.action==="basic"&&slot.pose==="neutral";
 if(visibleHeight<(neutral?29:28)||visibleHeight>(neutral?30:33))errors.push("visible body height outside pilot bounds");
 // This deliberately does not certify anatomy or foot contact; only bounds.
 const bbox=[x0,y0,x1,y1];
 const visible=new Uint8Array((x1-x0)*(y1-y0)*4);
 for(let y=y0;y<y1;y++)visible.set(normalized.subarray((y*width+x0)*4,(y*width+x1)*4),(y-y0)*(x1-x0)*4);
 return {errors,bbox,visibleHeight,opaque,visible,visibleSize:[x1-x0,y1-y0]};
}
