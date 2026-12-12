"use strict";

const previewAngles = Array.from({length: 36}, (_, i) => i * 10);
const runtimeAngles = [0, 45, 90, 135, 180, 225, 270, 315];
const sourcePath = "source/banana-01.png";
const defs = {
  original: {title:"PNG master asli", angles:[0]},
  v2: {title:"Asset Worker V2", angles:runtimeAngles},
  v3: {title:"Asset Worker V3", angles:runtimeAngles},
  v31: {title:"Asset Worker V3.1", angles:runtimeAngles}
};
const variants = {
  master: {title:"V3.1 master", triangles:222812, glbTriangles:222812, glbBytes:7308364, meanIoU:1, minIoU:1, meanSsim:1, maxMae:0, preview:"renders/preview-10deg-final", previewPrefix:"banana-tree-v3-1-final", runtime:"renders/runtime-hd-final", runtimePrefix:"banana-tree-v3-1-final"},
  opt: {title:"Optimized master", triangles:45118, glbTriangles:45118, glbBytes:3499576, meanIoU:0.993172, minIoU:0.990148, meanSsim:0.985869, maxMae:3.7152, preview:"optimization/renders/36-opt", previewPrefix:"opt", runtime:"optimization/renders/runtime-opt", runtimePrefix:"opt"},
  lod0: {title:"LOD 0", triangles:15290, glbTriangles:15147, glbBytes:2742000, meanIoU:0.986278, minIoU:0.982905, meanSsim:0.968351, maxMae:7.1936, preview:"optimization/renders/36-lod0", previewPrefix:"lod0", runtime:"optimization/renders/runtime-lod0", runtimePrefix:"lod0"},
  lod1: {title:"LOD 1", triangles:5796, glbTriangles:5522, glbBytes:2494360, meanIoU:0.977572, minIoU:0.967468, meanSsim:0.946152, maxMae:12.0781, preview:"optimization/renders/36-lod1", previewPrefix:"lod1", runtime:"optimization/renders/runtime-lod1", runtimePrefix:"lod1"},
  lod2: {title:"LOD 2 - rejected", triangles:1985, glbTriangles:1703, glbBytes:2383964, meanIoU:0.931608, minIoU:0.903652, meanSsim:0.881316, maxMae:24.6587, preview:"optimization/renders/36-lod2", previewPrefix:"lod2", runtime:"optimization/renders/runtime-lod2", runtimePrefix:"lod2"}
};
const $ = id => document.getElementById(id);
const primary = $("primary"), secondary = $("secondary"), quality = $("quality"), displayMode = $("display-mode"), slider = $("angle"), lod = $("lod-variant");

