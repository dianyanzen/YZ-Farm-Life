"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { GameState } from "@/lib/game/model";
import { interiorOpacity, yanzenInteriorAssets, yanzenInteriorLayout, type InteriorObject } from "@/lib/game/yanzen-interior-art";
import "./hd-room.css";

type Room = "home" | "shed";
type Props = { game: GameState; running?: boolean; onTile: (x: number, y: number) => void };

// Full source canvas and exclusive alpha bounds from the Project Lab master manifest.
// Use these to place the complete PNG at its foot anchor without sampling a subregion.
const art: Record<string, [number,number,number,number,number,number,number]> = {
  homeBed: [0,160,320,29,58,131,255],
  homeWindow: [0,160,107,44,19,116,88],
  homeTable: [0,224,149,42,38,181,116],
  homeCabinet: [0,192,288,21,43,171,243],
  shedRack: [0,224,205,42,24,181,173],
  shedWorkbench: [0,224,149,50,34,174,115],

  homeFloor: [210, 1254, 1254, 0, 0, 1254, 1254],
  homeWall: [211, 2172, 724, 11, 16, 2162, 707],
  homeCurtains: [221, 1536, 1024, 304, 169, 1230, 884],
  homeMat: [222, 1774, 887, 174, 237, 1597, 672],
  homeShelf: [223, 1536, 1024, 212, 193, 1326, 859],

  homeDoormat: [227, 1536, 1024, 432, 347, 1102, 679],
  homeHillsideFrame: [228, 1536, 1024, 97, 169, 1435, 837],
  homeJournal: [229, 1536, 1024, 407, 202, 1120, 842],
  shedFloor: [233, 1536, 1024, 413, 211, 1121, 840],
  shedWall: [234, 2172, 724, 10, 263, 2162, 456],
  shedFertilizerBase: [242, 1536, 1024, 121, 60, 1411, 964],
  shedFertilizerTop: [243, 1312, 1199, 337, 126, 966, 1031],
  shedHarvestCrate: [244, 1536, 1024, 193, 45, 1321, 984],
  shedBucket: [245, 1312, 1199, 240, 114, 1054, 1095],
  shedBasket: [246, 1536, 1024, 235, 70, 1293, 979],
  shedClayJar: [247, 1312, 1199, 202, 46, 1085, 1173],
  shedRope: [248, 1536, 1024, 202, 98, 1334, 927],
  shedLantern: [249, 1312, 1199, 309, 19, 912, 1164],
  shedToolbox: [250, 1536, 1024, 219, 116, 1310, 932],
  shedShovel: [251, 1024, 1536, 362, 15, 667, 1522],
  shedRake: [252, 1199, 1312, 310, 16, 841, 1302],
  shedTwineBundle: [253, 1536, 1024, 270, 234, 1275, 797],
  shedSupplyCubby: [254, 1144, 1375, 242, 14, 877, 1328],

  shedDoormat: [258, 1536, 1024, 147, 224, 1390, 868],
};

const detailKeys=new Set(["homeBench","homePlant","shedSeedSack","shedPanel","shedWallShelf","shedVent"]);
const attachment:Record<string,string>={
  homeJournal:"homeTable",shedHoe:"shedRack",shedSickle:"shedRack",shedShovel:"shedRack",
  shedTwineBundle:"shedWorkbench",shedToolbox:"shedWorkbench",shedWateringCan:"shedWorkbench",
  shedFertilizerTop:"shedFertilizerBase"
};

