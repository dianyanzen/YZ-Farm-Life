import {npcHere, warungCounterStaffed, type GameState, type HdPosition, type Direction} from "./model";

export const fieldActors = ["C08","C01","A03","C07"] as const;
export type FieldActor = typeof fieldActors[number];
const axes:Record<Direction,[number,number]>={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};

// Map the shared schedule onto dry, reachable frontage tiles in the HD scene.
// The counter has its own torso layer. The table and benches are solid objects.
function landing(id:FieldActor,x:number,y:number):[number,number] {
  if(y===10)return [x+15,11];
  if(id==="A03")return y===7?[32,10]:y===8?[31,10]:[30,10];
  if(id==="C07")return x===18?[34,12]:y===8?[35,12]:[35,11];
  if(id==="C01")return x===18?[32,7]:y===6?[32,8]:y===7?[32,9]:y===8?[31,9]:[31,10];
  if(y===5)return [x===20?34:35,7];
  if(y===6)return [x+16,8];
  if(x===18)return [34,9];
  return [36,y+1];
}
export function hdResidents(game:GameState){
  if(game.location!=="field")return [];
  return npcHere(game).flatMap(n=>{
    const id=n.id;
    if(id==="A04" || (id==="C08" && warungCounterStaffed(game.minutes)))return [];
    const [x,y]=landing(id,n.x,n.y);
    return [{id,x,y,dir:n.id==="C01"&&n.x===18?"up" as const:n.idleFacing??"down" as const}];
  });
}
export function facingResident(game:GameState,pos:HdPosition){
  const [dx,dy]=axes[pos.dir];
  return hdResidents(game).find(n=>n.x===Math.round(pos.x)+dx&&n.y===Math.round(pos.y)+dy);
}
