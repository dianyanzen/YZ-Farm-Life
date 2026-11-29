import type { Direction } from "./model";
import { a01RuntimeQaEnabled } from "./a01-runtime-qa";

// Independent, owner-specific NPC motion frames; local QA only until approved.
const actors = ["A03", "A04", "C01", "C07", "C08"] as const;
const directions = ["down", "left", "right", "up"] as const;
function enabled() {
  if (!a01RuntimeQaEnabled()) return false;
  try { return process.env.NEXT_PUBLIC_YZ_NPC_ATOMIC_QA === "1"; }
  catch (error) { if (error instanceof ReferenceError) return false; throw error; }
}
function key(id: string, dir: Direction, frame: number) {
  return `qa-npc-${id.toLowerCase()}-basic-${dir}-${frame}`;
}
export function npcAtomicQaAssets(): Record<string,string> {
  const assets: Record<string,string> = {};
  if (!enabled()) return assets;
  for (const id of actors) for (const dir of directions) for (let frame=0;frame<3;frame++) {
    const asset = key(id,dir,frame);
    assets[asset] = "/api/game/a01-runtime-qa/" + asset.slice(3);
  }
  return assets;
}
export function npcAtomicQaFrame(id: string, dir: Direction, frame: number, loaded: (key: string)=>boolean): string | undefined {
  if (!enabled() || !actors.some(actor=>actor===id) || !directions.some(direction=>direction===dir)
      || !Number.isInteger(frame) || frame<0 || frame>2) return undefined;
  // Never mix old/new silhouettes mid-stride: require the entire owner pack.
  for (const direction of directions) for(let i=0;i<3;i++) if(!loaded(key(id,direction,i))) return undefined;
  return key(id,dir,frame);
}
