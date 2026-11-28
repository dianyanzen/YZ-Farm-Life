# Phase 7G — integrate individual pilot art (28 November 2026)

## Batch A checkpoint

GitHub main was `b29ca29` and the live Docker image was `ec5a7ab` at the start of this checkpoint. The atomic registry imports the existing Phase 7 pilot catalog as its canonical source. The audit resolved nine entries with zero manifest errors and twelve source findings requiring migration or classification. The eight plant stages belong to the Atlas reference gallery. Only the shed trim participates in the playable world. Registration does not mark all active assets as covered or runtime-approved.

The Docker build context now retains the Atlas HTML consumed by the asset tests. The release command requires both strict asset gates before running full QA and building. Motion strict still reports 144 missing slots. The existing nine visual reviews are retained. No artwork was produced in this batch.

Base f991b5fa3d4e55aa527faeef13c4a5602dc92900. Phase 7E originals (8 plant stage PNGs and one 200x12 shed trim) are connected in candidate source. No new crop/sheet export, no new artwork produced in this commit. Same-owner master and runtime pairs are intentional. Plant reference gallery now offers independent stage selector for Padi and Jagung, preserving 377 labels (30 districts, 151 subdistricts, 196 plants); other 194 plants retain legacy fallback, not compliant. No gameplay species introduced. Shed front trim v9 distinct from home; existing 200x12 placement, depth and collision layout unchanged. Old v7 remains rollback-only for shed, not deleted.

Verified: exact Git master blobs, 9 new runtime paths, 8 unique plant stage choices and full-image rendering (5-argument drawImage) in isolated JS DOM/Image double, legacy path retained, canonical labels unchanged. Deterministic catalog and category generators evaluated with Git tree + additions, 3069 media, 1584 unique blobs, 1485 extra paths, 169132077 bytes. Full checkout npm tests, browser, visual, collision, owner QA, deployment NOT RUN. Added source/runtime SHA assertions to existing tests.

Remaining: 144 legacy motion slots, 40 active expressions, 5 composite NPC interiors + fallback review, repeated placement ownership and procedural decoration, 776 plant stages across 194 species, full manifest and strict gate, cleanup approval and QA. Terrain 29 assets from f991b5f are integrated but not visual tested. Phase 7 remains OPEN. No asset deletions, no database/save/NPC changes, no deployment. Revert this commit for rollback.
