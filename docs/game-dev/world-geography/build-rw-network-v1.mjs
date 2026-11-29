import {readFileSync,writeFileSync} from "node:fs";
function build(g,r,osm,codes){
const A=(x,m)=>{if(!x)throw Error(m)},norm=s=>s.toLowerCase().replace(/[^a-z]/g,"").replace("cijawura","cijaura").replace("cihargeulis","cihaurgeulis"),pad=x=>String(x).padStart(2,"0"),key=(a,b)=>[a,b].sort().join("|"),D={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]},opp={N:"S",S:"N",E:"W",W:"E"},by=new Map(g.slots.map(s=>[s.id,s])),xy=new Map(g.slots.map(s=>[s.col+","+s.row,s])),port=(d,p)=>d==="N"?[p,0]:d==="S"?[p,1]:d==="W"?[0,p]:[1,p],clamp=(v,l,u)=>Math.min(u,Math.max(l,v)),round=v=>+v.toFixed(7),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),degree=new Map(g.slots.map(s=>[s.id,0])),edges=new Map(),front=[],main=new Set(),water=new Map(),mainPoints=new Map(),ref=new Map(),meta=[],catalog=[];
let map=new Map();for(let [i,[d,names]] of codes.entries())for(let [j,n] of names.split("|").entries())if(n){let k=norm(d)+"/"+norm(n);A(!map.has(k),"duplicate code");map.set(k,{district_code:"32.73."+pad(i+1),kelurahan_code:"32.73."+pad(i+1)+"."+String(1001+j),source_name:n})}
A(map.size===151,"source inventory "+map.size);
for(let v of g.villages){let c=map.get(norm(v.district)+"/"+norm(v.village));A(c,"code missing "+v.village);catalog.push({village_id:v.village_id,district:v.district,village:v.village,...c});let ss=g.slots.filter(s=>s.village_id===v.village_id).sort((a,b)=>v.village==="Pasirluyu"?a.id.localeCompare(b.id):a.row-b.row||a.col-b.col||a.id.localeCompare(b.id));for(let [i,s] of ss.entries())meta.push({slot_id:s.id,col:s.col,row:s.row,display_name:s.village+" RW "+pad(i+1),rw:pad(i+1),rw_fictional:true,province_code:"32",city_code:"32.73",district_code:c.district_code,kelurahan_code:c.kelurahan_code,game_area_code:c.kelurahan_code.replaceAll(".","-")+"-"+pad(i+1),legacy_name:s.name,scene_id:s.scene_id,play_status:s.play_status})}
function side(a,b){return Object.keys(D).find(d=>D[d][0]===b.col-a.col&&D[d][1]===b.row-a.row)}
function insert(a,b,kind,pos,extra={}){let k=key(a,b),existing=edges.get(k);if(existing){if(kind==="LEGACY")existing.legacy=true;return existing}let sa=by.get(a),sb=by.get(b),d=side(sa,sb);A(d,"non-cardinal");let e={id:k,from:a,to:b,out:d,in:opp[d],position:round(pos),kind,bidirectional:true,legacy:kind==="LEGACY",...extra};edges.set(k,e);degree.set(a,degree.get(a)+1);degree.set(b,degree.get(b)+1);return e}
for(let r0 of r.routes){for(let s of r0.segments){main.add(s.slot);if(!mainPoints.has(s.slot))mainPoints.set(s.slot,[]);mainPoints.get(s.slot).push(...s.cubic.flatMap(c=>[c[0],c[3]]))}for(let e of r0.seams)insert(e.from,e.to,"MAIN",e.position,{reference_route_ids:r.routes.filter(x=>x.seams.some(y=>key(y.from,y.to)===key(e.from,e.to))).map(x=>x.id)});for(let [i,t] of r0.terminals.entries())if(t.kind==="FRONTIER"&&!front.some(x=>x.slot===t.slot&&x.side===t.side)){let s=r0.segments[i?r0.segments.length-1:0],v=i?s.exit:s.entry;front.push({slot:t.slot,side:t.side,position:t.side==="N"||t.side==="S"?v[0]:v[1],route_id:r0.id,status:"RESERVED_EXTERNAL_NOT_PLAYABLE"});degree.set(t.slot,degree.get(t.slot)+1)}}
for(let e of g.locked_v1_road_connections)insert(e.from,e.to,"LEGACY",.5,{legacy_port_status:"PLANNING_PLACEHOLDER_RUNTIME_PORT_UNCHANGED"});
for(let w of r.water_geometry)for(let s of w.segments){if(!water.has(s.slot))water.set(s.slot,[]);water.get(s.slot).push({id:w.id,curves:s.cubic})}
// Independently licensed, partial OSM lines; project actual grid-edge intersections, not trace Google Maps.
const project=([lon,lat])=>[(lon-107.62)*110.51/.3827611913415438+.610787,(-6.94-lat)*110.59/.3827611913415438-1.106386];
for(let road of osm.roads){if(!["residential","tertiary","secondary","unclassified","living_street","service"].includes(road.class)||!road.name||road.bridge==="yes"||road.tunnel)continue;let pts=road.geometry.coordinates.map(project);for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i];for(let axis of [0,1]){if(Math.abs(b[axis]-a[axis])<1e-9)continue;for(let edge=Math.ceil(Math.min(a[axis],b[axis])-.5)+.5;edge<Math.max(a[axis],b[axis]);edge++){let t=(edge-a[axis])/(b[axis]-a[axis]),v=a[1-axis]+t*(b[1-axis]-a[1-axis]),other=Math.floor(v+.5),lo=axis===0?[edge-.5,other]:[other,edge-.5],hi=axis===0?[edge+.5,other]:[other,edge+.5],s=xy.get(lo.join(",")),z=xy.get(hi.join(","));if(!s||!z)continue;let k=key(s.id,z.id),p=clamp(v-other+.5,.12,.88);if(!ref.has(k))ref.set(k,[]);let arr=ref.get(k);if(!arr.some(x=>x.source_id===road.source_id))arr.push({source_id:road.source_id,name:road.name,position:round(p),class:road.class})}}}}
const candidates=[];for(let a of g.slots)for(let [d,dx,dy] of [["E",1,0],["S",0,1]]){let b=xy.get((a.col+dx)+","+(a.row+dy));if(!b)continue;let k=key(a.id,b.id);let refs=ref.get(k)??[],riverRisk=water.has(a.id)||water.has(b.id),cost=1+(a.village_id===b.village_id?0:.28)+(a.district_id===b.district_id?0:.18)+(riverRisk?.38:0)-(refs.length?.32:0);candidates.push({a:a.id,b:b.id,k,d,refs,riverRisk,cost})}
let neighbors=new Map(g.slots.map(s=>[s.id,[]]));for(let c of candidates){neighbors.get(c.a).push(c);neighbors.get(c.b).push(c)}
// Multi-source weighted shortest path with existing links given priority; every cell gets a parent leading to the main network.
let distance=new Map(g.slots.map(s=>[s.id,Infinity])),parent=new Map(),done=new Set();for(let id of main)distance.set(id,0);
for(let i=0;i<g.slots.length;i++){let u=null,best=Infinity;for(let [id,d] of distance)if(!done.has(id)&&d<best){u=id;best=d}A(u,"disconnected grid");done.add(u);for(let c of neighbors.get(u)){let v=c.a===u?c.b:c.a;if(done.has(v))continue;let w=edges.has(c.k)?.25:c.cost,nd=best+w;if(nd<distance.get(v)-1e-8){distance.set(v,nd);parent.set(v,{u,c})}}}
function local(c,reason){let selected=c.refs.slice().sort((a,b)=>a.name.localeCompare(b.name)||a.source_id.localeCompare(b.source_id))[0],p=selected?.position??.5;return insert(c.a,c.b,"LOCAL",p,{source_status:selected?"OSM_PROJECTED_CANDIDATE_NOT_VERIFIED":"FICTIONAL",reference:selected??null,reason,river_review:c.riverRisk?"REVIEW_CURVE_CROSSING":"NONE"})}
for(let [id,{u,c}] of parent)if(!edges.has(c.k))local(c,"SHORTEST_FEEDER_TO_MAIN");
// Limited loops: choose high-value shortcut edges, reference first; avoid creating four-way nodes by choice.
function graphDistances(start,limit=Infinity){let d=new Map([[start,0]]),q=[start],adj=new Map();for(let e of edges.values()){if(!adj.has(e.from))adj.set(e.from,[]);if(!adj.has(e.to))adj.set(e.to,[]);adj.get(e.from).push(e.to);adj.get(e.to).push(e.from)}for(let i=0;i<q.length;i++){let a=q[i],n=d.get(a);if(n>=limit)continue;for(let b of adj.get(a)??[])if(!d.has(b)){d.set(b,n+1);q.push(b)}}return d}
let loops=0;for(let c of candidates.slice().sort((a,b)=>Number(!!b.refs.length)-Number(!!a.refs.length)||a.cost-b.cost||a.k.localeCompare(b.k))){if(loops>=75)break;if(edges.has(c.k)||degree.get(c.a)>=3||degree.get(c.b)>=3||by.get(c.a).play_status==="EXISTING_PLAYABLE"||by.get(c.b).play_status==="EXISTING_PLAYABLE")continue;let n=graphDistances(c.a,6).get(c.b)??7;if(n<6||(!c.refs.length&&c.riverRisk))continue;local(c,"SELECTIVE_SHORTCUT_LOOP");loops++}
let adj=new Map(g.slots.map(s=>[s.id,[]]));for(let e of edges.values()){adj.get(e.from).push(e.to);adj.get(e.to).push(e.from)}let hops=new Map([...main].map(s=>[s,0])),q=[...main];for(let i=0;i<q.length;i++)for(let b of adj.get(q[i]))if(!hops.has(b)){hops.set(b,hops.get(q[i])+1);q.push(b)}
// Plan one coherent road junction per cell, on existing main path when available. Legacy port remains unverified.
let hubs=new Map();for(let s of g.slots){let points=mainPoints.get(s.id)??[];let center=[.5,.5];if(points.length){let p=points.filter(x=>x[0]>.08&&x[0]<.92&&x[1]>.08&&x[1]<.92);let a=p.length?p:points;center=a.reduce((best,v)=>dist(v,[.5,.5])<dist(best,[.5,.5])?v:best,a[0])}hubs.set(s.id,center)}
function samples(c,n=16){let pts=[];for(let i=0;i<=n;i++){let t=i/n,u=1-t;pts.push([0,1].map(k=>u*u*u*c[0][k]+3*u*u*t*c[1][k]+3*u*t*t*c[2][k]+t*t*t*c[3][k]))}return pts}
function intersection(a,b,c,d){let v=[b[0]-a[0],b[1]-a[1]],w=[d[0]-c[0],d[1]-c[1]],den=v[0]*w[1]-v[1]*w[0];if(Math.abs(den)<1e-10)return null;let z=[c[0]-a[0],c[1]-a[1]],t=(z[0]*w[1]-z[1]*w[0])/den,u=(z[0]*v[1]-z[1]*v[0])/den;return t>=0&&t<=1&&u>=0&&u<=1?[a[0]+t*v[0],a[1]+t*v[1]]:null}
let crossing=[];for(let e of edges.values())if(e.kind!=="MAIN"){e.segments=[];for(let [id,d] of [[e.from,e.out],[e.to,e.in]]){let a=port(d,e.position),b=hubs.get(id),v=D[d],length=dist(a,b),c1=[clamp(a[0]-v[0]*length*.35,0,1),clamp(a[1]-v[1]*length*.35,0,1)],c2=a.map((x,k)=>round(b[k]+(x-b[k])*.25)),c=[a,c1,c2,b].map(x=>x.map(round));e.segments.push({slot:id,side:d,cubic:c});let rp=samples(c);for(let w of water.get(id)??[])for(let wc of w.curves){let wp=samples(wc);for(let i=1;i<rp.length;i++)for(let j=1;j<wp.length;j++){let pt=intersection(rp[i-1],rp[i],wp[j-1],wp[j]);if(pt&&!crossing.some(x=>x.edge_id===e.id&&x.slot===id&&x.water_id===w.id&&dist(x.point,pt)<.03))crossing.push({edge_id:e.id,slot:id,water_id:w.id,point:pt.map(round),status:"CANDIDATE_BRIDGE_OR_CULVERT_NOT_RUNTIME_VERIFIED"})}}}}
for(let m of meta){m.main_road=main.has(m.slot_id);m.main_hops=hops.get(m.slot_id);m.internal_accesses=adj.get(m.slot_id).length;m.frontier_accesses=front.filter(x=>x.slot===m.slot_id).length;m.total_accesses=degree.get(m.slot_id);m.junction=hubs.get(m.slot_id)}
return {schema_version:1,status:"RW_LOCAL_NETWORK_PLANNING_CANDIDATE",grid_blob:"92e3761ac4a368099c631ea083937a126a0a5626",geometry_blob:"5342ac9651a054acfb88bab4f66596b6273501e3",source:{admin:"https://refnusa.dev/kode-pos/jawa-barat/kota-bandung/",admin_basis:"Kemendagri 2025 via cahyadsn mirror; 151 names matched; not independently checked against signed official annex",google:"https://www.google.com/maps/search/?api=1&query=Bandung%2C%20Indonesia",google_status:"VISUAL_COMPARISON_REQUESTED_NOT_PERFORMED",osm_blob:"a18558cb235794fd725096de50e9d24b2e3ad608",osm_status:"PARTIAL_PROJECTED_REFERENCE_NOT_EXACT_OR_CITYWIDE; © OpenStreetMap contributors ODbL"},catalog,slots:meta,edges:[...edges.values()],frontiers:front,crossing_candidates:crossing,qa:{loops_added:loops}};
}
function validate(g,r,n){const A=(x,m)=>{if(!x)throw Error(m)},by=new Map(g.slots.map(s=>[s.id,s])),ms=new Map(n.slots.map(s=>[s.slot_id,s])),D={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]},opp={N:"S",S:"N",E:"W",W:"E"},key=(a,b)=>[a,b].sort().join("|"),near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-6),port=(d,p)=>d==="N"?[p,0]:d==="S"?[p,1]:d==="W"?[0,p]:[1,p],adj=new Map(g.slots.map(s=>[s.id,[]])),sides=new Map(g.slots.map(s=>[s.id,new Set()])),em=new Map();
A(n.slots.length===1142&&ms.size===1142&&n.catalog.length===151&&new Set(n.catalog.map(x=>x.kelurahan_code)).size===151&&new Set(n.catalog.map(x=>x.district_code)).size===30,"metadata counts");A(new Set(n.slots.map(s=>s.game_area_code)).size===1142,"unique RW code");let catalog=new Map(n.catalog.map(x=>[x.village_id,x]));for(let s of g.slots){let m=ms.get(s.id),c=catalog.get(s.village_id);A(m&&c&&m.col===s.col&&m.row===s.row&&m.scene_id===s.scene_id&&m.rw_fictional&&m.kelurahan_code===c.kelurahan_code&&m.game_area_code===c.kelurahan_code.replaceAll(".","-")+"-"+m.rw&&/^32-73-\d{2}-1\d{3}-\d{2}$/.test(m.game_area_code),"metadata "+s.id)}for(let i=1;i<=4;i++)A(ms.get("PSL-0"+i).game_area_code==="32-73-11-1007-0"+i,"core RW");
function add(id,d){A(sides.has(id)&&D[d]&&!sides.get(id).has(d),"duplicate side "+id+" "+d);sides.get(id).add(d)}
for(let e of n.edges){let a=by.get(e.from),b=by.get(e.to),d=D[e.out];A(a&&b&&d&&a.col+d[0]===b.col&&a.row+d[1]===b.row&&opp[e.out]===e.in&&e.bidirectional&&e.position>=0&&e.position<=1,"edge");let k=key(e.from,e.to);A(!em.has(k),"duplicate edge");em.set(k,e);add(e.from,e.out);add(e.to,e.in);adj.get(e.from).push(e.to);adj.get(e.to).push(e.from);if(e.kind!=="MAIN"){A(e.segments?.length===2,"geometry missing");for(let s of e.segments){A(s.cubic.length===4&&s.cubic.every(p=>p.every(x=>x>=0&&x<=1))&&near(s.cubic[0],port(s.side,e.position))&&near(s.cubic[3],ms.get(s.slot).junction),"local curve")}}}
for(let f of n.frontiers)add(f.slot,f.side);for(let [id,x] of sides)A(x.size>=1&&x.size<=4&&adj.get(id).length>=1&&ms.get(id).total_accesses===x.size,"degree "+id);
for(let e of g.locked_v1_road_connections)A(em.get(key(e.from,e.to))?.legacy,"lost legacy");let main=new Set();for(let rr of r.routes){for(let s of rr.segments)main.add(s.slot);for(let e of rr.seams){let x=em.get(key(e.from,e.to));A(x?.kind==="MAIN"&&Math.abs(x.position-e.position)<1e-6,"main seam lost")}}
let hops=new Map([...main].map(id=>[id,0])),q=[...main];for(let i=0;i<q.length;i++)for(let v of adj.get(q[i]))if(!hops.has(v)){hops.set(v,hops.get(q[i])+1);q.push(v)}A(hops.size===1142,"unreachable");for(let [id,d] of hops)A(ms.get(id).main_hops===d,"hops mismatch");let one=new Set([n.slots[0].slot_id]),queue=[...one];for(let i=0;i<queue.length;i++)for(let v of adj.get(queue[i]))if(!one.has(v)){one.add(v);queue.push(v)}A(one.size===1142,"network disconnected");
let hist={1:0,2:0,3:0,4:0};for(let s of sides.values())hist[s.size]++;return {slots:1142,admin_codes:151,fictional_rw_codes:1142,main_reachable:hops.size,components:1,edges:n.edges.length,main_edges:n.edges.filter(e=>e.kind==="MAIN").length,legacy_edges:g.locked_v1_road_connections.length,local_new_edges:n.edges.filter(e=>e.kind==="LOCAL").length,osm_projected_local_edges:n.edges.filter(e=>e.kind==="LOCAL"&&e.reference).length,fictional_local_edges:n.edges.filter(e=>e.kind==="LOCAL"&&!e.reference).length,frontiers:n.frontiers.length,degree_distribution:hist,max_hops:Math.max(...hops.values()),mean_hops:+([...hops.values()].reduce((a,b)=>a+b,0)/1142).toFixed(2),crossing_candidates:n.crossing_candidates.length,loops_added:n.qa.loops_added,grid_unchanged:true,browser:"NOT_RUN",runtime:"NOT_RUN"}}
function refineLocalGeometry(g,r,n){
const by=new Map(n.slots.map(s=>[s.slot_id,s])),main=new Map(),water=new Map(),incident=new Map(n.slots.map(s=>[s.slot_id,[]])),nodes=new Map(r.junctions.map(j=>[j.slot,j.point])),D={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]},port=(d,p)=>d==="N"?[p,0]:d==="S"?[p,1]:d==="W"?[0,p]:[1,p],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),round=x=>+x.toFixed(7),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),at=(c,t)=>[0,1].map(k=>{let u=1-t;return u*u*u*c[0][k]+3*u*u*t*c[1][k]+3*u*t*t*c[2][k]+t*t*t*c[3][k]}),samples=(c,k=32)=>Array.from({length:k+1},(_,i)=>at(c,i/k));
for(let x of r.routes)for(let s of x.segments){if(!main.has(s.slot))main.set(s.slot,[]);main.get(s.slot).push(...s.cubic)}
for(let x of r.water_geometry)for(let s of x.segments){if(!water.has(s.slot))water.set(s.slot,[]);water.get(s.slot).push({id:x.id,curves:s.cubic})}
for(let e of n.edges){incident.get(e.from).push([e,e.out]);incident.get(e.to).push([e,e.in])}
for(let f of n.frontiers)incident.get(f.slot).push([f,f.side]);
for(let s of n.slots){let ports=incident.get(s.slot_id).map(([e,d])=>port(d,e.position)),avg=ports.reduce((a,b)=>a.map((x,k)=>x+b[k]/ports.length),[0,0]),target=avg.map(x=>clamp(.5*.55+x*.45,.24,.76));let curves=main.get(s.slot_id),p=target;if(curves){let candidates=curves.flatMap(c=>samples(c,64)).filter(v=>v.every(x=>x>.045&&x<.955));if(!candidates.length)candidates=curves.map(c=>at(c,.5));p=nodes.get(s.slot_id)??candidates.reduce((a,b)=>dist(a,target)<=dist(b,target)?a:b);if(p.some(x=>x<=.01||x>=.99))throw Error("main hub at boundary "+s.slot_id)}s.junction=p.map(round)}
for(let e of n.edges)if(e.kind==="LOCAL"&&!e.reference){let a=by.get(e.from).junction,b=by.get(e.to).junction,axis=e.out==="E"||e.out==="W"?1:0;e.position=round(clamp((a[axis]+b[axis])/2,.12,.88))}
function intersection(a,b,c,d){let v=[b[0]-a[0],b[1]-a[1]],w=[d[0]-c[0],d[1]-c[1]],den=v[0]*w[1]-v[1]*w[0];if(Math.abs(den)<1e-10)return null;let z=[c[0]-a[0],c[1]-a[1]],t=(z[0]*w[1]-z[1]*w[0])/den,u=(z[0]*v[1]-z[1]*v[0])/den;return t>=0&&t<=1&&u>=0&&u<=1?[a[0]+t*v[0],a[1]+t*v[1]]:null}
let crossings=[];for(let e of n.edges)if(e.kind!=="MAIN"){e.segments=[];for(let [id,d] of [[e.from,e.out],[e.to,e.in]]){let a=port(d,e.position),b=by.get(id).junction,v=D[d],len=dist(a,b),c1=[clamp(a[0]-v[0]*len*.35,0,1),clamp(a[1]-v[1]*len*.35,0,1)],c2=a.map((x,k)=>b[k]+(x-b[k])*.25),c=[a,c1,c2,b].map(x=>x.map(round));e.segments.push({slot:id,side:d,cubic:c});let rp=samples(c);for(let w of water.get(id)??[])for(let wc of w.curves){let wp=samples(wc);for(let i=1;i<rp.length;i++)for(let j=1;j<wp.length;j++){let pt=intersection(rp[i-1],rp[i],wp[j-1],wp[j]);if(pt&&!crossings.some(x=>x.edge_id===e.id&&x.slot===id&&x.water_id===w.id&&dist(x.point,pt)<.03))crossings.push({edge_id:e.id,slot:id,water_id:w.id,point:pt.map(round),status:"CANDIDATE_BRIDGE_OR_CULVERT_NOT_RUNTIME_VERIFIED"})}}}}
n.crossing_candidates=crossings;n.qa.crossing_candidates=crossings.length;return n;
}
const codes=[
  [
    "Sukasari",
    "Sukarasa|Gegerkalong|Isola|Sarijadi"
  ],
  [
    "Coblong",
    "Cipaganti|Lebak Gede|Sadang Serang|Dago|Sekeloa|Lebak Siliwangi"
  ],
  [
    "Babakan Ciparay",
    "Babakan Ciparay|Babakan|Sukahaji|Margahayu Utara|Margasuka|Cirangrang"
  ],
  [
    "Bojongloa Kaler",
    "Kopo|Babakan Tarogong|Jamika|Babakan Asih|Suka Asih"
  ],
  [
    "Andir",
    "Maleber|Dungus Cariang|Ciroyom|Kebon Jeruk|Garuda|Campaka"
  ],
  [
    "Cicendo",
    "Husein Sastranegara|Arjuna|Pajajaran|Pasirkaliki|Pamoyanan|Sukaraja"
  ],
  [
    "Sukajadi",
    "Pasteur|Cipedes|Sukawarna|Sukagalih|Sukabungah"
  ],
  [
    "Cidadap",
    "Hegarmanah|Ciumbuleuit|Ledeng"
  ],
  [
    "Bandung Wetan",
    "Cihapit|Taman Sari|Citarum"
  ],
  [
    "Astanaanyar",
    "Karasak|Nyengseret|Karang Anyar|Panjunan|Cibadak|Pelindung Hewan"
  ],
  [
    "Regol",
    "Cigereleng|Ancol|Pungkur|Balong Gede|Ciseureuh|Ciateul|Pasirluyu"
  ],
  [
    "Batununggal",
    "Gumuruh|Maleer|Cibangkong|Kacapiring|Kebon Waru|Kebon Gedang|Samoja|Binong"
  ],
  [
    "Lengkong",
    "Cijagra|Lingkar Selatan|Burangrang|Paledang|Turangga|Malabar|Cikawao"
  ],
  [
    "Cibeunying Kidul",
    "Padasuka|Cikutra|Cicadas|Sukamaju|Sukapada|Pasirlayung"
  ],
  [
    "Bandung Kulon",
    "Cijerah|Cibuntu|Warung Muncang|Caringin|Cigondewah Kaler|Gempol Sari|Cigondewah Rahayu|Cigondewah Kidul"
  ],
  [
    "Kiaracondong",
    "Sukapura|Kebon Jayanti|Babakan Surabaya|Cicaheum|Babakan Sari|Kebon Kangkung"
  ],
  [
    "Bojongloa Kidul",
    "Situsaeur|Kebon Lega|Cibaduyut|Mekar Wangi|Cibaduyut Kidul|Cibaduyut Wetan"
  ],
  [
    "Cibeunying Kaler",
    "Cihaur Geulis|Sukaluyu|Neglasari|Cigadung"
  ],
  [
    "Sumur Bandung",
    "Braga|Merdeka|Kebon Pisang|Babakan Ciamis"
  ],
  [
    "Antapani",
    "Antapani Kulon|||Antapani Tengah|Antapani Kidul|Antapani Wetan"
  ],
  [
    "Bandung Kidul",
    "Batununggal|Wates|Mengger|Kujangsari"
  ],
  [
    "Buahbatu",
    "Sekejati|Margasari|Cijaura|Jati Sari"
  ],
  [
    "Rancasari",
    "Cipamokolan|Derwati|Manjahlega|Mekar Jaya"
  ],
  [
    "Arcamanik",
    "Sukamiskin|Cisaranten Bina Harapan|Cisaranten Kulon|Cisaranten Endah"
  ],
  [
    "Cibiru",
    "Palasari|Cipadung|Pasir Biru|Cisurupan"
  ],
  [
    "Ujungberung",
    "||Pasir Endah|Cigending|Pasirwangi|Pasirjati|Pasanggrahan"
  ],
  [
    "Gedebage",
    "Cimincrang|Cisaranten Kidul|Rancabolang|Rancanumpang"
  ],
  [
    "Panyileukan",
    "Cipadung Kulon|Cipadung Kidul|Cipadung Wetan|Mekar Mulya"
  ],
  [
    "Cinambo",
    "Cisaranten Wetan|Pakemitan|Sukamulya|Babakan Penghulu"
  ],
  [
    "Mandalajati",
    "Jatihandap|Karang Pamulang|Pasir Impun|Sindang Jaya"
  ]
];
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),"utf8"));const g=read("./world-atlas-citywide-v3.json"),r=read("./world-atlas-city-geometry-v2.json"),osm=read("./world-road-network-reference.json"),n=build(g,r,osm,codes);refineLocalGeometry(g,r,n);n.qa=validate(g,r,n);const result=JSON.stringify(n,null,2)+"\n",url=new URL("./world-atlas-rw-network-v1.json",import.meta.url);if(process.argv.includes("--write"))writeFileSync(url,result);else if(readFileSync(url,"utf8").replace(/\r\n/g,"\n")!==result)throw Error("stale RW network");console.log(n.qa);