// Place the whole image by the visible lower midpoint. Only planar materials span a rectangle.
function paint(item:InteriorObject,minutes:number,fade=false){
  const {key,x,y,width,height}=item;
  const image=art[key];
  const opacity=interiorOpacity(item,minutes)*(fade?.44:1);
  const href=detailKeys.has(key)?"/game/hd-rooms/"+key+".png":
    image?.[0]?"/game/hd-rooms/INT-"+image[0]+".png":"/game/assets/"+yanzenInteriorAssets[key];
  const plane=key.endsWith("Floor") || key.endsWith("Wall") || key==="shedPanel";
  const [w,h,left,top,right,bottom]=image?image.slice(1):[width,height,0,0,width,height];
  const sx=width/(right-left),sy=height/(bottom-top);
  const kx=plane?sx:Math.min(sx,sy),ky=plane?sy:kx;
  const angle=key==="shedDoormat"?18:key==="shedRake"?-13:key==="homeJournal"?20:0;
  const topEdge=y+height-bottom*ky;
  return <image key={key} data-room-key={key} href={href}
    x={x+width/2-(left+right)*kx/2} y={topEdge} width={kx*w} height={ky*h} transform={angle?`rotate(${angle} ${x+width/2} ${y+height/2})`:undefined}
    opacity={opacity} preserveAspectRatio={plane?"none":"xMidYMax meet"}/>;
}

const heading={up:"back",down:"front",left:"left",right:"right"};
const scale=29/331;

function usePose(player:GameState["player"], running:boolean) {
  const {x,y,dir}=player;
  const previous=useRef({x,y});
  const phase=useRef(0);
  const [pose,setPose]=useState({x,y,frame:0,clip:"idle_9"});
  useEffect(()=>{
    const from=previous.current;
    previous.current={x,y};
    const start=performance.now();
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration=!reduced && Math.abs(x-from.x)+Math.abs(y-from.y)===1 ? (running?145:225) : 0;
    const first=phase.current;
    const advance=duration*(running?16:12)/1000;
    phase.current=(first+advance)%8;
    let timer=0;
    const draw=()=>{
      const elapsed=performance.now()-start;
      const t=duration?Math.min(1,elapsed/duration):1;
      const clip=t===1?"idle_9":running?"running":"walking";
      const frame=t===1?(reduced?0:Math.floor((elapsed-duration)/125)%4):
        Math.floor(first+t*advance)%8;
      setPose({x:from.x+(x-from.x)*t,y:from.y+(y-from.y)*t,frame,clip});
      if(!reduced)timer=window.setTimeout(draw,t===1?125:16);
    };
    draw();
    return ()=>window.clearTimeout(timer);
  },[x,y,running]);
  return {...pose,url:"/game/hd-psl02/assets/frames/A01-"+pose.clip+"-"+heading[dir]+"-"+String(pose.frame).padStart(2,"0")+".png"};
}

export default function HdRoom({game,onTile,running=false}:Props) {
  if(game.location!=="home" && game.location!=="shed")return null;
  return <RoomScene key={game.location} game={game} onTile={onTile} running={running} room={game.location}/>;
}

