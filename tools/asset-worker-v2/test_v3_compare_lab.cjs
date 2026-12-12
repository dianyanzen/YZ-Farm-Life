"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const repo = path.resolve(__dirname, "../..");
const lab = path.join(repo, "experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree");
const htmlPath = path.join(lab, "compare.html");
const jsPath = path.join(lab, "compare.js");
const html = fs.readFileSync(htmlPath, "utf8");
const js = fs.readFileSync(jsPath, "utf8");
const requiredIds = ["primary", "secondary", "quality", "angle", "primary-image", "secondary-image",
  "primary-title", "primary-readout", "secondary-title", "secondary-readout", "angle-label",
  "view-mode", "camera-note", "previous", "next", "secondary-card"];

class Element {
  constructor(id) { this.id = id; this.value = ""; this.textContent = ""; this.src = ""; this.alt = ""; this.max = ""; this.listeners = {}; this.classes = new Set(); this.classList = {
    toggle: (name, enabled) => enabled ? this.classes.add(name) : this.classes.delete(name),
    add: name => this.classes.add(name), remove: name => this.classes.delete(name)
  }; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  fire(name) { this.listeners[name]?.(); }
  removeAttribute(name) { this[name] = ""; }
}

const elements = Object.fromEntries(requiredIds.map(id => [id, new Element(id)]));
elements.primary.value = "v3";
elements.secondary.value = "original";
elements.quality.value = "runtime";
elements.angle.value = "0";
elements["view-mode"].value = "review";
const body = new Element("body");
const context = { document: { body, getElementById: id => elements[id] }, console };
vm.runInNewContext(js, context, { filename: jsPath });

function imageExists(image) {
  assert.ok(image.src, `expected a rendered path for ${image.alt}`);
  assert.ok(fs.existsSync(path.resolve(lab, image.src)), `missing local asset: ${image.src}`);
}

assert.equal(elements.angle.max, "7");
assert.match(elements["primary-image"].src, /runtime-hd-final\/banana-tree-v3-angle-000\.png$/);
imageExists(elements["primary-image"]);
elements.next.fire("click");
assert.equal(elements["angle-label"].textContent, "045°");
imageExists(elements["primary-image"]);

elements.quality.value = "preview";
elements.quality.fire("change");
assert.equal(elements.angle.max, "35");
elements.next.fire("click");
assert.equal(elements["angle-label"].textContent, "010°");
assert.match(elements["primary-image"].src, /preview-10deg-final\/banana-tree-v3-angle-010\.png$/);
imageExists(elements["primary-image"]);

elements.primary.value = "v2";
elements.primary.fire("change");
assert.match(elements["primary-image"].src, /banana-tree-v2-angle-000\.png$/);
imageExists(elements["primary-image"]);

elements.primary.value = "original";
elements.primary.fire("change");
assert.match(elements["primary-image"].src, /banana-tree-v3\/source\/banana-01\.png$/);
assert.equal(elements.angle.max, "0");
imageExists(elements["primary-image"]);

elements.primary.value = "v3";
elements.quality.value = "runtime";
elements.secondary.value = "v3";
elements.primary.fire("change");
elements.angle.value = "0";
elements.previous.fire("click");
assert.equal(elements["angle-label"].textContent, "315°");
elements.secondary.value = "none";
elements.secondary.fire("change");
assert.ok(elements["secondary-card"].classes.has("hidden"));
elements.secondary.value = "v3";
elements["view-mode"].value = "runtime";
elements["view-mode"].fire("change");
assert.ok(body.classes.has("view-runtime"));
assert.match(elements["camera-note"].textContent, /236\s*×\s*212/);
imageExists(elements["secondary-image"]);

const relativeHrefs = [...html.matchAll(/href="([^"]+)"/g)].map(match => match[1]).filter(href => !href.startsWith("/") && !href.includes(":") && !href.startsWith("#"));
for (const href of relativeHrefs) assert.ok(fs.existsSync(path.resolve(lab, href)), `missing linked Tester artifact: ${href}`);
assert.ok(fs.existsSync(path.join(lab, "compare.js")), "comparison JavaScript missing");

for (const angle of [0, 45, 90, 135, 180, 225, 270, 315]) {
  const suffix = String(angle).padStart(3, "0");
  assert.ok(fs.existsSync(path.join(lab, "renders/runtime-hd", `banana-tree-v2-angle-${suffix}.png`)), `missing V2 angle ${angle}`);
  assert.ok(fs.existsSync(path.join(lab, "../banana-tree-v3/v3-skilled/renders/runtime-hd-final", `banana-tree-v3-angle-${suffix}.png`)), `missing V3 Runtime HD angle ${angle}`);
}
for (let angle = 0; angle < 360; angle += 10) {
  const suffix = String(angle).padStart(3, "0");
  assert.ok(fs.existsSync(path.join(lab, "../banana-tree-v3/v3-skilled/renders/preview-10deg-final", `banana-tree-v3-angle-${suffix}.png`)), `missing V3 preview angle ${angle}`);
}

console.log(JSON.stringify({ status: "PASS", interactions: ["V3 runtime rotation", "V3 36-view preview", "V2 selection", "static source selection", "secondary compare toggle", "rotation wrap", "runtime framing"], checkedRelativeLinks: relativeHrefs.length, validatedRenderSets: { v2Runtime: 8, v3Runtime: 8, v3Preview: 36 } }, null, 2));
