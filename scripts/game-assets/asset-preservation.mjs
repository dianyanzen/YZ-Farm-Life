export function classifyDuplicates(inventory, assets) {
  const rows=inventory.rows.map(row=>Object.fromEntries(inventory.columns.map((name,i)=>[name,row[i]])));
  const ownership=new Map();
  for(const a of assets) for(const path of new Set([a.sourceFile,a.runtimeFile].filter(Boolean))) {
    const entries=ownership.get(path)??[];
    entries.push({assetId:a.assetId,ownerId:a.ownerId,role:path===a.sourceFile?"master":"runtime"});
    ownership.set(path,entries);
  }
  const groups=new Map();
  for(const row of rows) {
    if(!row.gitBlobSha) continue;
    const group=groups.get(row.gitBlobSha)??[];
    group.push({path:row.path,storageStage:row.storageStage,owners:ownership.get(row.path)??[]});
    groups.set(row.gitBlobSha,group);
  }
  return [...groups].filter(([,members])=>members.length>1).map(([gitBlobSha,members])=>{
    const ids=new Set(members.flatMap(m=>m.owners.map(o=>o.assetId)));
    const unknown=members.filter(m=>m.owners.length!==1).length;
    const roles=new Set(members.flatMap(m=>m.owners.map(o=>o.role)));
    const status=ids.size>1?"REGISTERED_IDENTITY_CONFLICT":unknown?"OWNERSHIP_UNVERIFIED":members.length===2&&roles.has("master")&&roles.has("runtime")?"DECLARED_MASTER_RUNTIME_PAIR":"OWNERSHIP_UNVERIFIED";
    return {gitBlobSha,status,unknown,members,retention:"NO_REMOVAL_AUTHORIZED"};
  }).sort((a,b)=>a.gitBlobSha.localeCompare(b.gitBlobSha));
}

export function summarizeGroups(groups) {
  const byStatus={};
  for(const g of groups) byStatus[g.status]=(byStatus[g.status]??0)+1;
  return {groups:groups.length,duplicateCopies:groups.reduce((n,g)=>n+g.members.length-1,0),byStatus};
}

export function fidelityState(asset, review, actualHash) {
  if(!review) return "REVIEW_MISSING";
  if(review.sha256!==actualHash) return "REVIEW_STALE";
  const f=review.fidelity;
  if(!f) return "ORIGINAL_COMPARISON_MISSING";
  if(f.decision==="REJECT") return "REJECTED";
  if(f.decision!=="PASS"||!f.originalPath||!f.originalSHA256||!Array.isArray(f.preservedDetails)||!f.preservedDetails.length||!Array.isArray(f.changedDetails)||!Array.isArray(f.missingDetails)||f.missingDetails.length||f.changedDetails.some(d=>!d?.detail||!d?.reason||d.ownerApprovalRequired&&!d.ownerApproval)||!f.evidence) return "FIDELITY_UNVERIFIED";
  return "FIDELITY_RECORDED";
}
