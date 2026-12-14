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
  shedWallShelf: [0,176,59,57,21,119,40],
  homeFloor: [210, 1254, 1254, 0, 0, 1254, 1254],
  homeWall: [211, 2172, 724, 11, 16, 2162, 707],
  homeCurtains: [221, 1536, 1024, 304, 169, 1230, 884],
  homeMat: [222, 1774, 887, 174, 237, 1597, 672],
  homeShelf: [223, 1536, 1024, 212, 193, 1326, 859],
  homeBench: [224, 1536, 1024, 238, 237, 1318, 858],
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
  shedVent: [255, 1536, 1024, 274, 53, 1259, 984],
  shedDoormat: [258, 1536, 1024, 147, 224, 1390, 868],
};

function paint(item: InteriorObject, minutes: number) {
  const {key,x,y,width,height}=item;
  const image=art[key];
  const opacity=interiorOpacity(item,minutes);
  if(!image) return <image key={key} data-room-key={key} href={"/game/assets/"+yanzenInteriorAssets[key]}
    x={x} y={y} width={width} height={height} opacity={opacity} preserveAspectRatio="xMidYMax meet" />;
  const [id,w,h,left,top,right,bottom]=image;
  const base=key.endsWith("Wall") || key.endsWith("Floor");
  const scale=base ? width/(right-left) : Math.min(width/(right-left),height/(bottom-top));
  const centerY=key.endsWith("Floor") || item.layer==="floor" || item.layer==="architecture" && !base;
  return <image key={key} data-room-key={key} href={id?"/game/hd-rooms/INT-"+id+".png":"/game/assets/"+yanzenInteriorAssets[key]}
    x={x+width/2-(left+right)*scale/2} y={centerY?y+height/2-(top+bottom)*scale/2:y+height-bottom*scale}
    width={scale*w} height={scale*h} opacity={opacity}/>;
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
  // The bed owns column 9 only. Keep its edge clear of a player standing in column 10.
  const draw=(item:InteriorObject)=>paint(item.key==="homeBed"
    ? {...item,x:177,y:108,width:26,height:52}
    : item,game.minutes);
  const click=(event:MouseEvent<SVGSVGElement>)=>{
    const ctm=event.currentTarget.getScreenCTM();
    if(!ctm)return;
    const world=new DOMPoint(event.clientX,event.clientY).matrixTransform(ctm.inverse());
    const key=(event.target as Element).getAttribute("data-room-key");
    if(key==="homeBed"||key==="shedRack"||key==="shedHoe"||key==="shedSickle"||key==="shedShovel")return onTile(9,7);
    if(key===room+"Doormat"|| (Math.abs(world.x-250)<17 && world.y>=267 && world.y<290))return onTile(12,13);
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
    viewBox={room==="home"?"144 55 212 241":"144 89 212 207"} onClick={click} onErrorCapture={()=>setFailed(true)}>
    {draw({key:room+"Floor",x:160,y:120,width:180,height:160,depth:0,layer:"floor",tiles:[]})}
    {pieces.filter(p=>p.layer==="architecture" || p.layer==="floor").map(draw)}
    {room==="home" && draw({key:"homeCurtains",x:226,y:90,width:44,height:34,depth:0,layer:"architecture",tiles:[]})}
    {furniture.filter(p=>p.depth<=y+2).map(draw)}
    <g data-room-player="" data-x={game.player.x} data-y={game.player.y} data-frame={pose.url} pointerEvents="none">
      <ellipse cx={x} cy={y} rx={7} ry={2.8} fill="#351c13" opacity=".29"/>
      <image href={pose.url} x={x-256*scale} y={y-448*scale} width={512*scale} height={512*scale}/>
    </g>
    {furniture.filter(p=>p.depth>y+2).map(draw)}
    {pieces.filter(p=>p.layer==="foreground").map(draw)}
    <rect x="150" y="120" width="200" height="170" fill="#302042" opacity={night*.23} pointerEvents="none"/>
  </svg>;
}
