# PSL-02 visual review

The browser candidate is `PSL02-Playable/lab/psl02/`, based on YZ Farm Life source revision `6f5648245aa960ab388d63bb03d5067c23e4a3d2`. It runs the existing World V2 Canvas lab. The original scene, farm actions, pathfinding, object footprints, interaction targets and movement core are byte-identical to the input. The calibration remains 1920 × 960 world pixels, 40-pixel tiles and a 58-pixel standing character at the existing 25-degree camera.

The pass updates the road, river, bridge, approaches to the farmhouse and shed, yard foliage, and live player status and minimap. The interactive seedling tray, compost basket, faucet and tank occupy their original tiles. Four individual shade trees replace geometric previews at their existing locations. The farmhouse pot and shed woodpile are decorative attachments inside the existing base footprints. Existing character, house, shed, warung, chicken coop, feeder and portrait art is retained.

All 13 new native ImageGen masters are in `Masters/`. Their owners, hashes, alpha bounds, anchors and runtime dimensions are recorded in the phase provenance files. The ground materials are individually resampled to their runtime dimensions. Gameplay crops use 192 existing owner-specific images, a fixed ground anchor, and stage-dependent render scales. All 192 visible bounds passed the plot-fit check.

## Verification

- `playable-integrity.json` records 456 files, 352 validated texture rows and the unchanged core hash.
- `Playable-Visual-QA/summary.json` records 22 rendered screenshots and desktop mouse and simulated mobile touch runs through tilling, planting, four growth stages, watering, harvest and irrigation. It also verifies the live minimap marker and all 48 reachable plots.
- `Playable-Smoke-QA/summary.json` records the browser smoke suite. The isolated harness changes the two inventory expectations to 456 files and 352 textures. It exercises the existing source assertions, including camera bounds, no wheel or pinch zoom, invalid-manifest rejection and zero external requests.
- `crop-scale-QA.json` records the crop alpha-bound measurements.
- The input and earlier variants remain available independently of this candidate.

## Open review decisions

Owner visual approval and publication clearance remain pending. The upper yard has more open space than the reference and the larger vegetation, perimeter fencing, and the shoreline props can still be refined. Crop and soil files away from the painterly sample plot remain review-quality fixtures. A full production animation set, integrated Phaser checks, physical device tests and release validation are outside the verified local Canvas results. The existing Tester deployment is unchanged.

## Reproduction

Use a fresh directory copied from `YZ-PSL02-Visual-Review`. Apply the HUD, world surface and waterways scripts in that order. Install the `road`, `props`, and `waterways` art phases using `install-art.py` and the preserved masters. Apply `apply-crop-scale.mjs`, then install the `trees` and `yard` art phases. Run `verify-integrity.py` against the baseline and the rebuilt directory. The additional file paths and SHA-256 values in the integrity output are the arguments to the existing local capture runner. The loopback preview record identifies the current package and can be used for local visual review.