function RoomScene({game,onTile,running=false,room}: Props & {room:Room}) {
  const pose=usePose(game.player,running);
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const x=(pose.x+.5)*20, y=(pose.y+1)*20-2;
  const pieces=yanzenInteriorLayout[room];
  const furniture=pieces.filter(p=>p.layer==="furniture").sort((a,b)=>a.depth-b.depth);
  const draw=(item:InteriorObject)=>{
    const base=pieces.find(p=>p.key===attachment[item.key])??item;
    const behind=base.layer==="furniture" && y+2<base.depth && y>=base.y &&
      x>=base.x-4 && x<=base.x+base.width+4;
    return paint(item,game.minutes,behind);
  };
  const click=(event:MouseEvent<SVGSVGElement>)=>{
    const ctm=event.currentTarget.getScreenCTM();
    if(!ctm)return;
    const world=new DOMPoint(event.clientX,event.clientY).matrixTransform(ctm.inverse());
    // SVG image hit tests include transparent margins. Resolve taps in world space instead.
    const hit=pieces.find(item=>item.tiles.length>0 && world.x>=item.x && world.x<item.x+item.width &&
      world.y>=item.y && world.y<item.y+item.height);
    if(hit && ["homeBed","homeTable","homeCabinet","shedRack"].includes(hit.key)){
      if(hit.key==="shedRack" || hit.key==="homeBed")return onTile(9,7);
      const [tx,ty]=hit.tiles.find(([x,y])=>x===Math.floor(world.x/20) && y===Math.floor(world.y/20)) ?? hit.tiles[0];
      return onTile(tx,ty);
    }
    if(Math.abs(world.x-250)<17 && world.y>=263 && world.y<292)return onTile(12,13);
    const tx=Math.floor(world.x/20),ty=Math.floor(world.y/20);
    if(tx>=8&&tx<=16&&ty>=6&&ty<=13)onTile(tx,ty);
  };
  const night=Math.min(1,Math.max(0,(game.minutes-1020)/60));
  if(failed)return <div className="yzg-loading"><div className="yzg-loading-copy yzg-hd-recovery" role="alert">
    <strong>Ruangan belum berhasil dimuat.</strong>
    <button type="button" onClick={()=>{setAttempt(a=>a+1);setFailed(false)}}>Coba lagi</button>
  </div></div>;
  return <svg key={attempt} data-hd-room={room} className="yzg-hd-room" role="img"
    aria-label={room==="home"?"Rumah Yanzen. Ketuk kasur untuk tidur.":"Gudang Yanzen. Ketuk rak untuk mengatur alat."}
    viewBox="143 55 214 244" onClick={click} onErrorCapture={()=>setFailed(true)}>
    <defs>
      <linearGradient id="room-edge" x2="0" y2="1">
        <stop stopColor="#36160c" stopOpacity=".43"/>
        <stop offset=".14" stopColor="#56270f" stopOpacity=".07"/>
        <stop offset=".7" stopColor="#ffda82" stopOpacity=".04"/>
        <stop offset="1" stopColor="#451c09" stopOpacity=".18"/>
      </linearGradient>
      <radialGradient id="room-halo"><stop stopColor="#ffdf91" stopOpacity=".78"/><stop offset="1" stopColor="#ffb042" stopOpacity="0"/></radialGradient>
    </defs>
    <rect x="150" y="62" width="200" height="230" fill="#492b1a"/>
    {draw({key:room+"Floor",x:160,y:120,width:180,height:160,depth:0,layer:"floor",tiles:[]})}
    {room==="shed" && draw({key:"shedPanel",x:160,y:77,width:180,height:43,depth:0,layer:"architecture",tiles:[]})}
    {pieces.filter(p=>p.layer==="architecture").map(draw)}
    {room==="home" && draw({key:"homeCurtains",x:223,y:70,width:54,height:42,depth:0,layer:"architecture",tiles:[]})}
    <path d="M150 62h200v4H150zM150 278h10v2h-10zM340 278h10v2h-10z" fill="#5d321a" pointerEvents="none"/>
    <path d="M151 66h198M160 120h180" stroke="#ebb772" strokeWidth=".8" pointerEvents="none"/>
    <rect x="160" y="120" width="180" height="160" fill="url(#room-edge)" pointerEvents="none"/>
    {pieces.filter(p=>p.layer==="floor").map(draw)}
    {furniture.filter(p=>p.tiles.length).map(p=><ellipse key={p.key+"Shadow"} cx={p.x+p.width/2+1} cy={p.depth-1}
      rx={p.width*.48} ry={Math.min(3.2,p.width*.10)} fill="#2b120b" opacity=".33" pointerEvents="none"/>)}
    {furniture.filter(p=>p.depth<=y+2).map(draw)}
    <g data-room-player="" data-x={game.player.x} data-y={game.player.y} data-frame={pose.url} pointerEvents="none">
      <ellipse cx={x} cy={y} rx={7} ry={2.8} fill="#351c13" opacity=".29"/>
      <image href={pose.url} x={x-256*scale} y={y-448*scale} width={512*scale} height={512*scale}/>
    </g>
    {furniture.filter(p=>p.depth>y+2).map(draw)}
    {pieces.filter(p=>p.layer==="foreground").map(draw)}
    <rect x="150" y="62" width="200" height="230" fill="#231933" opacity={night*.36} pointerEvents="none"/>
    <ellipse cx={room==="home"?212:170} cy={room==="home"?88:96} rx="48" ry="55" fill="url(#room-halo)" opacity={.08+night*.75} pointerEvents="none"/>
  </svg>;
}
