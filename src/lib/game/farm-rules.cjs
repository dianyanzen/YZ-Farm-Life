/** Shared crop rules: canonical coordinates, no navigation, authentication or persistence. */
/** @typedef {{x:number,y:number,stage:number,watered:boolean,harvests?:number}} FarmPlot */
/** @typedef {{x:number,y:number}} FarmTile */
/** @typedef {"hoe"|"seed"|"water"|"harvest"} FarmCommand */
const FARM_MAX_HARVESTS=4;
/** @param {number} day @returns {"cerah"|"berawan"|"hujan"} */
function farmWeather(day){
  return /** @type {const} */ (["cerah","cerah","berawan","cerah","hujan","cerah","berawan"])[(day-1)%7]??"cerah";
}
/** @param {FarmPlot[]} plots @param {number} day @param {boolean} irrigation */
function advanceCropDay(plots,day,irrigation){
  return plots.map(p=>({...p,stage:p.watered&&p.stage>=0?Math.min(3,p.stage+1):p.stage,
    watered:p.stage>=0&&(farmWeather(day)==="hujan"||irrigation)}));
}
/** @param {FarmPlot[]} plots */
function waterFarmPlots(plots){
  return plots.map(p=>p.stage>=0&&!p.watered?{...p,watered:true}:p);
}
/** @param {FarmPlot[]} plots @param {number} seeds @param {boolean} irrigation @param {FarmTile} at @param {FarmCommand} tool */
function farmMutation(plots,seeds,irrigation,at,tool){
  const p=plots.find(p=>p.x===at.x&&p.y===at.y);
  /** @param {string} message */
  const deny=message=>({changed:false,plots,seeds,harvestDelta:0,message});
  /** @param {FarmPlot[]} next @param {string} message @param {number} nextSeeds @param {number} harvestDelta */
  const accept=(next,message,nextSeeds=seeds,harvestDelta=0)=>({changed:true,plots:next,seeds:nextSeeds,harvestDelta,message});
  if(tool==="hoe"){
    if(p)return deny("Petak ini sudah siap atau sudah ditanami.");
    return accept([...plots,{...at,stage:-1,watered:false}],"Tanah dicangkul. Sekarang tanam bibit timun!");
  }
  if(tool==="seed"){
    if(!p||p.stage!==-1)return deny("Cangkul petak kosong terlebih dahulu.");
    if(seeds<1)return deny("Bibit habis. Temui Ayu di lapak benih Pasar Warga untuk membeli bibit.");
    return accept(plots.map(q=>q===p?{...q,stage:0,watered:irrigation}:q),irrigation?"Bibit timun ditanam dan dialiri air.":"Bibit timun ditanam. Siram dan istirahat agar tumbuh.",seeds-1);
  }
  if(tool==="water"){
    if(!p||p.stage<0)return deny("Belum ada tanaman yang bisa disiram.");
    if(p.watered)return deny("Tanaman sudah disiram hari ini.");
    return accept(plots.map(q=>q===p?{...q,watered:true}:q),"Tanaman disiram! Pertumbuhan terjadi setelah tidur.");
  }
  if(!p||p.stage<3)return deny("Timun belum siap dipanen.");
  const cycles=(p.harvests??0)+1,exhausted=cycles>=FARM_MAX_HARVESTS;
  return accept(exhausted?plots.filter(q=>q!==p):plots.map(q=>q===p?{...q,stage:1,watered:p.watered||irrigation,harvests:cycles}:q),
    exhausted?"Panen berhasil! +1 timun. Tanaman sudah selesai masa produktifnya; petak bisa dicangkul lagi.":"Panen berhasil! +1 timun. Tanaman tetap hidup dan bisa dipanen lagi setelah dirawat.",seeds,1);
}
module.exports={FARM_MAX_HARVESTS,farmWeather,advanceCropDay,waterFarmPlots,farmMutation};
