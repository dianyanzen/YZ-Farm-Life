import type { FarmTool } from "./model";

const tools = ["hoe","seed","water","harvest"] as const;
export const farmEffectAssets:Record<string,string> = Object.fromEntries(
  tools.flatMap(tool=>[0,1,2,3].map(frame=>[`${tool}-${frame}`,`effects/farm/${tool}-${frame}.svg`])),
);
export function farmEffectKey(tool:FarmTool,frame:number):string|null{
  const key=`${tool}-${frame}`;
  return Number.isInteger(frame)&&frame>=0&&frame<4&&farmEffectAssets[key]?key:null;
}
