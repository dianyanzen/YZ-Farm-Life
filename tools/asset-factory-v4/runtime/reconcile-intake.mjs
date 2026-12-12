import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { cpus } from 'node:os';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const intakePath = resolve(root, 'docs/game-dev/evidence/psl02-codex-intake-20261207.json');
const mastersRoot = resolve(root, 'game-assets/candidates/environments/psl02/production-masters');
const manifestPath = join(mastersRoot, 'manifest.json');
const outputPath = resolve(process.argv[2] || 'docs/3d/PSL02_INTAKE_RECONCILIATION.json');
const concurrency = Math.max(1, Math.min(8, Number(process.env.YZ_INTAKE_IO_CONCURRENCY) || 8));
const start = performance.now();

const parseJson = async path => JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
const intake = await parseJson(intakePath);
const manifest = await parseJson(manifestPath);
const manifestRows = [];
function walk(value) {
  if (!value || typeof value !== 'object') return;
  if (typeof value.assetId === 'string') manifestRows.push(value);
  for (const child of Object.values(value)) walk(child);
}
walk(manifest);
const byId = new Map(manifestRows.map(row => [row.assetId, row]));

function category(row) {
  const id = row.assetId;
  const owner = row.owner.toLowerCase();
  if (/^VEG|^FX-02|tree|foliage/.test(id + ' ' + owner)) return 'vegetation';
  if (/^TER/.test(id)) return 'terrain';
  if (/^ANI/.test(id)) return 'animal';
  if (/^TLS/.test(id)) return 'tool';
  if (/^INF/.test(id)) return 'infrastructure';
  if (/^INT/.test(id)) return 'interior';
  if (/^HOM|^SHD/.test(id) && /roof|facade|wall|foundation|door|window|entry/.test(owner)) return 'building';
  if (/^HOM|^SHD|^WRG/.test(id)) return 'prop';
  if (/^FRM/.test(id) && /cucumber-stage/.test(owner)) return 'crop';
  if (/^FRM/.test(id) && /fence|gate/.test(owner)) return 'fence';
  if (/^FRM-09/.test(id)) return 'service-prop';
  if (/^FRM/.test(id)) return 'prop';
  if (/^LST/.test(id) && /chicken|rooster|hen|chick/.test(owner)) return 'animal';
  if (/^LST/.test(id) && /fence/.test(owner)) return 'fence';
  if (/^LST/.test(id)) return 'prop';
  if (/^DEC/.test(id) && /stone|boulder/.test(owner)) return 'rock';
  if (/^DEC/.test(id)) return 'prop';
  if (/^WAT-14/.test(id) || /^WAT-13/.test(id)) return 'mechanical';
  if (/^WAT-06|^WAT-07/.test(id)) return 'rock';
  if (/^WAT-02|^WAT-03|^WAT-08|^WAT-09|^WAT-10|^WAT-11/.test(id)) return 'water';
  if (/^WAT/.test(id)) return 'infrastructure';
  if (/^PSL/.test(id) && /fish|bala-bala|tutug|meal|coffee|tea|bait|seed-package/.test(owner)) return 'food-item';
  if (/^PSL/.test(id) && /tree|canopy|foliage/.test(owner)) return 'vegetation';
  if (/^PSL/.test(id)) return 'prop';
  if (/^WRG/.test(id) && /coffee|tea|meal/.test(owner)) return 'food-item';
  if (/^WRG/.test(id) && /roof|facade|counter|shelf/.test(owner)) return 'building';
  if (/^WRG/.test(id)) return 'service-prop';
  if (/^FX/.test(id) && /rain|fog|steam/.test(owner)) return 'ambient';
  if (/^FX/.test(id)) return 'vegetation';
  return 'prop';
}

const overrides = new Map([
  ['FRM-09', {
    labStatus: 'LAB_STATE_OVERRIDE_PENDING_RUNTIME_QA',
    legacyBindingStatus: 'EXISTING_NURSERY_PROP_INSTANCE_RETAINED',
    spatialContractStatus: 'MEASURED_IN_LAB_AND_DOCKER',
    note: 'The proposed tile differs from the canonical scene. Preserve the active nursery placement and model interaction.'
  }],
  ['LST-13', {
    labStatus: 'FIXTURE_ONLY_NO_ACTIVE_LEGACY_TARGET',
    legacyBindingStatus: 'NOT_BOUND_TO_CURRENT_LEGACY_WORLD',
    spatialContractStatus: 'BLOCKED_OUTSIDE_ACTIVE_WORLD_BOUNDS',
    note: 'The intake fixture is at tile 43,15; the current Legacy field is 32x16. No compost interaction exists in the active Legacy model.'
  }],
  ['WAT-14-CLOSED', {
    labStatus: 'DOCKER_INTEGRATED_VISUAL_REVIEW_REQUIRED',
    legacyBindingStatus: 'DIRECT_IRRIGATION_STATE_CONSUMER_MATCH',
    spatialContractStatus: 'INHERITS_EXISTING_20X20_CANVAS_REGION_PENDING_RUNTIME_QA',
    note: 'Existing irrigation model state selects the closed faucet art; Lab override preserves the renderer coordinates, layer, interaction and model.'
  }],
  ['WAT-14-OPEN', {
    labStatus: 'LAB_STATE_OVERRIDE_PENDING_RUNTIME_QA',
    legacyBindingStatus: 'DIRECT_IRRIGATION_STATE_CONSUMER_MATCH',
    spatialContractStatus: 'INHERITS_EXISTING_20X20_CANVAS_REGION_PENDING_RUNTIME_QA',
    note: 'Existing irrigation model state selects the open faucet art; Lab override preserves the renderer coordinates, layer, interaction and model.'
  }]
]);

