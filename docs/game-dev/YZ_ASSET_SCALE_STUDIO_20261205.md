# YZ Asset Scale Studio — offline comparison workbench

Date: 5 December 2026. Status: SCALE_PREVIEW_ONLY / NOT_ADMITTED. Owner agreed to a shared visual scale comparison. This is a companion to the existing unified YZ Animation Studio, not another game runtime or a deployed service. The existing registry and master scale profiles remain authoritative; this preview does not redefine them.

## Source and scale

Source main 1713ada09f6b639c1b35e9199197850e62969cee. Read A01 V3 scale registry (blob d76b92663cb93873452d7ee5120f79230c656c92), asset-scale-profiles-v1.json (4d3a22b3d9fc2a10cfcfe97d115967604532d4f8), Master Asset Scale Standard and Held Item Scale Standard. Fixed H=58 HD px, tile=40 HD px, camera elevation 25 degrees, texture-to-HD 58/331. No pose-dependent scaling or metre inference. Footprint is a separate top-down view. The shared preview baseline aligns visible bounds for comparison only; it does not establish actual ground contact or runtime pivots.

28 comparison entries: six display actual source assets or a trial transform (A01, two tool blockouts, two legacy tools and one 80% legacy watering-can trial); 22 are explicitly target-only dimension diagrams, including provisional sickle length. This is not a completed measurement registry for all assets. Actual FootLock Idle sprites are checked against the pinned manifest, source GLB SHA256 054db57b4ec9294749a308bec8cd6a87b20c99e2bccbd04d9e2374c1644f8b8a. Hoe and water blockout binaries and the two legacy source PNG Git blobs are verified against pinned hashes. Four directions for character and blockouts; legacy art has a labeled front-only fallback. Projection uses actual GLB vertices and simple triangle-rendered colors at the common camera/scale, not final PBR art.

| Front comparison | HD px |
|---|---|
| A01 visible alpha >50 | 26.459 x 58 |
| Hoe blockout projected geometry | 9.252 x 43.271 |
| Water blockout projected geometry | 22.066 x 16.270 |
| Legacy hoe visible | 26 x 26 |
| Legacy water visible | 30 x 18 |
| Legacy water uniform 80% trial | 24 x 14.4 |

Hoe length target 36–52 HD px in reference orientation. Can target 18–24 by 14–20 HD px in front reference; side foreshortening allowed. Old hoe 26x26 is a projected bounding box, not a measured shaft length. No physical tool contact or visual approval is implied. Prior HoeImpact contact result remains preserved. Target-only ranges are not measurements of existing furniture, crops, animals or props.

## Executed checks and handoff

Standalone local HTML provides category comparison, common grid, aligned baselines, direction switch, 1–4x display-only zoom, source/target distinction and exportable JSON measurements. Chromium smoke at 1280x900 and 390x844 passed: four categories, four directions, four zoom levels, export of all 28 rows, no document horizontal overflow, aligned comparison panels, no external HTTP requests or JS page errors. Content was loaded with Playwright set_content, not live game/Tester. Source assets and animation unchanged.

Local YZ_Asset_Scale_Studio.html SHA256 b90cd10e20756d13b175e9cd62a2ae243f2decb2d2a1ae627d380cc212dfe23f. JSON report SHA256 f18b67c8902d02669afd0a6ede0488e7a6ff10f0177b72fc05cf7321f3b7a8f8. Development ZIP SHA256 876c82348f53ff580d13f346a61cc8a8fbdecb944a95a2a5fd16ce8439b39c7f, ZIP integrity PASS. Package includes builder, template, HTML, JSON, tests, screenshots and README. Implementation and artifacts are local; only this checkpoint document is added to main. No runtime, deployment, new branch or Meshy usage.

Next: consume the canonical registry directly in a generalized builder, inventory actual tool/held item, furniture and environment sources, measure consumer-specific placement and compare actual artwork at common scale. Add fixture support/pivot and contact checks in the Animation Studio. Do not infer size from transparent canvas or silently resize individual assets. Keep UI/audio domains separate. Calibrate A01 against actual environment before mass NPC production.
