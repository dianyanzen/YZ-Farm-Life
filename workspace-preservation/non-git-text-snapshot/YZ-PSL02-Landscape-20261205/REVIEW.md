# PSL-02 landscape and south plot review

This local Canvas candidate uses source revision `6f5648245aa960ab388d63bb03d5067c23e4a3d2` and the prior verified 456-file PSL-02 review as input. The installer checks the pinned input HTML and each texture hash. The resulting package contains 459 files and 355 unique reviewed texture hashes. The gameplay core is byte-identical.

Three independent native ImageGen scenery assets are grounded on existing non-walkable tiles. The banana plant anchors at the western boundary, the bamboo fence section at the northern boundary between the buildings, and the boulder on the west bank. They are depth-sorted with the existing Canvas draw order. The farm's southern plot `2,12` has individual tilled and watered ImageGen art, bringing the total to two plots with a painterly soil pair. All other plot art remains in the existing package.

The fully integrated preview passed the scoped browser smoke and the separate 28-capture desktop and simulated mobile visual run. The latter confirmed click/tap gameplay, the four crop stages, harvesting, turning irrigation on and off, 48 reachable plots, and the scenery anchors on blocked ground. The suites observed zero external requests. The local smoke harness changes only the expected bundle and texture counts to match the verified inventory.

Evidence is in `final-package-check.json`, `final-provenance.json`, `Final-Visual-QA/summary.json` and `Final-Smoke-QA/summary.json`. Native masters are under `Masters/`. For reproduction, copy the preserved prior bundle to an empty directory and run `install-landscape.py` with that bundle, the master directory and a new provenance path.

The west boundary and north fence are partial landscape coverage. Forty-six plots still use their prior review textures. Owner visual approval and release gates remain pending, and the public Tester deployment is unchanged.
