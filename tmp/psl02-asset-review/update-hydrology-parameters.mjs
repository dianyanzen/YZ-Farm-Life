import { readFileSync, writeFileSync } from 'node:fs';
const p='docs/game-dev/PSL02_EVALUATION_PARAMETERS_20261207.json';
const text=readFileSync(p,'utf8');
const hasBom=text.charCodeAt(0)===0xfeff;
const data=JSON.parse(text.replace(/^\uFEFF/,''));
data.hydrologyScience.renderedNetworkQA={
  sourceInRiver:true,
  riserOnBank:true,
  intakeToTankToTapToChannelContinuous:true,
  irrigationOutsideAll48Plots:true,
  playerToggleChangesPlotMoisture:true,
  evidence:'docs/game-dev/evidence/psl02-audit-20261208/build-evidence.json',
  limitation:'Visual connection and moisture-state interaction are verified; source supply, pressure, flow, distribution hydraulics, and drainage are not simulated.'
};
const out=JSON.stringify(data,null,2)+'\n';
writeFileSync(p,(hasBom?'\uFEFF':'')+out);
