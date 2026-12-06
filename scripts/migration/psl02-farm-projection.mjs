// Candidate-only visual coordinate projection. Canonical v1 saves remain unchanged.
// Row-major mapping within each rectangle, in declared rectangle order.
// This is NOT a player-position, NPC, portal or save-schema migration.
export function makeFarmProjection(legacyRect,hdRects) {
 const cells=rects=>{const out=[],seen=new Set();for(const rect of rects){if(!Array.isArray(rect)||rect.length!==4||!rect.every(Number.isSafeInteger)||rect[0]<0||rect[1]<0||rect[2]<1||rect[3]<1||rect[2]*rect[3]>48)throw Error("Invalid farm rectangle");const [x,y,w,h]=rect;for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){const p={x:x+dx,y:y+dy},k=p.x+","+p.y;if(seen.has(k))throw Error("Overlapping farm rectangles");seen.add(k);out.push(p);}}return out;};
 const old=cells([legacyRect]),next=cells(hdRects);
 if(old.length!==48||next.length!==48)throw Error("Expected 48 distinct farm plots in each layout");
 const key=p=>{if(!p||!Number.isSafeInteger(p.x)||!Number.isSafeInteger(p.y))throw Error("Invalid plot coordinate");return p.x+","+p.y;};
 const forward=new Map(old.map((p,i)=>[key(p),next[i]])),reverse=new Map(next.map((p,i)=>[key(p),old[i]]));
 const lookup=(map,p)=>{const v=map.get(key(p));if(!v)throw Error("Plot coordinate outside mapped farm");return {...v};};
 const project=(plots,map)=>{if(!Array.isArray(plots)||plots.length>48)throw Error("Invalid plot array");const seen=new Set();return plots.map(p=>{const k=key(p);if(seen.has(k))throw Error("Duplicate plot coordinate");seen.add(k);return {...p,...lookup(map,p)};});};
 return {toHd:p=>lookup(forward,p),toLegacy:p=>lookup(reverse,p),projectPlots:plots=>project(plots,forward),restorePlots:plots=>project(plots,reverse)};
}

export const PSL02_LEGACY_FARM_RECT = Object.freeze([3,8,8,6]);
export const PSL02_HD_FARM_RECTS = Object.freeze([Object.freeze([2,8,8,3]),Object.freeze([2,12,6,4])]);
export const psl02FarmProjection = makeFarmProjection(PSL02_LEGACY_FARM_RECT,PSL02_HD_FARM_RECTS);
