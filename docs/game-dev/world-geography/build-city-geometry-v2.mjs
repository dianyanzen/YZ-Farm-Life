import {readFileSync,writeFileSync} from "node:fs";
function refine(g,old,h,wr){
 const clone=x=>JSON.parse(JSON.stringify(x)),out=clone(old),by=new Map(g.slots.map(s=>[s.id,s])),P=(s,p)=>[s.col+p[0]-.5,s.row+p[1]-.5],L=(s,p)=>[p[0]-s.col+.5,p[1]-s.row+.5],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),round=x=>+x.toFixed(7),side=(d,p)=>d==="N"?[p,0]:d==="S"?[p,1]:d==="W"?[0,p]:[1,p],key=(a,b)=>[a,b].sort().join("|"),angle=(a,b,c)=>{let u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],m=Math.hypot(...u)*Math.hypot(...v);return m<1e-8?0:Math.acos(clamp((u[0]*v[0]+u[1]*v[1])/m,-1,1))};
 const project=([lon,lat])=>[(lon-107.62)*110.51/.3827611913415438+.610787,(-6.94-lat)*110.59/.3827611913415438-1.106386],waterNames={CIK:"Ci Kapundung",TEP:"Ci Tepus",KOL:"Ci Kapundung Kolot",PAL:"Saluran Cipalasari"};
 const wrefs=new Map(Object.entries(waterNames).map(([id,name])=>[id,wr.waterways.filter(w=>w.name===name).flatMap(w=>w.geometry.coordinates.map(project))]));
 const reports=[];
 for(let isWater of [false,true]){
  let list=isWater?out.water_geometry:out.routes,source=isWater?old.water_geometry:old.routes,vars=new Map(),occ=new Map(),chains=[];
  for(let r of list)for(let s of r.segments){if(!occ.has(s.slot))occ.set(s.slot,[]);occ.get(s.slot).push(r.id)}
  const add=(id,point,lo,hi,prior,weight)=>{if(!vars.has(id))vars.set(id,{point:point.slice(),lo,hi,prior:prior.slice(),weight,terms:[]});return vars.get(id)};
  const node=(r,s,i,which)=>{let a=by.get(s.slot),pt=P(a,s[which]),id=r.id+":"+i+":"+which;return add(id,pt,pt.slice(),pt.slice(),pt,.0)};
  const near=(points,a)=>{let best=null,d=Infinity;for(let p of points){let n=dist(a,p);if(n<d){best=p;d=n}}return d<.85?best:null};
  for(let r of list){
   let refs=isWater?(wrefs.get(r.id)??[]):r.reference_samples??[],chain=[],cells=[];
   for(let i=0;i<r.segments.length;i++){
    let s=r.segments[i],a=by.get(s.slot),entry,exit;
    if(i===0)entry=node(r,s,i,"entry");else entry=chain.at(-1);
    if(i===r.segments.length-1)exit=node(r,s,i,"exit");else{
      let e=r.seams[i],b=by.get(e.to),pt=P(a,side(e.out,e.position)),vertical=e.out==="E"||e.out==="W",axis=vertical?1:0,base=vertical?a.row-.5:a.col-.5,low=pt.slice(),high=pt.slice(),fixed=isWater&&(a.locked_v1||b.locked_v1)||!isWater&&[a.id,b.id].some(id=>by.get(id).play_status==="EXISTING_PLAYABLE");
      if(!fixed){low[axis]=base+.08;high[axis]=base+.92}
      let q=near(refs,pt),prior=pt.slice();prior[axis]=q?clamp(q[axis],low[axis],high[axis]):base+.5;exit=add("edge:"+key(e.from,e.to),pt,low,high,prior,q?.length?.12:.018);
    }
    // Junctions and internal endpoints are required nodes, rather than one mandatory waypoint in every cell.
    let shared=occ.get(s.slot).length>1,terminal=(i===0&&r.terminals[0].side===null)||(i===r.segments.length-1&&r.terminals[1].side===null),mid=null;
    if(shared||terminal){let pt=P(a,s.via),fixed=a.play_status==="EXISTING_PLAYABLE"||terminal,lo=fixed?pt.slice():[a.col-.35,a.row-.35],hi=fixed?pt.slice():[a.col+.35,a.row+.35];mid=add("node:"+s.slot,pt,lo,hi,pt,.035);
      // Internal terminals use the actual shared node, not an extra coincident control point.
      if(i===0&&r.terminals[0].side===null)entry=mid;
      if(i===r.segments.length-1&&r.terminals[1].side===null)exit=mid;
    }
    let seq=[entry,...(mid&&mid!==entry&&mid!==exit?[mid]:[]),exit];
    if(i===0)chain.push(entry);
    for(let v of seq.slice(1))if(chain.at(-1)!==v)chain.push(v);
    cells.push({s,seq});
   }
   chains.push({r,chain,cells});
  }
  // One objective across complete routes; shared seam/node variables optimized jointly.
  const terms=[];for(let {chain} of chains){for(let i=1;i<chain.length;i++){let a=chain[i-1],b=chain[i];let t=()=>.12*dist(a.point,b.point);terms.push(t);a.terms.push(t);b.terms.push(t)}for(let i=1;i<chain.length-1;i++){let a=chain[i-1],b=chain[i],c=chain[i+1];let t=()=>Math.pow(angle(a.point,b.point,c.point),2);terms.push(t);for(let v of new Set([a,b,c]))v.terms.push(t)}}
  for(let v of vars.values()){let t=()=>v.weight*dist(v.point,v.prior)**2;v.terms.push(t);terms.push(t)}
  let cost=()=>terms.reduce((n,t)=>n+t(),0),initial=cost();
  for(let step of [.24,.12,.06,.03,.015,.0075])for(let sweep=0;sweep<8;sweep++)for(let v of vars.values())for(let axis of [0,1]){if(v.lo[axis]===v.hi[axis])continue;let orig=v.point[axis],best=orig,bestCost=v.terms.reduce((n,t)=>n+t(),0);for(let dir of [-1,1]){v.point[axis]=clamp(orig+step*dir,v.lo[axis],v.hi[axis]);let c=v.terms.reduce((n,t)=>n+t(),0);if(c<bestCost-1e-10){bestCost=c;best=v.point[axis]}}v.point[axis]=best}
  let final=cost(),beforeAngles=0,afterAngles=0,beforeLen=0,afterLen=0;
  const metrics=pts=>{let a=0,l=0;for(let i=1;i<pts.length;i++)l+=dist(pts[i-1],pts[i]);for(let i=1;i<pts.length-1;i++)a+=angle(pts[i-1],pts[i],pts[i+1]);return [a,l]};
  for(let {r,chain,cells} of chains){
   let points=chain.map(v=>v.point),index=new Map(chain.map((v,i)=>[v,i]));
   let dirs=points.map((p,i)=>{let a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],u=[b[0]-a[0],b[1]-a[1]],n=Math.hypot(...u)||1;return [u[0]/n,u[1]/n]});
   function handleLimit(p,d,cell){let z=Infinity;for(let k=0;k<2;k++){let x=cell[k];if(d[k]>1e-9)z=Math.min(z,(x+.5-p[k])/d[k]);if(d[k]<-1e-9)z=Math.min(z,(x-.5-p[k])/d[k]);}return Math.max(0,z)}
   const caps=points.map(()=>Infinity);
   for(let {s,seq} of cells)for(let j=1;j<seq.length;j++){let i=index.get(seq[j-1]),k=index.get(seq[j]),a=points[i],b=points[k],length=dist(a,b);caps[i]=Math.min(caps[i],length*.32,handleLimit(a,dirs[i],s.coord));caps[k]=Math.min(caps[k],length*.32,handleLimit(b,dirs[k].map(x=>-x),s.coord));}
   r.segments=cells.map(({s,seq},i)=>{
    let a=by.get(s.slot),cubic=[];
    for(let j=1;j<seq.length;j++){let ii=index.get(seq[j-1]),kk=index.get(seq[j]),u=points[ii],v=points[kk];let c1=u.map((x,k)=>x+dirs[ii][k]*caps[ii]*.95),c2=v.map((x,k)=>x-dirs[kk][k]*caps[kk]*.95);cubic.push([u,c1,c2,v].map(p=>L(a,p).map(x=>round(clamp(x,0,1)))))}
    let entry=L(a,seq[0].point).map(round),exit=L(a,seq.at(-1).point).map(round),via=seq.length===3?L(a,seq[1].point).map(round):entry.map((x,k)=>round((x+exit[k])/2));
    if(i<r.seams.length){let e=r.seams[i];e.position=e.out==="N"||e.out==="S"?exit[0]:exit[1]}
    return {...s,entry,exit,via,cubic,curve:"GLOBAL_CORRIDOR_CUBIC_CONTINUOUS",normalized:true}
   });
   let prev=source.find(x=>x.id===r.id),base=prev.segments.flatMap((s,i)=>[...(i===0?[P(by.get(s.slot),s.entry)]:[]),P(by.get(s.slot),s.via),P(by.get(s.slot),s.exit)]),[ba,bl]=metrics(base),[aa,al]=metrics(points);beforeAngles+=ba;afterAngles+=aa;beforeLen+=bl;afterLen+=al;
   r.geometry_audit={baseline_turn_degrees:round(ba*180/Math.PI),refined_turn_degrees:round(aa*180/Math.PI),baseline_length_grid:round(bl),refined_length_grid:round(al),source_geometry_points: isWater?(wrefs.get(r.id)?.length??0):(r.reference_samples?.length??0),topology_status:"UNCHANGED_CITY_CORRIDOR_RELOCATION_PENDING"};
   if(isWater&&wrefs.has(r.id)){let bins=new Map();for(let pt of wrefs.get(r.id)){let k=pt.map(x=>Math.round(x*5)).join(",");if(!bins.has(k))bins.set(k,pt.map(round))}r.reference_samples=[...bins.values()]}
  }
  // Recompute junction overlay positions and shared seam display metadata.
  if(!isWater){for(let j of out.junctions){let n=vars.get("node:"+j.slot);if(n)j.point=L(by.get(j.slot),n.point).map(round)}for(let edge of out.shared_edges){let rr=out.routes.find(r=>r.id===edge.routes[0]),e=rr.seams.find(e=>{let a=by.get(e.from),b=by.get(e.to);return [a.col+","+a.row,b.col+","+b.row].sort().join("|")===edge.key});if(e)edge.position=e.position}}
  reports.push({network:isWater?"water":"road",objective_before:round(initial),objective_after:round(final),turn_degrees_before:round(beforeAngles*180/Math.PI),turn_degrees_after:round(afterAngles*180/Math.PI),length_grid_before:round(beforeLen),length_grid_after:round(afterLen),source_covered_routes:list.filter(r=>r.geometry_audit.source_geometry_points>0).length});
 }
 out.schema_version=2;out.status="CITY_SCALE_GEOMETRY_REFINEMENT_CANDIDATE";out.geometry_refinement={method:"global shared-node constrained curvature minimization; cubic controls within owning cells; no random wiggle; route topology unchanged",reference_policy:"Google Maps external visual comparison only; OSM licensed geometry independent source, partial coverage; no Google-derived coordinates",reports,limitations:["Existing cell-level detours remain, especially R09; true citywide centerlines and rerouting not yet available","Google Maps live visual inspection not performed","Bridge candidates require actual curve intersections and grade review","Browser/runtime not tested"]};
 return out;
}
function validate(g,old,r,h){
const A=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-6),by=new Map(g.slots.map(s=>[s.id,s])),valid=p=>p.length===2&&p.every(x=>Number.isFinite(x)&&x>=-1e-7&&x<=1+1e-7),port=(d,p)=>d==="N"?[p,0]:d==="S"?[p,1]:d==="W"?[0,p]:[1,p],opp={N:"S",S:"N",W:"E",E:"W"};
A(g.slots.length===1142&&g.scope.playable===4&&eq(r.locked_v1_road_connections,old.locked_v1_road_connections),"grid legacy");
let all=0,shared=new Map(),waterNodes=new Map(),roadNodes=new Map(),zeroHandles=0,tangentChecks=0;for(let list of [r.routes,r.water_geometry])for(let x of list){let isWater=list===r.water_geometry,prev=(isWater?old.water_geometry:old.routes).find(v=>v.id===x.id);A(prev&&eq(x.segments.map(s=>s.slot),prev.segments.map(s=>s.slot))&&eq(x.terminals,prev.terminals),"topology "+x.id);for(let [i,s] of x.segments.entries()){A(valid(s.entry)&&valid(s.exit)&&s.cubic.length>=1&&s.cubic.every(c=>c.length===4&&c.every(valid)),"curve domain "+x.id);A(near(s.cubic[0][0],s.entry)&&near(s.cubic.at(-1)[3],s.exit),"curve endpoint");for(let j=1;j<s.cubic.length;j++)A(near(s.cubic[j-1][3],s.cubic[j][0]),"internal curve gap");let o=(isWater?waterNodes:roadNodes);if(!o.has(s.slot))o.set(s.slot,[]);o.get(s.slot).push({s,r:x.id});if(i<x.seams.length){let e=x.seams[i],n=x.segments[i+1];A(e.from===s.slot&&e.to===n.slot&&opp[e.out]===e.in&&near(s.exit,port(e.out,e.position))&&near(n.entry,port(e.in,e.position)),"seam "+x.id);let a=s.cubic.at(-1),b=n.cubic[0],u=[a[3][0]-a[2][0],a[3][1]-a[2][1]],v=[b[1][0]-b[0][0],b[1][1]-b[0][1]],m=Math.hypot(...u)*Math.hypot(...v);if(m>1e-10){A(Math.abs(u[0]*v[1]-u[1]*v[0])/m<.0001&&u[0]*v[0]+u[1]*v[1]>0,"tangent continuity");tangentChecks++}else zeroHandles++;let k=(isWater?"W":"R")+[e.from,e.to].sort().join("|");if(shared.has(k))A(Math.abs(shared.get(k)-e.position)<1e-6,"shared seam");shared.set(k,e.position);if(isWater&&(by.get(e.from).locked_v1||by.get(e.to).locked_v1)||!isWater&&[e.from,e.to].some(id=>by.get(id).play_status==="EXISTING_PLAYABLE"))A(Math.abs(e.position-prev.seams[i].position)<1e-6,"locked port");all++}}}
for(let map of [roadNodes,waterNodes])for(let [id,n] of map)if(n.length>1){let point=n[0].s.cubic.flatMap(c=>[c[0],c[3]]).find(p=>n.every(v=>v.s.cubic.some(c=>near(c[0],p)||near(c[3],p))));A(point,"junction gap "+id)}
A(r.geometry_refinement.reports.every(x=>x.objective_after<x.objective_before&&x.turn_degrees_after<x.turn_degrees_before),"improvement");return {seams_checked:all,tangent_checks:tangentChecks,zero_tangent_seams:zeroHandles,grid_preserved:true,topology_preserved:true,locked_ports_preserved:true,curve_bounds_pass:true,junctions_pass:true,browser:"NOT_RUN",runtime:"NOT_RUN"}
}
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),"utf8"));const g=read("./world-atlas-citywide-v3.json"),r=read("./world-atlas-main-roads-v1.json"),h=read("./world-atlas-v3-2-hydrology.json"),wr=read("./world-hydrography-reference.json"),n=refine(g,r,h,wr);n.qa={...n.qa,geometry:validate(g,r,n,h)};const result=JSON.stringify(n,null,2)+"\n",url=new URL("./world-atlas-city-geometry-v2.json",import.meta.url);if(process.argv.includes("--write"))writeFileSync(url,result);else if(readFileSync(url,"utf8").replace(/\r\n/g,"\n")!==result)throw Error("stale geometry");console.log(n.geometry_refinement.reports,n.qa.geometry);