async function mapLimit(items, limit, fn) {
  const result = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      result[index] = await fn(items[index]);
    }
  }));
  return result;
}

const rows = await mapLimit(intake.rows, concurrency, async row => {
  const sourcePath = join(mastersRoot, row.sourceFile);
  const record = byId.get(row.assetId);
  let observedSha256 = null;
  let sourcePresent = true;
  try {
    observedSha256 = createHash('sha256').update(await readFile(sourcePath)).digest('hex');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    sourcePresent = false;
  }
  const special = overrides.get(row.assetId);
  const profile = category(row);
  return {
    assetId: row.assetId,
    owner: row.owner,
    sourcePath: `game-assets/candidates/environments/psl02/production-masters/${row.sourceFile}`,
    sourcePresent,
    sourceSha256: observedSha256,
    manifestSourceSha256: record?.sourceSHA256?.toLowerCase() || null,
    sourceHashVerified: Boolean(observedSha256 && record?.sourceSHA256 && observedSha256 === record.sourceSHA256.toLowerCase()),
    sourceDimensions: row.canvas,
    alphaBounds: row.alphaBounds,
    intakeDisposition: row.disposition,
    proposedTile: row.proposedTile,
    activeFootprint: row.activeFootprint,
    positionMismatch: row.positionMismatch,
    requestedSpatialProfile: profile,
    intakeRuntimeSize: row.runtimeSize,
    intakeGroundAnchor: row.groundAnchor,
    labStatus: special?.labStatus || (sourcePresent ? 'SOURCE_PRESENT_OWNER_BINDING_AND_SPATIAL_CONTRACT_REQUIRED' : 'BLOCKED_SOURCE_FILE_MISSING'),
    legacyBindingStatus: special?.legacyBindingStatus || 'UNVERIFIED_DO_NOT_INFER_FROM_NAME',
    spatialContractStatus: special?.spatialContractStatus || 'NOT_MEASURED_IN_RUNTIME',
    note: special?.note || null
  };
});

const reviewRows = rows.filter(row => row.intakeDisposition === 'REVIEW_REQUIRED');
const counts = {
  intakeCandidates: rows.length,
  owners: new Set(rows.map(row => row.owner)).size,
  selectedIntakeRows: rows.length - reviewRows.length,
  reviewRequiredRows: reviewRows.length,
  sourcePresentReviewRows: reviewRows.filter(row => row.sourcePresent).length,
  missingSourceReviewRows: reviewRows.filter(row => !row.sourcePresent).length,
  sourceHashesVerified: rows.filter(row => row.sourceHashVerified).length,
  sourceHashUnverified: rows.filter(row => !row.sourceHashVerified).length,
  labIntegratedStateRows: rows.filter(row => row.labStatus === 'DOCKER_INTEGRATED_VISUAL_REVIEW_REQUIRED').length,
  noActiveLegacyTarget: rows.filter(row => row.labStatus === 'FIXTURE_ONLY_NO_ACTIVE_LEGACY_TARGET').length,
  categoryCounts: rows.reduce((acc, row) => (acc[row.requestedSpatialProfile] = (acc[row.requestedSpatialProfile] || 0) + 1, acc), {})
};

const report = {
  schemaVersion: 1,
  status: 'RECONCILED_INVENTORY; PER_ASSET_OWNER_BINDING_AND_VISUAL_APPROVAL_REMAIN_SEPARATE_GATES',
  generatedAtUtc: new Date().toISOString(),
  sourceIntake: 'docs/game-dev/evidence/psl02-codex-intake-20261207.json',
  sourceManifest: 'game-assets/candidates/environments/psl02/production-masters/manifest.json',
  spatialProfiles: 'docs/3d/ASSET_SPATIAL_PROFILES.json',
  machine: { hostname: process.env.COMPUTERNAME || null, logicalCpuCount: cpus().length, ioConcurrency: concurrency },
  elapsedMs: Math.round(performance.now() - start),
  peakRssKiB: process.resourceUsage().maxRSS,
  counts,
  rows
};
await writeFile(outputPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ outputPath, counts, elapsedMs: report.elapsedMs, peakRssKiB: report.peakRssKiB, machine: report.machine }));
