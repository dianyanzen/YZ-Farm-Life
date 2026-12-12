# Asset continuation — 5 December 2026

Working base: main `2251239e03fd241d7b51f3392215626fe603e705`. Read-only comparison: PR #21 checkout `966dadfb2099d9ea5087d0993c5c5e7ef38e3f49`. Changes below are local and uncommitted; PR integration remains outstanding. No provider tests, synchronization, deployment or visual approval performed.

## Completed

- Added `--rebuild-qa` to the existing NPC stager. It reconstructs 60 individual temporary exports from stored sources and verifies pinned source/export hashes, bounds and scale before writing each export. Catalog and approval states remain unchanged.
- `node scripts/game-assets/stage-npc-motion-candidates.mjs --rebuild-qa`: PASS, 60 reconstructed exports. `node scripts/game-assets/audit-npc-motion-candidates.mjs`: PASS, 60 candidates, zero blocked, zero production approvals.
- Existing motion contract/QA selector tests: PASS, 144 slots and 60 independent NPC URLs. Rendered integration and visual review remain NOT RUN.
- Fidelity audit now reports objective candidate-review, candidate-manifest, original and runtime-manifest hash checks independently of the visual decision. Added read-only `--root` selection for another checkout. Missing hashes/files and mismatches fail objective checks.
- `node scripts/game-assets/audit-asset-fidelity.mjs --root ../YZ-Farm-Life-pr21-sync --strict`: objective PASS 21/21; strict FAIL (exit 1), all 21 visual decisions pending. No review decisions changed.
- `node tests/game-asset-preservation.mjs`: PASS, including pending decisions with matching hashes, changed/missing originals, runtime mismatch and missing manifest hashes.

## A01 diagnosis

`node scripts/game-assets/audit-a01-stored-motion.mjs`: FAIL (exit 1), 59/84 technical passes, 25 blocked. Historical 72-slot scope excludes 12 basic slots: walk 24/24, run 11/24, weight 15/24, totaling 50/72 passes and 22 failures. The 22 are 13 run and 9 weight frames, with visible heights 25–27 px. Three additional basic candidates fail: right/02, up/01 and up/02. Fixed normalization remains `29/1407`.

Changing padding or translation cannot correct body height. Per-frame rescaling would violate anatomical consistency. Correct source artwork or an approved set-level calibration is needed; no source art, proportions, validator bounds or runtime speed changed. These measurements establish silhouette bounds, not anatomical correctness.

## Motion units and cadence

`WalkPath.distance` measures traveled tiles. `STEP_MS=150` and `RUN_STEP_MS=95` describe time per tile, not anatomical footfalls. At 20 logical pixels per tile, steady cardinal speed is 133.3333 and 210.5263 logical pixels per second. Stalls are clamped to 80 ms; these nominal rates do not describe stalled frames.

A stride cycle runs from one foot contact to the next equivalent contact of the same foot. A step runs between opposite-foot contacts. Two steps per cycle applies only to a complete alternating gait; confirm clip endpoints/contact events before using that conversion. Cycle frequency is speed divided by ground-plane distance per cycle. Footfall cadence is cycle frequency times measured steps per cycle. Playback multiplier is source cycle duration divided by target cycle duration.

The prior checkpoint's candidate distances 17.357843 and 36 imply cycle durations 0.130184 and 0.171 seconds, or approximately 7.6814 and 5.8480 cycles/s. Assuming two steps per full cycle gives approximately 921.8 and 701.8 steps/min. These are diagnostic implications, not approved human gait targets. Walk exceeding run cadence remains unresolved.

Keep GLB model units, ground-plane logical pixels, projected sprite pixels and screen pixels distinct. An orthographic projection shortens ground depth according to camera pitch; vertical body projection uses a different factor. Alpha height cannot establish ground-distance scale. Camera convention, fixed model-to-world scale, contact events and exact clip package must establish the conversion before calibration. No physical meter scale is established by legacy tiles or atlas cell dimensions.

## Remaining work

Integrate reviewed tool changes into draft PR #21 through authorized Git operations. Complete rendered NPC comparisons in Canvas/Phaser on desktop/mobile before production activation. Obtain source corrections for the 22 historical A01 failures and three basic failures. Recover the exact package identified in `A01_V3_POST_MERGE_ANIMATION_QA.md` or reconstruct with explicit new provenance; this run did not recover it. Runtime cadence, authenticated save/login, final visual approval and release gates remain blocked or unrun. Full qa:check was not repeated because its prior PASS belongs to PR #21 and this workspace is main; targeted modified-tool checks ran instead. ClassAI token usage is unavailable.