function nearest(angle, values) {
  return values.reduce((best, value) => Math.abs(value-angle) < Math.abs(best-angle) ? value : best, values[0] ?? 0);
}
function effectiveQuality(id) {
  if (id === "v31" && lod.value !== "master" && quality.value === "master4k") return "preview";
  if (id !== "v31" && quality.value === "master4k") return "runtime";
  return quality.value;
}
function candidateAngles(id, main) {
  if (displayMode.value === "source" || id === "original") return [0];
  if (displayMode.value === "wireframe") return id === "v31" && lod.value === "master" ? runtimeAngles : [0];
  const q = effectiveQuality(id);
  if (id === "v31" && q === "preview") return previewAngles;
  if (id === "v31" && q === "master4k") return [0,90,180,270];
  if (id === "v3" && main && q === "preview") return previewAngles;
  return defs[id].angles;
}
function imagePath(id, angle, main) {
  if (id === "none") return "";
  if (displayMode.value === "wireframe") {
    if (id !== "v31" || lod.value !== "master") return "";
    const selected = nearest(angle, runtimeAngles);
    return `qa/wireframe/banana-tree-v3-1-wireframe-angle-${String(selected).padStart(3,"0")}.png`;
  }
  if ((displayMode.value === "source" && main) || id === "original") return sourcePath;
  const q = effectiveQuality(id);
  const selected = nearest(angle, candidateAngles(id, main));
  const suffix = String(selected).padStart(3, "0");
  if (id === "v2") return `../banana-tree/renders/runtime-hd/banana-tree-v2-angle-${suffix}.png`;
  if (id === "v3") {
    const folder = main && q === "preview" ? "preview-10deg-final" : "runtime-hd-final";
    return `../banana-tree-v3/v3-skilled/renders/${folder}/banana-tree-v3-angle-${suffix}.png`;
  }
  const variant = variants[lod.value];
  if (lod.value !== "master") {
    if (q === "runtime") return `${variant.runtime}/${variant.runtimePrefix}-angle-${suffix}.png`;
    return `${variant.preview}/${variant.previewPrefix}-angle-${suffix}.png`;
  }
  const folder = q === "preview" ? "renders/preview-10deg-final" : q === "master4k" ? "renders/master-4k-final" : "renders/runtime-hd-final";
  return `${folder}/banana-tree-v3-1-final-angle-${suffix}.png`;
}
function fitGamePreview(img) {
  if (!img.naturalWidth || !img.naturalHeight) return;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d", {willReadFrequently:true});
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let minY = canvas.height, maxY = -1;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      if (pixels[(y * canvas.width + x) * 4 + 3] > 12) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    }
    if (maxY < minY) throw new Error("Image has no visible alpha bounds");
    const targetHeight = 36.18;
    const fittedImageHeight = canvas.height * targetHeight / (maxY - minY + 1);
    const alphaBottomPadding = (canvas.height - 1 - maxY) * fittedImageHeight / canvas.height;
    img.style.height = `${fittedImageHeight / 600 * 100}%`;
    img.style.width = "auto";
    img.style.bottom = `${Math.max(0, 10 - alphaBottomPadding / 600 * 100)}%`;
  } catch (_) {
    img.style.height = "6.03%";
    img.style.bottom = "10%";
  }
}
function putImage(img, path, label) {
  img.onerror = () => { img.removeAttribute("src"); img.alt = `${label} - local image unavailable`; };
  img.onload = () => { if (img.id === "game-preview-image") fitGamePreview(img); };
  if (!path) {
    img.removeAttribute("src");
    img.alt = `${label} - no wireframe export for this selection`;
    return;
  }
  img.src = path;
  img.alt = label;
  if (img.id === "game-preview-image" && img.complete) fitGamePreview(img);
}
function render() {
  const id = primary.value;
  if (id === "v31" && lod.value !== "master" && quality.value === "master4k") quality.value = "preview";
  const mainViews = candidateAngles(id, true);
  slider.max = String(Math.max(0, mainViews.length - 1));
  const idx = Math.max(0, Math.min(Number(slider.value), mainViews.length - 1));
  slider.value = String(idx);
  const angle = mainViews[idx] ?? 0;
  const mainAngle = id === "original" || displayMode.value === "source" ? 0 : angle;
  const mainVariant = id === "v31" ? variants[lod.value] : null;
  const mainTitle = id === "v31" ? `${defs[id].title} - ${mainVariant.title}` : defs[id].title;
  const mainPath = imagePath(id, mainAngle, true);
  putImage($("primary-image"), mainPath, `${mainTitle}, ${String(mainAngle).padStart(3,"0")} deg`);
  putImage($("game-preview-image"), mainPath, `${mainTitle}, fitted to Legacy banana prop height`);
  $("primary-title").textContent = mainTitle;
  const primaryStatus = displayMode.value === "wireframe" && (id !== "v31" || lod.value !== "master")
    ? "Wireframe evidence is available for the V3.1 master only. Select V3.1 and the master geometry variant."
    : displayMode.value === "source" ? "Source PNG shown directly; the master image is read-only."
      : id === "original" ? "Static source image; it has no 3D rotation."
        : `Render ${String(mainAngle).padStart(3,"0")} deg - ${effectiveQuality(id)}${id === "v31" && lod.value !== "master" ? " candidate" : ""}`;
  $("primary-readout").textContent = primaryStatus;
  const otherId = secondary.value;
  $("secondary-card").classList.toggle("hidden", otherId === "none");
  if (otherId !== "none") {
    const otherAngle = otherId === "original" || displayMode.value === "source" ? 0 : nearest(angle, candidateAngles(otherId, false));
    const otherPath = imagePath(otherId, otherAngle, false);
    const otherTitle = otherId === "v31" ? `${defs[otherId].title} - ${variants[lod.value].title}` : defs[otherId].title;
    putImage($("secondary-image"), otherPath, `${otherTitle}, ${String(otherAngle).padStart(3,"0")} deg`);
    $("secondary-title").textContent = otherTitle;
    $("secondary-readout").textContent = displayMode.value === "wireframe" && (otherId !== "v31" || lod.value !== "master")
      ? "Wireframe evidence is not available for this comparison selection."
      : displayMode.value === "source" ? (otherId === "original" ? "Static original source image." : `Comparison at ${String(otherAngle).padStart(3,"0")} deg.`)
        : `Nearest available comparison angle: ${String(otherAngle).padStart(3,"0")} deg.`;
  }
  $("angle-label").textContent = `${String(angle).padStart(3,"0")} deg`;
  $("mode-note").textContent = displayMode.value === "source"
    ? "Source texture inspection: original PNG shown directly and unchanged."
    : displayMode.value === "wireframe"
      ? "Wireframe projection evidence comes from the V3.1 master; no wireframe is generated for other geometry variants."
      : id === "v31" && lod.value !== "master" && quality.value === "master4k"
        ? "This geometry variant has no 4K render; the selector falls back to Preview."
        : "Review view: orthographic elevation 25 deg. This is a Blender comparison rig, not the measured game camera.";
  const variant = variants[lod.value];
  const lodNote = lod.value === "master" ? "Reference geometry."
    : lod.value === "lod2" ? "REJECTED after visual review."
      : "Experimental candidate; not accepted for runtime.";
  $("lod-stats").textContent = `${variant.triangles.toLocaleString()} BLEND triangles; ${variant.glbTriangles.toLocaleString()} imported GLB triangles; ${(variant.glbBytes/1048576).toFixed(2)} MiB GLB; 36-view mean IoU ${variant.meanIoU.toFixed(4)}, minimum ${variant.minIoU.toFixed(4)}, mean SSIM ${variant.meanSsim.toFixed(4)}, max opaque RGB MAE ${variant.maxMae.toFixed(2)}. ${lodNote}`;
  $("advanced-status").textContent = id === "v31" && lod.value === "master" && quality.value === "master4k"
    ? "Four 4096px master angles completed. LOD and atlas remain experimental; no bake or atlas is claimed."
    : lod.value === "lod2" ? "LOD2 measured and visually rejected. No Production asset was changed."
      : "Master 4K is available for V3.1 baseline; candidate variants are preview/runtime only. No bake or atlas is claimed.";
  $("game-camera-readout").textContent = `Phaser scale preset: 900x600 logical view, base zoom 3, 20px tile grid, and 24x32 player frame. Selected alpha bounds are fitted to the Legacy banana prop height of 36.18 logical pixels at scale 0.67; this is a scale proxy, not a live Phaser capture or collision/depth test.`;
}
slider.addEventListener("input", render);
primary.addEventListener("change", () => { slider.value = "0"; render(); });
secondary.addEventListener("change", render);
quality.addEventListener("change", () => { slider.value = "0"; render(); });
displayMode.addEventListener("change", () => { slider.value = "0"; render(); });
lod.addEventListener("change", () => { slider.value = "0"; render(); });
$("previous").addEventListener("click", () => { const n = Number(slider.max) + 1; slider.value = String((Number(slider.value)-1+n)%n); render(); });
$("next").addEventListener("click", () => { const n = Number(slider.max) + 1; slider.value = String((Number(slider.value)+1)%n); render(); });

const storageKey = "yz-banana-tree-v31-review";
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
  if (saved) {
    const radio = document.querySelector(`input[name="decision"][value="${saved.decision}"]`);
    if (radio) radio.checked = true;
    $("review-note").value = saved.note || "";
  }
} catch (_) {}
$("save-review").addEventListener("click", () => {
  const decision = document.querySelector('input[name="decision"]:checked')?.value || "pending";
  const record = {decision, note:$("review-note").value, savedAt:new Date().toISOString(), scope:"browser-local Tester review note; no production action"};
  try { localStorage.setItem(storageKey, JSON.stringify(record)); $("save-status").textContent = `Saved in this browser (${new Date(record.savedAt).toLocaleString()}).`; }
  catch (_) { $("save-status").textContent = "Local browser storage is unavailable."; }
});
render();
