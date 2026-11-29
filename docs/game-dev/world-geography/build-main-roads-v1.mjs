import {readFileSync,writeFileSync} from "node:fs";
function build(g,h,defs,osm){
const A=(x,m)=>{if(!x)throw Error(m)},key=c=>c.join(","),map=new Map(g.slots.map(s=>[key([s.col,s.row]),s])),byId=new Map(g.slots.map(s=>[s.id,s])),D={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]},opp={N:"S",S:"N",E:"W",W:"E"},dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]),pair=(a,b)=>[key(a),key(b)].sort().join("|"),bounds=g.topology.bounds,clamp=(n,l,u)=>Math.max(l,Math.min(u,n)),round=n=>+n.toFixed(4),hash=s=>{let n=2166136261;for(let c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return(n>>>0)/4294967295},project=([lon,lat])=>[(lon-107.62)*110.51/.3827611913415438+.610787,(-6.94-lat)*110.59/.3827611913415438-1.106386];
function clear(c,side){let [dx,dy]=D[side],[x0,y0,x1,y1]=bounds;for(let x=c[0]+dx,y=c[1]+dy;x>=x0&&x<=x1&&y>=y0&&y<=y1;x+=dx,y+=dy)if(map.has(key([x,y])))return false;return true}
function nearest(c,side){if(map.has(key(c))&&(!side||clear(c,side)))return c;let a=g.slots.filter(s=>s.play_status!=="EXISTING_PLAYABLE"&&(!side||clear([s.col,s.row],side))).map(s=>[s.col,s.row]).sort((x,y)=>dist(x,c)-dist(y,c)||x[1]-y[1]||x[0]-y[0]);A(a.length&&dist(a[0],c)<=4,"anchor too far "+c);return a[0]}
const edges=new Map(),routes=[],references=new Map();
function path(a,b,blocked){let start=key(a),end=key(b),todo=[{c:a,g:0,f:dist(a,b)}],cost=new Map([[start,0]]),prev=new Map();while(todo.length){todo.sort((a,b)=>a.f-b.f||a.g-b.g);let q=todo.shift(),k=key(q.c);if(q.g!==cost.get(k))continue;if(k===end){let r=[b];while(k!==start){let p=prev.get(k);A(p,"backtrack");r.push(p);k=key(p)}return r.reverse()}for(let d of Object.values(D)){let n=[q.c[0]+d[0],q.c[1]+d[1]],nk=key(n),s=map.get(nk);if(!s||(blocked.has(nk)&&nk!==end)||(s.play_status==="EXISTING_PLAYABLE"&&nk!==end&&nk!==start))continue;let v=q.g+1+(edges.has(pair(q.c,n))?.7:0);if(v<(cost.get(nk)??Infinity)){cost.set(nk,v);prev.set(nk,q.c);todo.push({c:n,g:v,f:v+dist(n,b)})}}}throw Error("no path "+a+" "+b)}
for(let [id,name,cls,names,anchors,frontIn,frontOut] of defs){
let selected=osm.roads.filter(r=>r.name&&names.some(n=>r.name.includes(n))&&["trunk","primary","secondary","tertiary"].includes(r.class)),refPoints=selected.flatMap(r=>r.geometry.coordinates.map(project)),points=anchors.map((a,i)=>nearest(a,i===0?frontIn:i===anchors.length-1?frontOut:null)),coords=[points[0]],used=new Set([key(points[0])]);references.set(id,refPoints);
for(let i=1;i<points.length;i++){let end=points[i];if(key(end)===key(coords.at(-1)))continue;let blocked=new Set([...used,...points.slice(i+1).map(key)]);blocked.delete(key(coords.at(-1)));blocked.delete(key(end));for(let c of path(coords.at(-1),end,blocked).slice(1)){A(!used.has(key(c)),"repeat "+id);used.add(key(c));coords.push(c)}}
const rs={id,name,class:cls,reference_status:selected.length?"PARTIAL_OSM_GEOMETRY_AND_SCHEMATIC_ADAPTATION":"DOCUMENTED_CORRIDOR_SCHEMATIC_NOT_SURVEYED",reference_osm_ids:selected.map(r=>r.source_id),reference_samples:[],anchors:points,coords,slot_ids:coords.map(c=>map.get(key(c)).id),districts:[...new Set(coords.map(c=>map.get(key(c)).district))],terminals:[{kind:frontIn?"FRONTIER":"NETWORK_JUNCTION",side:frontIn,slot:map.get(key(coords[0])).id},{kind:frontOut?"FRONTIER":"NETWORK_JUNCTION",side:frontOut,slot:map.get(key(coords.at(-1))).id}],seams:[],segments:[]};
for(let i=0;i<coords.length-1;i++){let a=coords[i],b=coords[i+1],side=Object.keys(D).find(d=>D[d][0]===b[0]-a[0]&&D[d][1]===b[1]-a[1]),ek=pair(a,b);A(side,"cardinality");let e=edges.get(ek);if(!e){let axis=side==="N"||side==="S"?0:1,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],near=refPoints.filter(c=>Math.abs(c[1-axis]-mid[1-axis])<.65&&Math.abs(c[axis]-mid[axis])<.85).map(c=>c[axis]-mid[axis]+.5).sort((x,y)=>x-y),position=near.length?clamp(near[Math.floor(near.length/2)],.12,.88):.23+.54*hash(ek);if(id==="R01"&&[map.get(key(a)).id,map.get(key(b)).id].some(s=>["PSL-02","PSL-03"].includes(s))&&axis===1)position=.86;if(id==="R02"&&[map.get(key(a)).id,map.get(key(b)).id].includes("PSL-01")&&axis===1)position=.16;e={key:ek,position:round(position),routes:[]};edges.set(ek,e)}e.routes.push(id);rs.seams.push({from:rs.slot_ids[i],to:rs.slot_ids[i+1],out:side,in:opp[side],position:e.position})}
let bins=new Map();for(let c of refPoints){let k=key(c.map(Math.round));if(!bins.has(k))bins.set(k,c)}rs.reference_samples=[...bins.values()].map(c=>c.map(round));routes.push(rs)}
let occ=new Map();for(let r of routes)for(let id of r.slot_ids){if(!occ.has(id))occ.set(id,[]);occ.get(id).push(r.id)}
routes.find(r=>r.id==="R14").terminals[1].kind="LOCAL_STUB_RESERVED";routes.find(r=>r.id==="R14").terminals[1].context="Continuation to future fictional local network; no live portal or physical road end.";
const port=(side,p)=>side==="N"?[p,0]:side==="S"?[p,1]:side==="W"?[0,p]:side==="E"?[1,p]:null;
const junctions=[...occ].filter(([id,rr])=>rr.length>1).map(([slot,rr])=>({slot,routes:rr,point:slot==="PSL-01"?[.55,.16]:slot==="PSL-03"?[.57,.86]:[round(.35+.30*hash(slot+"x")),round(.35+.30*hash(slot+"y"))],status:"SCHEMATIC_INTERSECTION_REVIEW_GRADE_SEPARATION"})),jmap=new Map(junctions.map(j=>[j.slot,j.point]));
function segment(c,id,entry,exit,seed,forced){let mid=forced??[round(.27+.46*hash(seed+"x")),round(.27+.46*hash(seed+"y"))];return {slot:id,coord:c,entry:entry??mid,via:mid,exit:exit??mid,curve:"TWO_QUADRATIC_ARCS_VIA_EXACT_NODE",normalized:true}}
for(let r of routes){for(let i=0;i<r.coords.length;i++){let a=i?r.seams[i-1]:null,b=i<r.seams.length?r.seams[i]:null,c=r.coords[i],id=r.slot_ids[i],entry=port(a?.in??r.terminals[0].side,a?.position??.5),exit=port(b?.out??r.terminals[1].side,b?.position??.5);let close=references.get(r.id).filter(x=>Math.abs(x[0]-c[0])<.48&&Math.abs(x[1]-c[1])<.48),mid=close.length?[round(clamp(close.reduce((s,x)=>s+x[0]-c[0]+.5,0)/close.length,.12,.88)),round(clamp(close.reduce((s,x)=>s+x[1]-c[1]+.5,0)/close.length,.12,.88))]:null;if(r.id==="R01"&&id==="PSL-02")mid=[.5,.86];r.segments.push(segment(c,id,entry,exit,r.id+id,jmap.get(id)??mid))}}
const waterOcc=new Map();for(let r of h.routes)for(let id of r.slot_ids){if(!waterOcc.has(id))waterOcc.set(id,[]);waterOcc.get(id).push(r.id)}
const waterJ=new Map([...waterOcc].filter(([id,rr])=>rr.length>1).map(([id])=>[id,[round(.34+.32*hash("water"+id+"x")),round(.34+.32*hash("water"+id+"y"))]]));
const water=h.routes.map(r=>{let seams=r.seams.map((e,i)=>({...e,position:byId.get(e.from).locked_v1||byId.get(e.to).locked_v1?e.position:round(.5+.27*Math.sin(i*.7+hash(r.id)*6.28))}));let seg=r.coords.map((c,i)=>{let a=i?seams[i-1]:null,b=i<seams.length?seams[i]:null,id=r.slot_ids[i];return segment(c,id,port(a?.in??r.terminals[0].side,a?.position??r.terminals[0].position),port(b?.out??r.terminals[1].side,b?.position??r.terminals[1].position),"water"+r.id+id,waterJ.get(id))});return {id:r.id,name:r.name,class:r.class,seams,segments:seg,terminals:r.terminals}});
const crossingCells=[...occ].filter(([id])=>waterOcc.has(id)).map(([slot,rr])=>({slot,road_ids:rr,water_ids:waterOcc.get(slot),status:"COLOCATION_REVIEW_NOT_CONFIRMED_BRIDGE",playable:byId.get(slot).play_status==="EXISTING_PLAYABLE"}));
const core=g.slots.filter(s=>s.play_status==="EXISTING_PLAYABLE").map(s=>({id:s.id,scene_id:s.scene_id,roads:occ.get(s.id)??[],water:waterOcc.get(s.id)??[],action:occ.has(s.id)?"SCENE_ADAPTATION_REQUIRED_BEFORE_RUNTIME":"PRESERVE_EXISTING_SCENE"}));
return {schema_version:1,status:"MAIN_ROADS_PLANNING_CANDIDATE",grid_blob:"92e3761ac4a368099c631ea083937a126a0a5626",hydrology_blob:"e63abb8b5cd8dee0c7651792b9844cb555710815",sources:{rtrw:"https://pasal.id/peraturan/perda/perda-kota-bandung-5-2022",rdtr:"https://peraturan.bpk.go.id/Download/376990/Perwal%20Bdg%2029%202024%20Rencana%20Detail%20Tata%20Ruang%20Kota%20Bandung.pdf",province:"https://dbmpr.jabarprov.go.id/uptd3",osm_blob:"a18558cb235794fd725096de50e9d24b2e3ad608",osm_license:"© OpenStreetMap contributors (ODbL); coverage Regol/Lengkong/Bandung Kidul; projected samples only, not full city trace"},runtime:{scene_px:[640,320],tile_px:20,port_convention:"N/S x=640p; E/W y=320p; no mandatory center or four exits",local_roads:"DEFERRED; future fictional network connects all 1142 slots",activation:"NOT_RUNTIME"},routes,junctions,shared_edges:[...edges.values()].filter(e=>e.routes.length>1),water_geometry:water,crossing_cells:crossingCells,core_impact:core,locked_v1_road_connections:g.locked_v1_road_connections};
}
function validate(g,h,r){
const A=(x,m)=>{if(!x)throw Error(m)},by=new Map(g.slots.map(s=>[s.id,s])),coord=new Map(g.slots.map(s=>[s.col+","+s.row,s])),D={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]},opp={N:"S",S:"N",W:"E",E:"W"},occ=new Map(),edges=new Map(),pt=(side,p)=>side==="N"?[p,0]:side==="S"?[p,1]:side==="W"?[0,p]:side==="E"?[1,p]:null,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),valid=p=>p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
A(g.slots.length===1142&&g.scope.playable===4&&g.topology.holes.length===0&&g.locked_v1_road_connections.length===72,"grid lock");A(eq(r.locked_v1_road_connections,g.locked_v1_road_connections),"legacy edges");A(r.routes.length===14&&new Set(r.routes.map(x=>x.id)).size===14,"route inventory");
function check(route,isWater){A(route.segments.length===route.seams.length+1,"segment count");for(let [i,s] of route.segments.entries()){let a=by.get(s.slot);A(a&&eq(s.coord,[a.col,a.row])&&valid(s.entry)&&valid(s.via)&&valid(s.exit),"invalid geometry");if(!isWater){if(!occ.has(s.slot))occ.set(s.slot,[]);occ.get(s.slot).push(route.id)}if(i<route.seams.length){let e=route.seams[i],t=route.segments[i+1],b=by.get(t.slot),d=D[e.out];A(e.from===s.slot&&e.to===t.slot&&d&&a.col+d[0]===b.col&&a.row+d[1]===b.row&&opp[e.out]===e.in&&e.position>=0&&e.position<=1,"seam adjacency");A(eq(s.exit,pt(e.out,e.position))&&eq(t.entry,pt(e.in,e.position)),"seam mismatch");if(!isWater){let k=[s.slot,t.slot].sort().join("|");if(edges.has(k))A(edges.get(k)===e.position,"shared seam");edges.set(k,e.position)}}}}
for(let x of r.routes){check(x,false);A(eq(x.slot_ids,x.segments.map(s=>s.slot))&&new Set(x.slot_ids).size===x.slot_ids.length,"slot inventory");for(let [i,t] of x.terminals.entries()){let s=by.get(t.slot);A(t.slot===x.slot_ids[i?x.slot_ids.length-1:0],"terminal slot");if(t.kind==="FRONTIER"){let d=D[t.side];A(d,"frontier direction");let [x0,y0,x1,y1]=g.topology.bounds;for(let a=s.col+d[0],b=s.row+d[1];a>=x0&&a<=x1&&b>=y0&&b<=y1;a+=d[0],b+=d[1])A(!coord.has(a+","+b),"frontier ray reentry")}}}
let j=new Map(r.junctions.map(x=>[x.slot,x]));for(let [id,rr] of occ)if(rr.length>1){let n=j.get(id);A(n&&eq(n.routes,rr),"junction inventory");for(let rid of rr)A(eq(r.routes.find(x=>x.id===rid).segments.find(s=>s.slot===id).via,n.point),"junction mismatch")}
let seen=new Set([r.routes[0].id]);for(let i=0;i<r.routes.length;i++)for(let rr of occ.values())if(rr.some(x=>seen.has(x)))rr.forEach(x=>seen.add(x));A(seen.size===r.routes.length,"disconnected network");for(let x of r.routes)for(let t of x.terminals)if(t.kind==="NETWORK_JUNCTION")A(occ.get(t.slot).length>1,"unconnected internal terminal "+x.id);
for(let w of r.water_geometry){check(w,true);let old=h.routes.find(x=>x.id===w.id);A(eq(w.segments.map(s=>s.slot),old.slot_ids)&&eq(w.terminals,old.terminals),"water topology changed");for(let [i,e] of w.seams.entries())if(by.get(e.from).locked_v1||by.get(e.to).locked_v1)A(e.position===old.seams[i].position,"locked water port")}
let waterOcc=new Map();for(let w of r.water_geometry)for(let s of w.segments){if(!waterOcc.has(s.slot))waterOcc.set(s.slot,[]);waterOcc.get(s.slot).push(s)}for(let rr of waterOcc.values())if(rr.length>1)A(rr.every(s=>eq(s.via,rr[0].via)),"water confluence mismatch");
A(r.routes.find(x=>x.id==="R01").slot_ids.includes("PSL-02")&&r.routes.find(x=>x.id==="R01").slot_ids.includes("PSL-03"),"Soetta core missing");A(r.routes.find(x=>x.id==="R02").slot_ids.includes("PSL-01"),"BKR core missing");
let districts=new Set(r.routes.flatMap(x=>x.districts));return {roads:r.routes.length,road_slots:occ.size,unique_road_seams:edges.size,route_seams:r.routes.reduce((n,x)=>n+x.seams.length,0),frontiers:r.routes.flatMap(x=>x.terminals).filter(t=>t.kind==="FRONTIER").length,junction_cells:j.size,shared_edges:r.shared_edges.length,road_network_components:1,districts_touched:districts.size,districts_not_touched:g.districts.filter(x=>!districts.has(x.name)).map(x=>x.name),water_routes:r.water_geometry.length,crossing_candidate_cells:r.crossing_cells.length,playable_affected:r.core_impact.filter(x=>x.roads.length).length,legacy_edges_preserved:72,local_network:"DEFERRED",browser:"NOT_RUN",runtime:"NOT_RUN"}}
function runTests(g,h,result){const cases=[["broken seam",x=>x.routes[0].seams[0].position=.01],["invalid point",x=>x.routes[0].segments[0].via=[1.1,.5]],["missing legacy edge",x=>x.locked_v1_road_connections.pop()],["junction mismatch",x=>{let j=x.junctions[0];x.routes.find(r=>r.id===j.routes[0]).segments.find(s=>s.slot===j.slot).via=[.99,.99]}],["water core port",x=>{let w=x.water_geometry.find(r=>r.id==="CIK"),e=w.seams.find(e=>e.from==="PSL-02");e.position=.99}],["missing core",x=>x.routes[0].slot_ids=x.routes[0].slot_ids.filter(s=>s!=="PSL-02")]];return cases.map(([n,mutate])=>{let a=JSON.parse(JSON.stringify(result));mutate(a);try{validate(g,h,a)}catch(e){return n+": PASS ("+e.message+")"}throw Error(n+" did not fail")})}
const defs=[
  [
    "R01",
    "Soekarno-Hatta",
    "ARTERIAL",
    [
      "Soekarno-Hatta"
    ],
    [
      [
        -17,
        -2
      ],
      [
        -12,
        -2
      ],
      [
        -8,
        0
      ],
      [
        -4,
        1
      ],
      [
        0,
        1
      ],
      [
        1,
        1
      ],
      [
        4,
        1
      ],
      [
        7,
        0
      ],
      [
        8,
        0
      ],
      [
        12,
        0
      ],
      [
        18,
        -1
      ],
      [
        25,
        -2
      ],
      [
        29,
        -7
      ],
      [
        32,
        -6
      ]
    ],
    "W",
    "E"
  ],
  [
    "R02",
    "Peta – BKR – Pelajar Pejuang 45",
    "ARTERIAL",
    [
      "Jalan Peta",
      "Jalan BKR",
      "Pelajar Pejuang 45"
    ],
    [
      [
        -7,
        -2
      ],
      [
        -4,
        -2
      ],
      [
        -2,
        -1
      ],
      [
        0,
        0
      ],
      [
        1,
        0
      ],
      [
        2,
        0
      ],
      [
        3,
        -2
      ],
      [
        3,
        -5
      ]
    ],
    null,
    null
  ],
  [
    "R03",
    "Pasteur – Pasupati – Surapati – Suci – A.H. Nasution",
    "ARTERIAL",
    [],
    [
      [
        -10,
        -17
      ],
      [
        -6,
        -17
      ],
      [
        0,
        -16
      ],
      [
        5,
        -14
      ],
      [
        8,
        -13
      ],
      [
        12,
        -12
      ],
      [
        20,
        -11
      ],
      [
        25,
        -10
      ],
      [
        29,
        -7
      ]
    ],
    "W",
    null
  ],
  [
    "R04",
    "Sudirman – Asia Afrika – Ahmad Yani",
    "ARTERIAL",
    [
      "Asia Afrika",
      "Ahmad Yani"
    ],
    [
      [
        -14,
        -5
      ],
      [
        -7,
        -7
      ],
      [
        -5,
        -7
      ],
      [
        -3,
        -7
      ],
      [
        0,
        -7
      ],
      [
        3,
        -7
      ],
      [
        6,
        -8
      ],
      [
        8,
        -10
      ],
      [
        12,
        -12
      ]
    ],
    "W",
    null
  ],
  [
    "R05",
    "Gatot Subroto",
    "ARTERIAL",
    [
      "Gatot Subroto"
    ],
    [
      [
        0,
        -7
      ],
      [
        3,
        -5
      ],
      [
        6,
        -4
      ],
      [
        9,
        -2
      ],
      [
        12,
        0
      ]
    ],
    null,
    null
  ],
  [
    "R06",
    "Kopo / Wahid Hasyim",
    "COLLECTOR",
    [],
    [
      [
        -7,
        -7
      ],
      [
        -7,
        -2
      ],
      [
        -8,
        1
      ],
      [
        -7,
        4
      ],
      [
        -7,
        6
      ]
    ],
    null,
    "S"
  ],
  [
    "R07",
    "Mohammad Toha",
    "ARTERIAL",
    [
      "Mohammad Toha"
    ],
    [
      [
        -3,
        -7
      ],
      [
        -3,
        -2
      ],
      [
        -3,
        0
      ],
      [
        -2,
        2
      ],
      [
        -1,
        4
      ],
      [
        -1,
        7
      ]
    ],
    null,
    "S"
  ],
  [
    "R08",
    "Buah Batu – Terusan Buah Batu",
    "ARTERIAL",
    [
      "Jalan Buah Batu"
    ],
    [
      [
        3,
        -2
      ],
      [
        2,
        -1
      ],
      [
        3,
        0
      ],
      [
        4,
        1
      ],
      [
        5,
        2
      ],
      [
        6,
        4
      ],
      [
        6,
        7
      ]
    ],
    null,
    "S"
  ],
  [
    "R09",
    "Setiabudi – Sukajadi – Pasirkaliki",
    "ARTERIAL",
    [],
    [
      [
        -8,
        -27
      ],
      [
        -8,
        -22
      ],
      [
        -7,
        -18
      ],
      [
        -6,
        -14
      ],
      [
        -5,
        -11
      ],
      [
        -5,
        -7
      ]
    ],
    "N",
    null
  ],
  [
    "R10",
    "Dago / Ir. H. Juanda",
    "COLLECTOR",
    [],
    [
      [
        2,
        -29
      ],
      [
        2,
        -26
      ],
      [
        0,
        -20
      ],
      [
        0,
        -16
      ],
      [
        0,
        -11
      ],
      [
        0,
        -7
      ]
    ],
    "N",
    null
  ],
  [
    "R11",
    "Ibrahim Adjie / Kiaracondong",
    "COLLECTOR",
    [],
    [
      [
        8,
        -13
      ],
      [
        7,
        -9
      ],
      [
        8,
        -5
      ],
      [
        8,
        0
      ]
    ],
    null,
    null
  ],
  [
    "R12",
    "Gedebage",
    "ARTERIAL",
    [],
    [
      [
        20,
        -11
      ],
      [
        20,
        -6
      ],
      [
        20,
        -2
      ],
      [
        20,
        5
      ],
      [
        21,
        7
      ]
    ],
    null,
    "S"
  ],
  [
    "R13",
    "Rajawali – Nurtanio – Abdul Rahman Saleh – Pajajaran",
    "ARTERIAL",
    [],
    [
      [
        -15,
        -14
      ],
      [
        -11,
        -13
      ],
      [
        -6,
        -14
      ]
    ],
    "W",
    null
  ],
  [
    "R14",
    "Pasir Salam – Sukaati",
    "CORE_ACCESS_REAL",
    [
      "Jalan Pasir Salam",
      "Jalan Sukaati"
    ],
    [
      [
        1,
        0
      ],
      [
        1,
        1
      ],
      [
        1,
        2
      ],
      [
        1,
        4
      ],
      [
        2,
        5
      ]
    ],
    null,
    null
  ]
];
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),"utf8"));const g=read("./world-atlas-citywide-v3.json"),h=read("./world-atlas-v3-2-hydrology.json"),osm=read("./world-road-network-reference.json"),r=build(g,h,defs,osm);r.qa=validate(g,h,r);console.log(r.qa,runTests(g,h,r));const text=JSON.stringify(r,null,2)+"\n",url=new URL("./world-atlas-main-roads-v1.json",import.meta.url);if(process.argv.includes("--write"))writeFileSync(url,text);else if(readFileSync(url,"utf8").replace(/\r\n/g,"\n")!==text)throw Error("stale road artifact");
