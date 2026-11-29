import {readFileSync,writeFileSync} from "node:fs";
function assert(x,m){if(!x)throw Error(m)}
function build(prior,admin,quota,config){
 const k=(x,y)=>`${x},${y}`, points=s=>s.split(",").map(Number), neighbors=s=>{let [x,y]=points(s);return[k(x-1,y),k(x+1,y),k(x,y-1),k(x,y+1)]};
 function connected(set){if(!set.size)return true;let q=[set.values().next().value],seen=new Set(q);for(let i=0;i<q.length;i++)for(let n of neighbors(q[i]))if(set.has(n)&&!seen.has(n)){seen.add(n);q.push(n)}return seen.size===set.size}
 const oldSet=new Set(prior.slots.map(s=>k(s.col,s.row))),occupied=new Set(oldSet),newSlots=[],regions=[],districts=[];
 // Seeded search over connected partitions: grow each quota while keeping residual connected.
 function split(mask,items,axis){
  let state=442013;function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  let best=null,bestCost=Infinity;const initial=[...mask];
  for(let attempt=0;attempt<160;attempt++){
   let rest=new Set(initial),groups=[],failed=false;
   for(let i=0;i<items.length-1;i++){
    const count=items[i].quota;let sorted=[...rest].sort((a,b)=>{let [ax,ay]=points(a),[bx,by]=points(b);return axis==="x"?ax-bx||ay-by:ay-by||ax-bx});
    let start=sorted[Math.floor(rand()*Math.min(4,sorted.length))],group=new Set([start]);rest.delete(start);
    if(!connected(rest)){failed=true;break}
    let [sx,sy]=points(start);
    while(group.size<count){
     let candidates=[...new Set([...group].flatMap(neighbors))].filter(c=>rest.has(c)).map(c=>{let [x,y]=points(c);return {c,score:Math.abs(x-sx)+Math.abs(y-sy)-.5*neighbors(c).filter(n=>group.has(n)).length+rand()*2.8}}).sort((a,b)=>a.score-b.score);
     let chosen=null;for(let {c} of candidates){rest.delete(c);if(connected(rest)){chosen=c;break}rest.add(c)}
     if(!chosen){failed=true;break}group.add(chosen)
    }if(failed)break;groups.push(group)
   }
   if(failed||rest.size!==items.at(-1).quota||!connected(rest))continue;groups.push(rest);
   let cost=groups.reduce((s,g)=>s+[...g].reduce((a,c)=>a+4-neighbors(c).filter(n=>g.has(n)).length,0),0);
   if(cost<bestCost){bestCost=cost;best=groups}
  }assert(best,"No contiguous partition");return best
 }
 for(const c of config){
  const d=admin.districts.find(x=>x.name===c.district),q=quota.rows.find(x=>x.id===d.id),area=c.areas.reduce((s,a)=>s+a[1],0);
  let rows=c.areas.map(([name,w])=>{let v=d.villages.find(v=>v.name===name);assert(v,"registry "+name);return {id:v.id,name,area_km2:w/100,quota:Math.floor(q.quota*w/area),remainder:(q.quota*w)%area}});
  let rem=q.quota-rows.reduce((s,r)=>s+r.quota,0);[...rows].sort((a,b)=>b.remainder-a.remainder||a.id.localeCompare(b.id)).slice(0,rem).forEach(v=>v.quota++);
  let mask=new Set();for(let [y,l,h] of c.ranges)for(let x=l;x<=h;x++){let p=k(x,y);assert(!occupied.has(p),"overlap "+p);mask.add(p);occupied.add(p)}
  assert(mask.size===q.quota&&connected(mask),"district mask "+d.name+" "+mask.size);
  assert([...mask].some(p=>neighbors(p).some(n=>oldSet.has(n))),"district disconnected from prior");
  let groups=split(mask,rows,c.district==="Bandung Wetan"?"x":"y");
  for(let i=0;i<rows.length;i++){let v=rows[i],group=groups[i];assert(group.size===v.quota&&connected(group),"village "+v.name);regions.push({district_id:d.id,district:d.name,village_id:v.id,village:v.name,area_km2:v.area_km2,quota:v.quota,actual:group.size,source:c.source});for(let p of group){let [col,row]=points(p);newSlots.push({id:`V2-${v.id.split("/").at(-1).toUpperCase()}-${col>=0?"+":""}${col}-${row>=0?"+":""}${row}`,col,row,district:d.name,district_id:d.id,village:v.name,village_id:v.id,name:`Zona ${v.name} (${col},${row})`,play_status:"RESERVED_NON_PLAYABLE",content_status:"EMPTY",scene_id:null,locked_v1:false})}}
  districts.push({id:d.id,name:d.name,quota:q.quota,actual:mask.size,components:1,source_village_area_sum_km2:area/100,district_area_baseline_km2:q.area_km2});
 }
 const slots=[...prior.slots,...newSlots].sort((a,b)=>a.row-b.row||a.col-b.col),x=slots.map(s=>s.col),y=slots.map(s=>s.row),bounds=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];
 const [xmin,ymin,xmax,ymax]=bounds,outer=new Set(),queue=[k(xmin-1,ymin-1)];for(let i=0;i<queue.length;i++){let p=queue[i],[x,y]=points(p);if(x<xmin-1||x>xmax+1||y<ymin-1||y>ymax+1||occupied.has(p)||outer.has(p))continue;outer.add(p);queue.push(...neighbors(p))}
 let holes=[];for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){let p=k(x,y);if(!occupied.has(p)&&!outer.has(p))holes.push(p)}
 assert(slots.length===308&&occupied.size===308&&new Set(slots.map(s=>s.id)).size===308,"count");
 assert(connected(occupied)&&holes.length===0,"land topology "+holes.join(";"));
 assert(prior.slots.every(p=>JSON.stringify(slots.find(s=>s.id===p.id))===JSON.stringify(p)),"prior mutation");
 assert(slots.filter(s=>s.play_status==="EXISTING_PLAYABLE").length===4,"playable");
 return {schema_version:1,status:"GRID_STRUCTURE_VALIDATED_GEOGRAPHIC_REVIEW_PENDING",scope:{districts:9,villages:49,slots:308,playable:4,reserved:304},districts:[...prior.districts,...districts],villages:[...prior.villages,...regions],slots,locked_v1_road_connections:prior.locked_v1_road_connections,topology:{components:1,holes,unique:occupied.size,bounds},qa:{prior_188_records_unchanged:true,district_quota_exact:true,village_quota_exact:true,districts_and_villages_contiguous:true,geographic_position:"PROVISIONAL",road_network:"DEFERRED",hydrology:"BATCH01_CONCEPT_RETAINED_NOT_EXPANDED",browser:"NOT_RUN"}}
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const g=build(read("./world-atlas-v2-batch-01-grid.json"),read("./bandung-admin-citywide-snapshot.json"),read("./world-atlas-v2-quota.json"),read("./world-atlas-v2-batch-02-input.json"));
const s=JSON.stringify(g,null,2)+"\n",url=new URL("./world-atlas-v2-batch-02-grid.json",import.meta.url);if(process.argv.includes("--write"))writeFileSync(url,s);else assert(readFileSync(url,"utf8").replace(/\r\n/g,"\n")===s,"stale artifact");console.log(g.scope,g.topology,g.qa);
