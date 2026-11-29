/** Read-only A01 review projection. Intake, not stale legacy plan hashes, owns candidate bytes. */
const PENDING = "INDIVIDUAL_CANDIDATE_VISUAL_QA_PENDING";
const REJECTED = "VISUAL_QA_REJECTED";
const SHA = /^[0-9a-f]{64}$/;
const prefix = "game-assets/candidates/characters/A01-v2/individual/";
const masterPrefix = "game-assets/masters/characters/A01/identity-v2/";
export function buildA01Review({plan, intake, consumables, batches, hash, preview}) {
  const masters = batches.flatMap(b => b.files).filter(f => !f.status.startsWith("SUPERSEDED"));
  const masterByName = new Map(masters.map(f => [f.filename, f]));
  const inspect = (path, expected) => {
    const actual = path ? hash(path) : null;
    const url = actual ? preview(path) : null;
    return {path: path ?? null, sha256: actual, expectedSHA256: expected ?? null, preview: url,
      integrity: !actual || !url ? "MISSING" : !SHA.test(expected ?? "") ? "UNVERIFIED" : actual === expected ? "MATCH" : "MISMATCH"};
  };
  const canonical = name => {
    const m = masterByName.get(name);
    return m && m.path.startsWith(masterPrefix) ? inspect(m.path, m.sha256) : null;
  };
  const original = path => path ? inspect(path, null) : null;
  const bodyReference = direction => {
    const dirs = {down:"front",up:"back",left:"left",right:"right"};
    const parts = String(direction ?? "").toLowerCase().split(/[-_]/);
    const names = Object.keys(dirs).filter(d => parts.includes(d) || String(direction).toLowerCase().includes(d));
    return (names.length ? names : ["down"]).map(d => canonical("body-"+dirs[d]+".png")).filter(Boolean);
  };
  const attempts = new Map();
  for (const a of intake.candidates) {
    if (!attempts.has(a.assetId)) attempts.set(a.assetId, []);
    attempts.get(a.assetId).push(a);
  }
  const required = [...plan.entries.filter(e=>["motion","activity-body"].includes(e.category)), ...consumables.entries];
  const ids = new Set();
  const rows = [];
  const add = row => {
    if (ids.has(row.id)) throw new Error("Duplicate A01 review ID: "+row.id);
    ids.add(row.id); rows.push(row);
  };
  for (const e of required) {
    const history = attempts.get(e.assetId) ?? [];
    const pending = history.filter(a => a.status === PENDING && a.runtimeApproved === false);
    const current = pending.length === 1 ? pending[0] : null;
    const validPath = current?.sourcePath?.startsWith(prefix) && /^[-a-z0-9]+\.png$/.test(current.sourcePath.slice(prefix.length));
    const candidate = inspect(validPath ? current.sourcePath : null,current?.sha256);
    const isItem = e.category === "consumption-item-state";
    const refs = isItem ? [original(e.reference)].filter(Boolean) : bodyReference(e.direction);
    add({id:e.assetId,category:e.category,group:isItem?"Item / "+e.itemId:[e.action,e.direction].join(" / "),
      frameIndex:e.frameIndex, targetSize:e.canvasSize, anchor:e.footAnchor??e.attachmentAnchor, state:e.state,
      handSocket:current?.handSocket??e.handSocket??null,
      sourceSize:current?.sourceCanvasSize??null,
      candidate, references:refs, legacy:original(e.originalReference),
      sourceStatus:pending.length>1?"AMBIGUOUS":current?PENDING:history.some(a=>a.status===REJECTED)?REJECTED:"NOT_AVAILABLE",
      eligible:!!current && candidate.integrity==="MATCH" && refs.length>0 && refs.every(r=>r.preview && (isItem || r.integrity==="MATCH")),
      history:history.map(a=>({status:a.status,attempt:a.attempt??1,path:a.sourcePath,sha256:a.sha256,reason:a.visualReview?.reason??a.reviewCorrection?.reason??null})),
      runtimeApproved:false});
  }
  for (const m of masters) {
    const entry = plan.entries.find(e=>e.proposedSourceFile===m.path);
    const candidate = inspect(m.path.startsWith(masterPrefix)?m.path:null,m.sha256);
    const refs = m.role==="body-reference"||m.role==="face-master" ? [] : [canonical("portrait-front.png")].filter(Boolean);
    add({id:entry?.assetId??"master:A01/"+m.filename,category:"master",group:"Master / "+m.role,
      candidate,references:refs,legacy:original(entry?.originalReference),sourceStatus:m.status,
      eligible:candidate.integrity==="MATCH" && refs.every(r=>r.integrity==="MATCH"),history:[],runtimeApproved:false});
  }
  for(const e of plan.entries.filter(e=>e.category==="activity-prop")){
    const candidate=inspect(e.existingRuntimeFile,e.runtimeSHA256);
    add({id:e.assetId,category:"legacy-prop",group:"Legacy prop / "+e.action,frameIndex:e.frameIndex,
      candidate,references:[],legacy:null,sourceStatus:e.status,eligible:candidate.integrity==="MATCH",
      history:[],runtimeApproved:false});
  }
  rows.sort((a,b)=>a.group.localeCompare(b.group)||(a.frameIndex??0)-(b.frameIndex??0)||a.id.localeCompare(b.id));
  return {rows, summary:{bodyMotion:required.filter(e=>e.category!=="consumption-item-state").length,
    items:consumables.entries.length,masters:masters.length,legacyProps:rows.filter(r=>r.category==="legacy-prop").length,
    eligible:rows.filter(r=>r.eligible).length,historyRejected:intake.candidates.filter(a=>a.status===REJECTED).length,
    runtimeApproved:0}};
}
