# A01 locomotion calibration experiment

Status: PARTIAL / NOT_ADMITTED. Reuses the existing ContactIK sampler, scale registry, runtime WalkPath and PSL-02 experiment directory. Source GLB is the committed ContactIK 14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079. FootLock and post-merge package remain unavailable; nothing here reconstructs or impersonates them.

## Verified mismatch

field-engine.ts uses distance / 1.35 or 1.8 tiles and six phase slots. walking.ts uses 150/95 ms per 20px tile. The existing standalone PSL-02 lab instead uses 230/140 ms and position easing; its prior playback is not equivalent to runtime speed. Registry scale is 220 * 29/331 = 19.274924 logical px/model unit, HD multiplier 2. No physical metre scale is established. Ground depth projects with sin(25 degrees), vertical height with cos(25 degrees); projected silhouette height is not a ground stride.

ContactIK CPU sampling fits forward root speed from horizontal-hip-compensated toe-joint velocities only while both endpoints have foot-weighted minimum height <= .02 model units. Fit yields walking 19.418638 and running 40.923521 ground logical px/full cycle, not historical FootLock 17.357843/36. Source durations are 1.033333302/0.633333325 seconds. Source-cadence compatible horizontal speeds are about 18.79/64.62 px/s. Holding 133.33/210.53 px/s, fixed anatomy and source cadence simultaneously cannot also preserve fitted no-slip travel. Two steps per cycle is a stated alternating-gait convention, not an independently counted contact-event result.

## Implementation and execution

calibrate_locomotion.py hashes the source, rejects non-LINEAR tracks, reuses the existing Model and records 241 samples per clip, knees, contact threshold sensitivity, hip displacement and fitted stride. The isolated phase module makes source-time, existing six-slot, distance eight-slot and projected-stride clocks explicit. No gameplay speed, model geometry or sprite scale changes. Existing mode is a six-slot phase simulation sampled from eight ContactIK sprites, not the original legacy runtime artwork. Distance mode uses 27/36px references. Calibrated mode uses the measured candidate stride and direction projection.

Browser measurement uses actual WalkPath to cover 200px, with 1280x900 desktop and 390x844 mobile viewport emulation. Eight source sprite slots remain unchanged. Contact metric is mean/max absolute consecutive left toe-proxy displacement while sampled endpoints are near ground within one cycle. It is NOT bilateral physical slip, RMS, a continuous-contact proof or a fair contact-duration-normalized score. Source sampling sensitivity and knee ranges are in calibration.json. Full event segmentation, toe/heel roll, joint angular velocity and start/stop/turn analysis remain outstanding.

Final browser run: 32 mode/direction/device records, exact 200px, no page errors or outbound requests. Numeric results are in evidence/a01-locomotion-calibration/playback.json. Real requestAnimationFrame timing and local videos were captured. Screenshot inspection showed corrupted/illegible canvas output despite successful JS checks; visual continuity verification FAIL/UNRESOLVED. Do not treat screenshots or videos as visual approval. Earlier harness attempts failed CSS/DOM handling and were not accepted. This is an isolated fixture, not live Canvas/Phaser game admission.

Directional calibration lowers some measured walking toe increments but increases cadence, especially projected depth; running improvement is not established. No production correction is justified by this partial result. The smallest verified correction delivered is unit-explicit experimental phase calculation and equivalent runtime movement measurement. Fundamental source-speed incompatibility remains. Proposed source-cadence speed changes above are experimental comparisons only, not applied gameplay decisions.

## Reproduction

From repository root, using the existing CPU Worker Python environment with numpy/scipy/Pillow:

```
python tools/a01-glb-renderer/a01-v3-pilot/calibrate_locomotion.py . tmp/locomotion-calibration
node tests/game-locomotion-calibration.mjs
node scripts/deploy/measure-a01-locomotion.mjs tmp/locomotion-calibration
```

Browser uses CHROMIUM_PATH when supplied, otherwise existing Chrome/Edge or Playwright Chromium. No installs. Videos and screenshots remain local pending rendering diagnosis; JSON and all necessary new sources are committed. Source manifest uses pinned Git bytes because Windows checkout line endings alter its raw digest; local JSON must match and every PNG SHA256 is checked. Test passed ground/screen conversion, source/distance clocks and invalid input rejection. Strict release validators unchanged. No deployment.
