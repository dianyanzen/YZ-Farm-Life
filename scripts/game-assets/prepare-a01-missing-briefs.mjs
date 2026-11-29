#!/usr/bin/env node
/** Rebuild exact per-slot artwork briefs for A01 candidates not yet staged. */
import { readFileSync, writeFileSync } from "node:fs";

const plan = JSON.parse(readFileSync("game-assets/catalog/yanzen-identity-v2-plan.json", "utf8"));
const itemPlan = JSON.parse(readFileSync("game-assets/catalog/yanzen-a01-consumables-plan.json", "utf8"));
const intake = JSON.parse(readFileSync("game-assets/catalog/yanzen-a01-production-intake.json", "utf8"));
const staged = new Set(intake.candidates.filter(item => item.status === "INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING")
  .map(item => item.assetId));
const activeBodySlots = plan.entries.filter(item => ["motion", "activity-body"].includes(item.category));
const actions = {
  hoe: "swing a hoe to cultivate soil", seed: "plant seeds into a prepared furrow",
  water: "water a crop with a watering can", harvest: "pick ripe crops carefully",
  fish: "cast and reel a fishing rod", faucet: "turn and use a water faucet",
  take: "reach to take an item", sit: "sit down and settle into a chair",
  sleep: "lie down and sleep", eat: "perform the generic eating gesture without food baked into the body",
  drink: "perform the generic drinking gesture without a cup baked into the body",
};
const entries = activeBodySlots.filter(item => !staged.has(item.assetId));
const briefs = entries.map(item => {
  const direction = item.direction;
  const body = direction === "down" ? "front" : direction === "up" ? "back" : direction?.endsWith("left") ? "left" : "right";
  const relevantMaster = `game-assets/masters/characters/A01/identity-v2/body-${body}.png`;
  const references = [relevantMaster, ...(item.originalReference ? [item.originalReference] : [])];
  const siblings = plan.entries.filter(other => other.action === item.action && other.direction === direction && other.category === item.category);
  const phase = siblings.findIndex(other => other.assetId === item.assetId) + 1;
  const actionDescription = actions[item.action] ?? item.action;
  const poseAndCanvas = item.action === "sleep"
    ? "Show the complete character lying on his side with both knees bent and both feet beside the torso; the whole body must read as resting, with no upright legs. Use a canvas that accommodates the complete compact reclining silhouette without stretching the body."
    : "Use a transparent tall 3:4 source canvas suitable for a faithful 24x32 export.";
  const prompt = `Create exactly ONE original individual transparent PNG pixel-art sprite of Yanzen A01 v2 for ${item.assetId}. Direction: ${direction}. Animation phase ${phase} of ${siblings.length}; make this a distinct coherent pose while Yanzen ${actionDescription}. Match the attached Yanzen body master for face, swept black hair, skin, body and head proportions, cream rolled-sleeve shirt, navy pocket vest with its existing fasteners, brown cargo trousers and belt, brown laced boots, and anatomical right-shoulder-to-left-hip bag strap. Use the attached legacy frame, if supplied, only for pose and hand/tool placement; reauthor the artwork. GBA cozy farming RPG style with crisp deliberate pixel clusters. One complete character, one pose, one direction, one frame. ${poseAndCanvas} No spritesheet, collage, mirroring, cutting, shared artwork, background, text, shadow or newly invented clothing details.`;
  return { assetId: item.assetId, category: item.category, action: item.action, direction,
    frameIndex: item.frameIndex, targetCanvasSize: item.canvasSize, footAnchor: item.footAnchor,
    references, handoffPath: `tmp/A01-${item.action}-${direction}-${item.frameIndex}.png`, prompt,
    status: "ARTWORK_GENERATION_PENDING",
    blocker: item.assetId === "A01-sleep-2"
      ? "Image Generation HTTP 429 usage_limit_reached; Adobe attempts remain upright or have upright legs"
      : "image generation HTTP 429 usage_limit_reached" };
});
const itemBriefs = itemPlan.entries.filter(item => !staged.has(item.assetId)).map(item => ({
  assetId: item.assetId, itemId: item.itemId, state: item.state,
  reference: item.reference, handoffPath: `tmp/A01-item-${item.itemId}-${item.state}.png`,
  prompt: `Create exactly ONE transparent pixel-art item sprite for ${item.assetId}. Show ${item.itemId} in its ${item.state} consumption state with a clear visible difference from the full and empty states. Preserve the original item and vessel identity. One independent item only, centered square canvas, no person, hands, sheet, collage, background or text.`,
  status: "ARTWORK_REGENERATION_REQUIRED",
}));
const output = { schemaVersion: 1, characterId: "A01", expectedTotal: activeBodySlots.length,
  stagedCount: activeBodySlots.filter(item => staged.has(item.assetId)).length, missingCount: briefs.length, briefs,
  expectedItemStates: itemPlan.entries.length, stagedItemStates: itemPlan.entries.filter(item => staged.has(item.assetId)).length,
  missingItemStates: itemBriefs.length, itemBriefs };
writeFileSync("game-assets/catalog/yanzen-a01-pending-artwork-briefs.json", JSON.stringify(output, null, 2) + "\n");
console.log(`Prepared ${briefs.length} exact A01 artwork briefs; ${output.stagedCount}/${output.expectedTotal} individual body/motion candidates staged.`);
