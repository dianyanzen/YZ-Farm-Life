"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const repo = path.resolve(__dirname, "../..");
const lab = path.join(repo, "experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree-v3-1");
const html = fs.readFileSync(path.join(lab, "compare.html"), "utf8");
const jsPath = path.join(lab, "compare.js");
const js = fs.readFileSync(jsPath, "utf8");
const ids = ["primary", "secondary", "quality", "display-mode", "lod-variant", "lod-stats", "game-preview-image", "game-camera-readout", "angle", "angle-label", "primary-title", "primary-readout", "primary-image", "secondary-card", "secondary-title", "secondary-readout", "secondary-image", "mode-note", "advanced-status", "previous", "next", "save-review", "save-status", "review-note"];
class Element {
  constructor(id) { this.id=id; this.value=""; this.textContent=""; this.src=""; this.alt=""; this.max=""; this.listeners={}; this.classes=new Set(); this.classList={toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name)}; }
  addEventListener(name, fn) { this.listeners[name]=fn; }
  fire(name) { this.listeners[name]?.(); }
  removeAttribute(name) { this[name]=""; }
}
const els=Object.fromEntries(ids.map(id=>[id,new Element(id)]));
els.primary.value="v31"; els.secondary.value="original"; els.quality.value="runtime"; els["display-mode"].value="render"; els["lod-variant"].value="master"; els.angle.value="0";
const radios=["pending","accept","reject"].map(value=>({value,checked:value==="pending"}));
const storage=new Map();
const context={
  document:{getElementById:id=>els[id],querySelector:s=>s.includes(":checked")?radios.find(r=>r.checked):radios.find(r=>s.includes(`value="${r.value}"`))},
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},console,Date
};
vm.runInNewContext(js,context,{filename:jsPath});
function exists(img) { assert.ok(img.src,`missing image path for ${img.alt}`); assert.ok(fs.existsSync(path.resolve(lab,img.src)),`missing local image ${img.src}`); }
assert.equal(els.angle.max,"7");
assert.match(els["primary-image"].src,/renders\/runtime-hd-final\/banana-tree-v3-1-final-angle-000\.png$/); exists(els["primary-image"]);
assert.equal(els["game-preview-image"].src,els["primary-image"].src); exists(els["game-preview-image"]); assert.match(els["game-camera-readout"].textContent,/900x600 logical view.*36\.18 logical pixels/);
assert.ok(fs.existsSync(path.join(lab,"qa/game-camera/legacy-pohon-pisang.png"))); assert.ok(fs.existsSync(path.join(lab,"qa/game-camera/player-stage1-frame-001.png")));
els.next.fire("click"); assert.equal(els["angle-label"].textContent,"045 deg"); exists(els["primary-image"]);
els.quality.value="preview"; els.quality.fire("change"); els.next.fire("click");
assert.equal(els.angle.max,"35"); assert.equal(els["angle-label"].textContent,"010 deg");
assert.match(els["primary-image"].src,/preview-10deg-final\/banana-tree-v3-1-final-angle-010\.png$/); exists(els["primary-image"]);
els["lod-variant"].value="lod0"; els["lod-variant"].fire("change");
assert.match(els["primary-image"].src,/optimization\/renders\/36-lod0\/lod0-angle-000\.png$/); assert.match(els["lod-stats"].textContent,/15,290 BLEND triangles; 15,147 imported GLB triangles/); exists(els["primary-image"]);
els.quality.value="runtime"; els.quality.fire("change"); assert.match(els["primary-image"].src,/optimization\/renders\/runtime-lod0\/lod0-angle-000\.png$/); exists(els["primary-image"]);
els["display-mode"].value="wireframe"; els["display-mode"].fire("change"); assert.equal(els["primary-image"].src,"");
els["lod-variant"].value="master"; els["lod-variant"].fire("change"); assert.match(els["primary-image"].src,/qa\/wireframe\/banana-tree-v3-1-wireframe-angle-000\.png$/); exists(els["primary-image"]);
els["display-mode"].value="render"; els["display-mode"].fire("change"); els.quality.value="master4k"; els.quality.fire("change"); assert.match(els["primary-image"].src,/master-4k-final\/banana-tree-v3-1-final-angle-000\.png$/); exists(els["primary-image"]);
els["display-mode"].value="source"; els["display-mode"].fire("change"); assert.match(els["primary-image"].src,/source\/banana-01\.png$/); exists(els["primary-image"]);
els["display-mode"].value="render"; els["display-mode"].fire("change"); els.quality.value="runtime"; els.quality.fire("change");
els.primary.value="v2"; els.primary.fire("change"); assert.match(els["primary-image"].src,/banana-tree-v2-angle-000\.png$/); exists(els["primary-image"]);
els.primary.value="v3"; els.primary.fire("change"); assert.match(els["primary-image"].src,/banana-tree-v3-angle-000\.png$/); exists(els["primary-image"]);
els.secondary.value="v31"; els.secondary.fire("change"); exists(els["secondary-image"]);
els.secondary.value="none"; els.secondary.fire("change"); assert.ok(els["secondary-card"].classes.has("hidden"));
for (const radio of radios) radio.checked = radio.value === "accept"; els["review-note"].value="Reviewed in local tester"; els["save-review"].fire("click");
const saved=JSON.parse(storage.get("yz-banana-tree-v31-review")); assert.equal(saved.decision,"accept"); assert.equal(saved.note,"Reviewed in local tester");
const hrefs=[...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]).filter(h=>!h.startsWith("/")&&!h.includes(":")&&!h.startsWith("#"));
for(const href of hrefs) assert.ok(fs.existsSync(path.resolve(lab,href)),`missing local linked artifact ${href}`);
console.log(JSON.stringify({status:"PASS", tested:["V2/V3/V3.1/source switching","Runtime and 36-view rotation","optimized/LOD geometry selector and measured stats","LOD runtime and 36-view image paths","wireframe evidence path","master 4K path","Phaser 900x600 camera and character-relative scale proxy","primary/secondary comparison","texture source view","local review note","relative Tester links"],checkedRelativeLinks:hrefs.length},null,2));
