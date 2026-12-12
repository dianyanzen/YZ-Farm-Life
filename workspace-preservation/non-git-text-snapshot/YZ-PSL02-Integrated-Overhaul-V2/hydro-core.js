function initialWater(){return {tank:0,pump:false,valve:false,reach:0,retained:0,overflow:0};}
function waterStep(w, beds){
 const tank=Math.min(24,w.tank+(w.pump?8:0));
 const delivered=w.valve?Math.min(tank,4):0;
 const reach=delivered?Math.min(7,w.reach+1):0;
 const wet=[];
 let used=0;
 for(const [key,plot] of Object.entries(beds)){
  if(used>=delivered)break;
  const [x,y]=key.split(',').map(Number);
  const branch=y>=12?1:0;
  if(plot.stage>=0&&!plot.wet&&reach>=1+branch+Math.ceil((9-x)/2)){
   wet.push(key);used++;
  }
 }
 const drain=delivered-used;
 return {water:{...w,tank:tank-delivered,reach,retained:Math.min(12,w.retained+drain),
   overflow:w.overflow+Math.max(0,w.retained+drain-12)},wet};
}
