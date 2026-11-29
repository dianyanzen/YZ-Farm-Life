/** Candidate identity is separate from legacy source/runtime evidence. Never grants approval. */
export function applyCandidateMetadata(entry,candidate){
 if(!candidate||candidate.assetId!==entry.assetId||candidate.status!=="INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING"||candidate.runtimeApproved!==false||!/^game-assets\/candidates\/characters\/A01-v2\/individual\/[a-f0-9]+(?:-v\d+)?\.png$/.test(candidate.sourcePath)||!/^[a-f0-9]{64}$/.test(candidate.sha256))throw new Error("Invalid pending candidate: "+entry.assetId);
 Object.assign(entry,{status:"STAGED_CANDIDATE_QA_PENDING",runtimeApproved:false,candidatePath:candidate.sourcePath,candidateSHA256:candidate.sha256,sourceSHA256:candidate.sha256,sourceCanvasSize:candidate.sourceCanvasSize,sourceAlphaBounds:candidate.sourceAlphaBounds});
}
