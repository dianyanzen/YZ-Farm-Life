// Canonical v1 farm identities and display-space bindings. No save mutation.
/** @typedef {{x:number,y:number}} Tile */
/** @typedef {Tile & {stage:number,watered:boolean,harvests?:number}} Plot */
/** @typedef {readonly [number,number,number,number]} Rect */
/** @typedef {"legacy"|"hd"} Layout */
/** @param {Rect} rect @param {readonly Rect[]} rects */
export function makeFarmProjection(rect,rects) {
  /** @param {readonly Rect[]} boxes */
  function cells(boxes) {
    /** @type {Tile[]} */
    const result=[];
    const seen=new Set();
    for(const box of boxes){
      if(!Array.isArray(box)||box.length!==4||!box.every(Number.isSafeInteger)||box[0]<0||box[1]<0||box[2]<1||box[3]<1||box[2]*box[3]>48)throw Error("Invalid farm rectangle");
      const [x,y,w,h]=box;
      for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
        const p={x:x+dx,y:y+dy},k=key(p);
        if(seen.has(k))throw Error("Overlapping farm rectangles");
        seen.add(k);result.push(p);
      }
    }
    return result;
  }
  /** @param {Tile} p */
  function key(p){
    if(!p||!Number.isSafeInteger(p.x)||!Number.isSafeInteger(p.y))throw Error("Invalid plot coordinate");
    return p.x+","+p.y;
  }
  const legacy=cells([rect]),hd=cells(rects);
  if(legacy.length!==48||hd.length!==48)throw Error("Expected 48 distinct farm plots in each layout");
  const forward=new Map(legacy.map((p,i)=>[key(p),hd[i]])),reverse=new Map(hd.map((p,i)=>[key(p),legacy[i]]));
  /** @param {Map<string,Tile>} map @param {Tile} p */
  function lookup(map,p){const v=map.get(key(p));if(!v)throw Error("Plot coordinate outside mapped farm");return {...v};}
  /** @template {Tile} T @param {readonly T[]} plots @param {Map<string,Tile>} map */
  function project(plots,map){
    if(!Array.isArray(plots)||plots.length>48)throw Error("Invalid plot array");
    const seen=new Set();
    return plots.map(p=>{const k=key(p);if(seen.has(k))throw Error("Duplicate plot coordinate");seen.add(k);return {...p,...lookup(map,p)};});
  }
  return {
    /** @param {Tile} p */ toHd:p=>lookup(forward,p),
    /** @param {Tile} p */ toLegacy:p=>lookup(reverse,p),
    /** @template {Tile} T @param {readonly T[]} plots */ projectPlots:plots=>project(plots,forward),
    /** @template {Tile} T @param {readonly T[]} plots */ restorePlots:plots=>project(plots,reverse),
    /** @param {Layout} layout */ tiles:layout=>{
      if(layout!=="legacy"&&layout!=="hd")throw Error("Unknown farm layout");
      return (layout==="legacy"?legacy:hd).map(p=>({...p}));
    }
  };
}
/** @type {Rect} */
export const PSL02_LEGACY_FARM_RECT=Object.freeze([3,8,8,6]);
/** @type {readonly Rect[]} */
export const PSL02_HD_FARM_RECTS=Object.freeze([Object.freeze(/** @type {[number,number,number,number]} */ ([2,8,8,3])),Object.freeze(/** @type {[number,number,number,number]} */ ([2,12,6,4]))]);
export const psl02FarmProjection=makeFarmProjection(PSL02_LEGACY_FARM_RECT,PSL02_HD_FARM_RECTS);

/** Render slots preserve canonical order and crop identity, including empty plots.
 * @param {readonly Plot[]} plots @param {Layout} layout
 */
export function farmRenderCells(plots,layout="legacy"){
  const lookup=new Map(plots.map(p=>[p.x+","+p.y,p]));
  const canonical=psl02FarmProjection.tiles("legacy"),display=psl02FarmProjection.tiles(layout);
  return canonical.map((p,index)=>({
    index,x:display[index].x,y:display[index].y,canonicalX:p.x,canonicalY:p.y,
    plot:lookup.get(p.x+","+p.y)
  }));
}
/** Resolve a farm-only display selection to its canonical plot identity.
 * This is NOT a movement or action authorization; consumers must validate reachability and facing.
 * @param {string} location @param {Layout} layout @param {Tile} tile
 * @returns {Tile|null}
 */
export function resolveFarmTile(location,layout,tile){
  if(location!=="field"||!tile||!Number.isSafeInteger(tile.x)||!Number.isSafeInteger(tile.y))return null;
  if(layout!=="legacy"&&layout!=="hd")return null;
  if(layout==="legacy")return tile.x>=3&&tile.x<=10&&tile.y>=8&&tile.y<=13?{x:tile.x,y:tile.y}:null;
  try{return psl02FarmProjection.toLegacy(tile);}catch{return null;}
}
