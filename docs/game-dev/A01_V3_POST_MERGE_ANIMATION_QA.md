# A01 V3 post-consolidation animation checkpoint

Owner authorized source consolidation to main, then continued animation QA. PR #20 merged at 19e99dcb36155b6538e133a8df3cdb395a08983a (23 candidate commits; 134 added files; no runtime or deployment configuration changes). Candidate head 050b4ce34aae1608a7b7f153fdc46a7b94c5ddf0 is an ancestor. Vercel Git deployment disabled. This is not release approval; Issue #10 remains open.

## Executed local QA after merge

Combined latest HoeImpact (9bb868474b8c7c0990bda7ab29d93becb9f8ab990d725b6d435938dc8007d462) with FootLock (054db57b4ec9294749a308bec8cd6a87b20c99e2bccbd04d9e2374c1644f8b8a). Verified base attributes, index data, bind matrices, nodes/skin, first morph, all untargeted locomotion tracks and effective three-target weights. Appended 14 locomotion tracks only. Eight other clip JSON entries, original activity BIN prefix, base mesh, all three morphs and materials retained. Candidate SHA256 134c9a21cfa53652b009150c0dfab4d5c6d8acdf70d186a09fd94bb5b9ba6fa5. All 490 active tracks have finite values, increasing input times, correct output cardinality and rotation norm error <= 5.97e-8.

All 10 clips sampled with explicit STEP/LINEAR semantics and three morph deltas. 912 samples: 153 run, 249 walk, 481 idle, 29 activity keys. Minimum body plane height positive in every clip. Walk .0025866594, run .0042845875, idle .00010003 model units; minimum across seven activities .0008340854. This is a sampled floor-plane check, NOT support/fixture contact, anatomical approval or continuous collision proof. Idle endpoint mesh displacement remains .002523595 model units. Seven activity clips still discrete STEP, five planned action groups remain missing. Local executed source and report are in the handoff; the sampling audit was also authored into main at 04526851dddfee1974be6e8080e90973e12e2701. Remote script not independently executed.

## Distance-driven playback blocker

Read walking.ts at merge SHA: STEP_MS=150, RUN_STEP_MS=95, distance budget in tiles. At a 20 logical-px tile, steady cardinal movement is 133.33 and 210.53 logical px/s. With candidate cycle distances 17.357843 and 36, cycle periods are .130184 and .171 seconds. Compared with source clip periods 1.033333 and .633333 seconds, playback multipliers would be 7.9375 and 3.7037 respectively. The proposed walk cadence would exceed run cadence; do NOT activate either phase change by assuming a technical foot-lock pass establishes natural motion. Preserve gameplay; compare candidate cadence and visually calibrated movement profiles in an isolated lab before requesting any material gameplay speed change.

All 80 FootLock sprite hashes, dimensions and alpha bounds verified. Sparse sandal-landmark drift in ground-plane logical px, using floor(phase*N) held pose at uniform travel within matched stance windows (not actual screen/runtime slip):
| Clip | 8 rendered frames/cycle | 16 hypothetical | 24 hypothetical | 32 hypothetical |
|---|---:|---:|---:|---:|
| Walk max deviation from mean | 1.2185 | .7034 | .5333 | .2762 |
| Run max deviation from mean | 2.3639 | 1.1538 | .7507 | .5653 |
Higher counts sampled from GLB only, not rendered. At current speed, 8 slots already change theoretically 61.45 times/s (walk) and 46.78 (run); blindly increasing slots is not a fix at 60Hz. Actual runtime, turns, start/stop, perceptual cadence, Khronos, full prop contact and visual gates NOT RUN. No live modifications.

## Handoff

Local YZ_A01_PostMerge_QA_Package.zip, 11 files, integrity PASS; SHA256 b8e30caa37b8acdda1486ceec23c35d379bca7be7957a1bd8b1820ea7189e95e. Includes unified GLB, exact locally executed graft/sampling/discrete audit scripts, dependencies, reports and README. Raw GLB and remaining local scripts not yet uploaded; previous repository candidate binaries are historical. Reports SHA256 all_clip_qa 5a2ddfc29c6bcd68bbc418d04a26fcefbc84de0ea5568cc5dc144c3cc39d0f79; distance_phase_qa b40c62e7fc288bdc681a10ca4ca821dae4f290331d5c0a0d6b8d2d00aea0f4e5; unified_qa 92755b2aa7eb39b578d3a4bbe80e88dd382966e64c93b0e583d14f3a26c556f8. No claim all local outputs are in main.

Next: isolated playback comparison at fixed distances and source cadence, choose visual motion contract before changing actual gameplay; complete hoe preparation/recovery, water, seat/bed, eyes and remaining five action groups; native Khronos and actual desktop/mobile lab QA, then strict release checks. No additional Meshy/Blender use or deployment.