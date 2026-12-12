"use strict";

const angles = [0, 45, 90, 135, 180, 225, 270, 315];
const slider = document.getElementById("angle-slider");
const image = document.getElementById("turntable-image");
const label = document.getElementById("angle-label");

function showAngle(index) {
  const normalized = (index + angles.length) % angles.length;
  const angle = angles[normalized];
  slider.value = String(normalized);
  image.src = `renders/runtime-hd/banana-tree-v2-angle-${String(angle).padStart(3, "0")}.png`;
  image.alt = `Pohon pisang 3D, sudut ${angle} derajat`;
  label.textContent = `${String(angle).padStart(3, "0")}°`;
}

slider.addEventListener("input", () => showAngle(Number(slider.value)));
document.getElementById("previous").addEventListener("click", () => showAngle(Number(slider.value) - 1));
document.getElementById("next").addEventListener("click", () => showAngle(Number(slider.value) + 1));
