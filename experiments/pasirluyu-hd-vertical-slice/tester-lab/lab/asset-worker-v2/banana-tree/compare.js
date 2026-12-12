"use strict";

const anglesHD = [0,45,90,135,180,225,270,315];
const anglesPreview = Array.from({length:36},(_,i)=>i*10);
const source = "../banana-tree-v3/source/banana-01.png";
const candidate = id => ({
  original:{title:"PNG master asli",angles:[0],path:()=>source,fixed:true},
  v2:{title:"Asset Worker V2",angles:anglesHD,path:angle=>`renders/runtime-hd/banana-tree-v2-angle-${String(angle).padStart(3,"0")}.png`},
  v3:{title:"Asset Worker V3",angles:anglesHD,path:angle=>`../banana-tree-v3/v3-skilled/renders/runtime-hd-final/banana-tree-v3-angle-${String(angle).padStart(3,"0")}.png`}
})[id];

const primarySelect=document.getElementById("primary");
const secondarySelect=document.getElementById("secondary");
const qualitySelect=document.getElementById("quality");
const angleSlider=document.getElementById("angle");
const primaryImage=document.getElementById("primary-image");
const secondaryImage=document.getElementById("secondary-image");
let currentAngle=0;

function primaryAngles(){
  if(primarySelect.value==="v3"&&qualitySelect.value==="preview")return anglesPreview;
  return candidate(primarySelect.value).angles;
}
function nearestAngle(angle,list){return list.reduce((best,value)=>Math.abs(value-angle)<Math.abs(best-angle)?value:best,list[0]??0)}
function pathFor(id,angle,main=false){
  if(id==="none")return "";
  if(id==="v3"){
    const view=main&&qualitySelect.value==="preview"?anglesPreview:anglesHD;
    const selected=nearestAngle(angle,view);
    if(view===anglesPreview)return `../banana-tree-v3/v3-skilled/renders/preview-10deg-final/banana-tree-v3-angle-${String(selected).padStart(3,"0")}.png`;
    return candidate("v3").path(selected);
  }
  const item=candidate(id),selected=nearestAngle(angle,item.angles);
  return item.path(selected);
}
function setImage(img,path,label){
  if(!path){img.removeAttribute("src");img.alt="Tidak ada gambar";return}
  img.src=path;img.alt=label;
}
function update(){
  const angles=primaryAngles();
  angleSlider.max=String(Math.max(0,angles.length-1));
  const idx=Math.max(0,Math.min(Number(angleSlider.value),angles.length-1));
  currentAngle=angles[idx]??0;
  angleSlider.value=String(idx);
  const mainId=primarySelect.value;
  const mainAngle=mainId==="original"?0:currentAngle;
  const mainPath=pathFor(mainId,mainAngle,true);
  const mainCandidate=candidate(mainId);
  setImage(primaryImage,mainPath,`${mainCandidate.title}, ${String(mainAngle).padStart(3,"0")} derajat`);
  document.getElementById("primary-title").textContent=mainCandidate.title;
  document.getElementById("primary-readout").textContent=mainId==="original"?"Master statis; sumber asli tidak memiliki sudut rotasi.":`Tampilan ${String(mainAngle).padStart(3,"0")}° · ${mainId==="v3"&&qualitySelect.value==="preview"?"512 px preview":"1024 px Runtime HD"}`;
  const secondaryId=secondarySelect.value;
  const card=document.getElementById("secondary-card");
  card.classList.toggle("hidden",secondaryId==="none");
  if(secondaryId!=="none"){
    const compare=candidate(secondaryId),compareAngle=secondaryId==="original"?0:nearestAngle(currentAngle,compare.angles);
    setImage(secondaryImage,pathFor(secondaryId,compareAngle,false),`${compare.title}, ${String(compareAngle).padStart(3,"0")} derajat`);
    document.getElementById("secondary-title").textContent=compare.title;
    document.getElementById("secondary-readout").textContent=secondaryId==="original"?"Master statis · 0°.":`Sudut terdekat yang tersedia: ${String(compareAngle).padStart(3,"0")}°.`;
  }
  document.getElementById("angle-label").textContent=`${String(currentAngle).padStart(3,"0")}°`;
  document.getElementById("view-mode").value==="runtime"?document.body.classList.add("view-runtime"):document.body.classList.remove("view-runtime");
  document.getElementById("camera-note").textContent=document.getElementById("view-mode").value==="runtime"
    ?"Frame 236 × 212 mengikuti virtual viewport interior di phaser-world.ts. Runtime outdoor memakai zoom responsif pada bidang 2D; frame ini hanya pembanding ukuran, bukan kamera 3D atau tangkapan outdoor."
    :"Render aset 3D memakai kamera orthographic elevasi 25° untuk review Golden Visual Reference. Kamera ini belum diukur sebagai kamera 3D runtime.";
}

angleSlider.addEventListener("input",update);
primarySelect.addEventListener("change",()=>{angleSlider.value="0";update()});
secondarySelect.addEventListener("change",update);
qualitySelect.addEventListener("change",()=>{angleSlider.value="0";update()});
document.getElementById("view-mode").addEventListener("change",update);
document.getElementById("previous").addEventListener("click",()=>{angleSlider.value=String((Number(angleSlider.value)-1+primaryAngles().length)%primaryAngles().length);update()});
document.getElementById("next").addEventListener("click",()=>{angleSlider.value=String((Number(angleSlider.value)+1)%primaryAngles().length);update()});
update();
