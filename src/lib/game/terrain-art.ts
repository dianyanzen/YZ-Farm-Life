import type { OutdoorLocation } from "./model";

/** One independently drawn material per physical surface or road path. */
export const terrainAssets: Record<string,string> = {
  "terrain-ground-field": "terrain/field/grass-surface.svg",
  "terrain-road-field-0": "terrain/field/road-0.svg",
  "terrain-road-field-1": "terrain/field/road-1.svg",
  "terrain-road-field-2": "terrain/field/road-2.svg",
  "terrain-road-field-3": "terrain/field/road-3.svg",
  "terrain-road-field-4": "terrain/field/road-4.svg",
  "terrain-ground-gang": "terrain/gang/grass-surface.svg",
  "terrain-road-gang-0": "terrain/gang/road-0.svg",
  "terrain-road-gang-1": "terrain/gang/road-1.svg",
  "terrain-road-gang-2": "terrain/gang/road-2.svg",
  "terrain-road-gang-3": "terrain/gang/road-3.svg",
  "terrain-road-gang-4": "terrain/gang/road-4.svg",
  "terrain-road-gang-5": "terrain/gang/road-5.svg",
  "terrain-road-gang-6": "terrain/gang/road-6.svg",
  "terrain-road-gang-7": "terrain/gang/road-7.svg",
  "terrain-ground-pasar": "terrain/pasar/grass-surface.svg",
  "terrain-road-pasar-0": "terrain/pasar/road-0.svg",
  "terrain-road-pasar-1": "terrain/pasar/road-1.svg",
  "terrain-road-pasar-2": "terrain/pasar/road-2.svg",
  "terrain-ground-sungai": "terrain/sungai/grass-surface.svg",
  "terrain-road-sungai-0": "terrain/sungai/road-0.svg",
  "terrain-road-sungai-1": "terrain/sungai/road-1.svg",
  "terrain-road-sungai-2": "terrain/sungai/road-2.svg",
  "terrain-road-sungai-3": "terrain/sungai/road-3.svg",
  "terrain-road-sungai-4": "terrain/sungai/road-4.svg",
  "terrain-road-sungai-5": "terrain/sungai/road-5.svg",
  "terrain-field-soil": "terrain/field/garden-soil-surface.svg",
  "terrain-field-fence-west": "terrain/field/fence-west.svg",
  "terrain-field-fence-east": "terrain/field/fence-east.svg"
};
export const groundArtKey=(location:OutdoorLocation)=>"terrain-ground-"+location;
export const roadArtKey=(location:OutdoorLocation,index:number)=>"terrain-road-"+location+"-"+index;
