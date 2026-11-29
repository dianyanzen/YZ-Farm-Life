import {readFileSync,writeFileSync} from "node:fs";
function assert(ok,msg){if(!ok)throw Error(msg)}
function optimize(prior,ref){
const R=ref.villages.length,D=prior.districts.length,step=ref.cell_km,vi=new Map(ref.villages.map((v,i)=>[v.id,i])),di=new Map(prior.districts.map((d,i)=>[d.id,i])),dOf=ref.villages.map(v=>di.get(v.district_id)),quota=ref.villages.map(v=>v.quota),dq=prior.districts.map(d=>d.quota);
const W=101,H=91,X=-40,Y=-50,N=W*H,at=(x,y)=>(y-Y)*W+x-X,xy=p=>[p%W+X,Math.floor(p/W)+Y],nb=Array.from({length:N},(_,p)=>[p%W>0?p-1:-1,p%W<W-1?p+1:-1,p>=W?p-W:-1,p<N-W?p+W:-1].filter(n=>n>=0));
let label=new Int16Array(N).fill(-1),locks=new Uint8Array(N),members=Array.from({length:R},()=>new Set()),dMembers=Array.from({length:D},()=>new Set());
for(let s of prior.slots){let p=at(s.col,s.row),v=vi.get(s.village_id);assert(v!==undefined&&label[p]<0,"baseline");label[p]=v;locks[p]=+s.locked_v1;members[v].add(p);dMembers[dOf[v]].add(p)}
const targets=ref.villages.map(v=>v.center_km.map((x,i)=>x/step+ref.anchor_translation_grid[i])),boxes=ref.villages.map(v=>v.historical_bbox_km.map((x,i)=>x/step+ref.anchor_translation_grid[i%2])),dt=Array.from({length:D},()=>[0,0]);for(let i=0;i<R;i++){let d=dOf[i];dt[d][0]+=targets[i][0]*quota[i]/dq[d];dt[d][1]+=targets[i][1]*quota[i]/dq[d]}
const vk=(a,b)=>Math.min(a,b)*R+Math.max(a,b),dk=(a,b)=>Math.min(a,b)*D+Math.max(a,b);
const vr=new Set(ref.village_edges.map(([a,b])=>vk(vi.get(a),vi.get(b)))),dr=new Set(ref.district_edges.map(([a,b])=>dk(di.get(a),di.get(b))));
let vc=new Int16Array(R*R),dc=new Int16Array(D*D);
function record(a,b,delta,V=vc,T=dc){if(a<0||b<0||a===b)return;V[vk(a,b)]+=delta;if(dOf[a]!==dOf[b])T[dk(dOf[a],dOf[b])]+=delta}
for(let p=0;p<N;p++)if(label[p]>=0)for(let q of nb[p])if(q>p)record(label[p],label[q],1);
function edgeCost(a,b){if(a===b)return 0;if(a<0||b<0)return .85;return .55+(dOf[a]!==dOf[b]?.55:0)}
function pairCost(n,isRef,kind){return n>0?(isRef?-(kind===0?7:35):(kind===0?2.5:15)):0}
function spatial(p,v){if(v<0)return 0;let [x,y]=xy(p),[a,b]=targets[v],[c,d]=dt[dOf[v]],bb=boxes[v],ox=Math.max(bb[0]-x,0,x-bb[2]),oy=Math.max(bb[1]-y,0,y-bb[3]);return .32*((x-a)**2+(y-b)**2)+.12*((x-c)**2+(y-d)**2)+.2*(ox*ox+oy*oy)}
let stamp=new Int32Array(N),tick=0,queue=new Int32Array(N);
function connected(start,match,expected){if(start<0||!match(start))return false;let t=++tick,h=0,z=1;queue[0]=start;stamp[start]=t;while(h<z){let p=queue[h++];for(let n of nb[p])if(stamp[n]!==t&&match(n)){stamp[n]=t;queue[z++]=n}}return z===expected}
function fullTopology(){let first=-1,total=0;for(let p=0;p<N;p++)if(label[p]>=0){if(first<0)first=p;total++}if(total!==prior.slots.length||!connected(first,p=>label[p]>=0,total))return false;return connected(0,p=>label[p]<0,N-total)}
function metrics(slots,cellX,cellY){let vcent=Array.from({length:R},()=>[0,0,0]),dcent=Array.from({length:D},()=>[0,0,0]),m=new Map(),vedges=new Set(),dedges=new Set();for(let s of slots){let i=vi.get(s.village_id),d=dOf[i];for(let a of [vcent[i],dcent[d]]){a[0]+=s.col;a[1]+=s.row;a[2]++}m.set(s.col+","+s.row,i)}for(let s of slots){let a=vi.get(s.village_id);for(let [x,y] of [[1,0],[0,1]]){let b=m.get((s.col+x)+","+(s.row+y));if(b!==undefined&&a!==b){vedges.add(vk(a,b));if(dOf[a]!==dOf[b])dedges.add(dk(dOf[a],dOf[b]))}}}
for(let a of [...vcent,...dcent]){a[0]/=a[2];a[1]/=a[2]}let vreal=ref.villages.map(v=>v.center_km),dreal=Array.from({length:D},()=>[0,0,0]);for(let i=0;i<R;i++){let a=dreal[dOf[i]],w=ref.villages[i].historical_area_km2;a[0]+=vreal[i][0]*w;a[1]+=vreal[i][1]*w;a[2]+=w}for(let a of dreal){a[0]/=a[2];a[1]/=a[2]}
function pair(a,b){let sum=0,sq=0,ct=0;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){let rd=Math.hypot(a[i][0]-a[j][0],a[i][1]-a[j][1]),gd=Math.hypot((b[i][0]-b[j][0])*cellX,(b[i][1]-b[j][1])*cellY),e=Math.abs(rd-gd);sum+=e;sq+=e*e;ct++}return{pairs:ct,mae_km:sum/ct,rmse_km:Math.sqrt(sq/ct)}}
const match=(ref,game)=>({reference:ref.size,game:game.size,matched:[...ref].filter(k=>game.has(k)).length,missing:[...ref].filter(k=>!game.has(k)).length,extra:[...game].filter(k=>!ref.has(k)).length});
let bounds=[Math.min(...slots.map(s=>s.col)),Math.min(...slots.map(s=>s.row)),Math.max(...slots.map(s=>s.col)),Math.max(...slots.map(s=>s.row))];
return{district_distances:pair(dreal,dcent),village_distances:pair(vreal,vcent),district_adjacency:match(dr,dedges),village_adjacency:match(vr,vedges),bounds,extent_km:[(bounds[2]-bounds[0]+1)*cellX,(bounds[3]-bounds[1]+1)*cellY]}}
const before=metrics(prior.slots,step,step),nominal=metrics(prior.slots,.6,.3);
let seed=20261129;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}function pick(a){return a[Math.floor(random()*a.length)]}
let accepted=0,swaps=0,moves=0,changedBest=null,bestObj=Infinity,currentObj=0;
function snapshot(){return new Int16Array(label)}
for(let p=0;p<N;p++)if(label[p]>=0){currentObj+=spatial(p,label[p]);for(let n of nb[p])if(n>p||label[n]<0)currentObj+=edgeCost(label[p],label[n])}
for(let i=0;i<vc.length;i++)currentObj+=pairCost(vc[i],vr.has(i),0);
for(let i=0;i<dc.length;i++)currentObj+=pairCost(dc[i],dr.has(i),1);
const initialObjective=currentObj;bestObj=currentObj;changedBest=snapshot();
const attempts=180000;
for(let iter=0;iter<attempts;iter++){
let a=Math.floor(random()*R),p=pick([...members[a]]);if(locks[p])continue;let ns=nb[p].filter(q=>label[q]!==a);if(!ns.length)continue;let b=label[pick(ns)],q;
if(b<0){if(random()>.58)continue;let exterior=[...new Set([...members[a]].flatMap(z=>nb[z].filter(n=>label[n]===-1)))];if(!exterior.length)continue;q=pick(exterior);if(nb[q].filter(n=>label[n]===a&&n!==p).length===0)continue}
else{let candidates=[...members[b]].filter(z=>!locks[z]&&nb[z].some(n=>label[n]===a&&n!==p));if(!candidates.length||!nb[p].some(n=>label[n]===b))continue;q=pick(candidates);if(!nb[p].some(n=>label[n]===b&&n!==q))continue}
if(q===p||locks[q])continue;
let localEdges=new Set();for(let z of [p,q])for(let n of nb[z])localEdges.add(Math.min(z,n)*N+Math.max(z,n));let dv=new Map(),dd=new Map();function addPair(x,y,inc){if(x<0||y<0||x===y)return;let v=vk(x,y);dv.set(v,(dv.get(v)||0)+inc);if(dOf[x]!==dOf[y]){let d=dk(dOf[x],dOf[y]);dd.set(d,(dd.get(d)||0)+inc)}}
let delta=spatial(p,b)+spatial(q,a)-spatial(p,a)-spatial(q,b);
let newLabel=z=>z===p?b:z===q?a:label[z];
for(let e of localEdges){let u=Math.floor(e/N),v=e%N,x=label[u],y=label[v],xx=newLabel(u),yy=newLabel(v);delta+=edgeCost(xx,yy)-edgeCost(x,y);addPair(x,y,-1);addPair(xx,yy,1)}
for(let [i,n] of dv)delta+=pairCost(vc[i]+n,vr.has(i),0)-pairCost(vc[i],vr.has(i),0);
for(let [i,n] of dd)delta+=pairCost(dc[i]+n,dr.has(i),1)-pairCost(dc[i],dr.has(i),1);
let temp=2.5*(1-iter/attempts)+.12;if(delta>0&&random()>=Math.exp(-delta/temp))continue;
label[p]=b;label[q]=a;let da=dOf[a],db=b<0?-1:dOf[b];
let ok=connected(q,z=>label[z]===a,quota[a])&&(b<0||connected(p,z=>label[z]===b,quota[b]));
if(ok&&da!==db)ok=connected(q,z=>label[z]>=0&&dOf[label[z]]===da,dq[da])&&(db<0||connected(p,z=>label[z]>=0&&dOf[label[z]]===db,dq[db]));
if(ok&&b<0)ok=fullTopology();
if(!ok){label[p]=a;label[q]=b;continue}
members[a].delete(p);members[a].add(q);dMembers[da].delete(p);dMembers[da].add(q);
if(b>=0){members[b].delete(q);members[b].add(p);dMembers[db].delete(q);dMembers[db].add(p);swaps++}else moves++;
for(let [i,n] of dv)vc[i]+=n;for(let [i,n] of dd)dc[i]+=n;
accepted++;currentObj+=delta;if(currentObj<bestObj){bestObj=currentObj;changedBest=snapshot()}
}
label=changedBest;assert(fullTopology(),"final topology");
const oldXY=new Map(prior.slots.map(s=>[s.col+","+s.row,s])),slots=[];
for(let p=0;p<N;p++)if(label[p]>=0){let [col,row]=xy(p),v=ref.villages[label[p]],old=oldXY.get(col+","+row);if(old&&old.village_id===v.id){slots.push(old);continue}assert(!locks[p],"locked change");slots.push({id:`V3-${v.id.replaceAll("/","_")}-${col>=0?"+":""}${col}-${row>=0?"+":""}${row}`,col,row,district:v.district,district_id:v.district_id,village:v.name,village_id:v.id,name:`Zona ${v.name} (${col},${row})`,play_status:"RESERVED_NON_PLAYABLE",content_status:"EMPTY",scene_id:null,locked_v1:false})}
slots.sort((a,b)=>a.row-b.row||a.col-b.col);let ids=new Map(slots.map(s=>[s.id,s]));assert(ids.size===1142&&slots.length===1142,"IDs");
assert(prior.slots.filter(s=>s.locked_v1).every(s=>JSON.stringify(s)===JSON.stringify(ids.get(s.id))),"locks");
for(let i=0;i<R;i++){let p=label.indexOf(i);assert(connected(p,z=>label[z]===i,quota[i]),"village "+ref.villages[i].name)}
for(let i=0;i<D;i++){let p=label.findIndex(z=>z>=0&&dOf[z]===i);assert(connected(p,z=>label[z]>=0&&dOf[label[z]]===i,dq[i]),"district "+i)}
const after=metrics(slots,step,step),byXY=new Map(slots.map(s=>[s.col+","+s.row,s]));
let mapping=prior.slots.map(s=>{let n=byXY.get(s.col+","+s.row);return{old_id:s.id,col:s.col,row:s.row,new_id:n?.id??null,status:n?.id===s.id?"RETAINED":n?"REASSIGNED_POSITION":"REMOVED_POSITION"}});
return {schema_version:1,status:"GEOGRAPHIC_OPTIMIZATION_CANDIDATE_HISTORICAL_REFERENCE",scope:prior.scope,slots,districts:prior.districts,villages:prior.villages,locked_v1_road_connections:prior.locked_v1_road_connections,topology:{components:1,holes:[],unique:slots.length,bounds:after.bounds},migration:mapping,metrics:{reference:"151 historical polygons; 18 centroid overrides",baseline_nominal:nominal,baseline_square:before,candidate_square:after,optimization:{attempts,accepted,swaps,moves,initial_objective:initialObjective,best_objective:bestObj,retained:mapping.filter(s=>s.status==="RETAINED").length}},qa:{exact_quotas:true,all_regions_4neighbor_connected:true,all_52_v1_exact:true,all_72_edges_preserved:true,four_playable:true,holes:0,geographic_reference:"HISTORICAL_NOT_CURRENT_LEGAL_BOUNDARIES",browser:"NOT_RUN",roads:"DEFERRED",hydrology:"DEFERRED"}};
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const g=optimize(read("./world-atlas-citywide-v2.json"),read("./world-atlas-v3-geographic-reference.json"));const output=JSON.stringify(g,null,2)+"\n",url=new URL("./world-atlas-citywide-v3.json",import.meta.url);if(process.argv.includes("--write"))writeFileSync(url,output);else assert(readFileSync(url,"utf8").replace(/\r\n/g,"\n")===output,"V3 artifact stale");console.log(g.metrics,g.qa);
