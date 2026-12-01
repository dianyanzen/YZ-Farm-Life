import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function buildReport(catalog, atoms, sources) {
  const required=["path","gitBlobSha","mediaKind","sourceLicense"];
  if(!Array.isArray(catalog.columns)||!Array.isArray(catalog.rows)||new Set(catalog.columns).size!==catalog.columns.length)throw Error("Invalid catalog schema");
  const ix=Object.fromEntries(catalog.columns.map((k,i)=>[k,i]));
  if(required.some(k=>!(k in ix)))throw Error("Missing required catalog columns");
  const paths=new Set(), groups=new Map(), labels={}, kinds={};
  for(const row of catalog.rows){
    if(!Array.isArray(row)||row.length!==catalog.columns.length)throw Error("Invalid row width");
    const [path,hash,kind,label]=required.map(k=>row[ix[k]]);
    if(typeof path!=="string"||!path||paths.has(path)||typeof hash!=="string"||!/^[a-f0-9]{40}$/.test(hash)||typeof label!=="string"||!label||typeof kind!=="string"||!kind)throw Error("Invalid path/hash/label/kind");
    paths.add(path);labels[label]=(labels[label]??0)+1;
    if(label==="origin-needs-record")kinds[kind]=(kinds[kind]??0)+1;
    if(!groups.has(hash))groups.set(hash,[]);
    groups.get(hash).push({path,kind,label});
  }
  const entries=[];
  for(const [hash,rows] of groups){
    const known=[...new Set(rows.map(r=>r.label).filter(l=>l!=="origin-needs-record"))].sort();
    const pending=rows.filter(r=>r.label==="origin-needs-record");
    const status=known.length>1?"CONFLICTING_CATALOG_LABELS":pending.length?(known.length?"EXACT_BLOB_CANDIDATE":"SOURCE_RECORD_REQUIRED"):"CATALOG_LABEL_PRESENT";
    entries.push({gitBlobSha:hash,status,labels:known,paths:rows.map(r=>r.path).sort(),pendingPaths:pending.map(r=>r.path).sort(),redistributionApproval:"NOT_ESTABLISHED_BY_THIS_REPORT"});
  }
  entries.sort((a,b)=>a.gitBlobSha.localeCompare(b.gitBlobSha,"en"));
  const mixed=entries.filter(e=>e.status==="EXACT_BLOB_CANDIDATE"), conflicts=entries.filter(e=>e.status==="CONFLICTING_CATALOG_LABELS");
  const atomCandidates=(atoms.assets??[]).map(a=>({assetId:a.assetId,sourceFile:a.sourceFile,runtimeFile:a.runtimeFile,sourceSha256:a.sourceSha256,runtimeSha256:a.runtimeSha256,provenance:a.provenance,sourceInCatalog:paths.has(a.sourceFile),runtimeInCatalog:paths.has(a.runtimeFile),status:"PRODUCTION_RECORD_CANDIDATE_NOT_LICENSE_APPROVAL"}));
  const sourceRecords=(sources.records??[]).map(r=>({id:r.id,license:r.license,status:r.status,rawPresent:r.rawPresent,runtimePresent:r.runtimePresent,redistribution:r.redistribution}));
  return {summary:{schemaVersion:1,scope:"Existing asset-database catalog snapshot, not full Git history or live repository inventory",catalogBaseCommit:catalog.baseCommit,ownerStatement:{date:"2026-12-01",scope:"Project image/artwork production generally uses image generation (owner wording: imagen) or open-source image creation",status:"OWNER_REPORTED_GENERAL_ONLY",provider:"UNCONFIRMED_PER_ASSET",excludesAutomaticAudioVideoMapAndReferenceRightsApproval:true},rows:catalog.rows.length,uniqueBlobGroups:groups.size,duplicateCopies:catalog.rows.length-groups.size,catalogLabels:labels,pendingKinds:kinds,pendingRows:labels["origin-needs-record"]??0,pendingBlobGroups:entries.filter(e=>e.pendingPaths.length).length,exactBlobCandidates:{groups:mixed.length,rows:mixed.reduce((n,e)=>n+e.pendingPaths.length,0)},conflictingLabelGroups:conflicts.length,productionManifestCandidates:{records:atomCandidates.length,sourceInCatalog:atomCandidates.filter(a=>a.sourceInCatalog).length,runtimeInCatalog:atomCandidates.filter(a=>a.runtimeInCatalog).length},sourceRecords,rightsApprovedByThisReport:0},entries,atomCandidates};
}

export function compareCatalogToTree(catalog, treeOutput) {
  const index = Object.fromEntries(catalog.columns.map((k,i)=>[k,i]));
  const tracked = new Map();
  for (const record of treeOutput.split("\0")) {
    const m = /^(\d+) blob ([a-f0-9]{40})\t([\s\S]+)$/.exec(record);
    if (m) tracked.set(m[3], m[2]);
  }
  const missing=[], mismatched=[];
  for (const row of catalog.rows) {
    const path=row[index.path], hash=row[index.gitBlobSha];
    if (!tracked.has(path)) missing.push(path);
    else if (tracked.get(path)!==hash) mismatched.push(path);
  }
  return {catalogRows:catalog.rows.length,missing,mismatched};
}

function main() {
  const args=process.argv.slice(2);
  if(args.some(a=>!["--details","--check","--verify-tree","--strict"].includes(a)))throw Error("Unknown option");
  const read=path=>JSON.parse(readFileSync(new URL("../../"+path,import.meta.url),"utf8"));
  const catalog=read("game-assets/catalog/asset-database.json");
  const report=buildReport(catalog,read("game-assets/catalog/pasirluyu-field-atoms.json"),read("game-assets/catalog/sources.json"));
  if(args.includes("--check")){
    const expected=read("docs/game-dev/asset-provenance-audit-summary-20261201.json");
    if(JSON.stringify(expected)!==JSON.stringify(report.summary))throw Error("Snapshot summary drift; regenerate and review before accepting");
  }
  if(args.includes("--verify-tree")){
    const tree=execFileSync("git",["ls-tree","-r","-z","HEAD"],{encoding:"utf8",maxBuffer:32*1024*1024,cwd:new URL("../../",import.meta.url)});
    const verification=compareCatalogToTree(catalog,tree);
    report.treeVerification=verification;
    if(verification.missing.length||verification.mismatched.length)process.exitCode=1;
  }
  if(args.includes("--strict") && (report.summary.pendingRows||report.summary.conflictingLabelGroups)) process.exitCode=1;
  console.log(JSON.stringify(args.includes("--details")?report:{...report.summary,...(report.treeVerification?{treeVerification:report.treeVerification}:{})},null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
