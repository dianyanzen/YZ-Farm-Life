// Read-only pilot registry check. No runtime admission.
import {readFileSync} from 'node:fs';
function auditScale(r){
 const checks={};const c=r.character,w=r.coordinateSystems,a=r.assets;
 checks.worldDimensions=w.worldV2Grid.every((n,i)=>n*w.logicalTilePx===w.worldV2LogicalPx[i]&&n*w.hdTilePx===w.worldV2HdPx[i]);
 checks.hdTile=w.hdTilePx===w.logicalTilePx*w.hdMultiplier;
 checks.bodyRatio=c.standingHdPx===c.standingLogicalPx*w.hdMultiplier&&Math.abs(c.textureToLogical*c.standingReferenceTexturePx-c.standingLogicalPx)<1e-9&&Math.abs(c.textureToHd*c.standingReferenceTexturePx-c.standingHdPx)<1e-9;
 checks.modelConversion=Math.abs(c.logicalPxPerModelUnit-c.texturePxPerModelUnit*c.textureToLogical)<1e-9&&!w.modelUnitsAreMeters&&!c.normalizePerPose;
 checks.waterLegacy=a.water.legacyVisiblePx.every((v,i)=>Math.abs(v*a.water.legacyTrialScale-a.water.legacyTrialVisibleLogical[i])<1e-9&&Math.abs(v*a.water.legacyTrialScale*w.hdMultiplier-a.water.legacyTrialVisibleHd[i])<1e-9);
 const can=r.profiles.wateringCan;
 checks.waterFront=a.water.blockoutFrontLogical.every((v,i)=>v>=can.logicalVisibleTargetMin[i]&&v<=can.logicalVisibleTargetMax[i]);
 checks.waterHeight=a.water.blockoutMaxProjectedHeightLogical<=can.logicalVisibleTargetMax[1];
 const hoe=a.hoe;const grip=[hoe.gripsModel.left[1],hoe.gripsModel.right[1]];
 checks.hoeGrip=grip[0]>=0&&grip[1]<=hoe.diagnosticShaftModelLength&&Math.abs(grip[1]-grip[0]-.19)<1e-9;
 checks.hoeLength=hoe.diagnosticShaftModelLength*c.logicalPxPerModelUnit>=r.profiles.hoe.logicalProjectedLengthTarget[0]&&hoe.diagnosticShaftModelLength*c.logicalPxPerModelUnit<=r.profiles.hoe.logicalProjectedLengthTarget[1];
 checks.noAdmission=r.status==='P0_CANDIDATE_NOT_RUNTIME_APPROVED'&&hoe.status==='BLOCKOUT_ONLY_CONTACT_BLOCKED';
 if(!Object.values(checks).every(Boolean))throw Error(JSON.stringify(checks));
 return {status:'SCALE_REGISTRY_ARITHMETIC_PASS',checks,limitations:'Arithmetic and status only; not geometry, visual or runtime validation.'};
}
const r=JSON.parse(readFileSync(new URL('../../game-assets/catalog/a01-v3-scale-registry-pilot.json',import.meta.url),'utf8'));
console.log(JSON.stringify(auditScale(r),null,2));
