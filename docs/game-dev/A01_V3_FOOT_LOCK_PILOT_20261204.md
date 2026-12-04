# A01 V3 fixed-stance foot locking pilot

Status: FIXED_STANCE_PILOT_ONLY / WALK_PHASE_CALIBRATION_REQUIRED / NOT_ADMITTED. Source GaitTrajectory SHA256 89d0021a0bcbffac13de28721c39c031a028f1ab74aafe8b0f7757adbd6c1394; baseline ContactIK 14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079. Final candidate SHA256 054db57b4ec9294749a308bec8cd6a87b20c99e2bccbd04d9e2374c1644f8b8a.

## Method and evidence

Read main src/lib/game/field-engine.ts: phase=walk.distance/stride, walk stride 1.35 tiles and run 1.8 tiles. With 20 logical px/tile, 29/331 texture-to-logical and 220 texture px/model unit, reference cycle travel 27/36 logical px. These are distance phase references, not measured instantaneous world speed. Hold the previous source-inferred stance windows fixed across comparisons. Identify low strongly foot-bone-weighted bind vertices (3 left, 5 right); mean positions are a sparse landmark proxy, not a force/sole-pressure measurement. Remove horizontal hip displacement and fit constant world landmark x/z against uniform virtual root travel. Bilateral IK, smoothed limited vertical hip correction, unchanged foot orientation and upper body. Test two stride references per clip (existing, fitted), compare all options at 120 Hz and re-sample 240 Hz before accepting.

| Clip / trial | Logical px per cycle | ContactIK residual RMS | V2 residual RMS | New residual RMS (all 120Hz, same scheduled windows) | New dense floor minimum | Decision |
|---|---:|---:|---:|---:|---:|---|
| Walk existing | 27 | .550785 | .550091 | .032095 | -.0118085 | REJECT inter-key penetration |
| Walk fitted | 17.357843 | .239489 | .173760 | .001337 | .00258666 | SELECT pilot |
| Run existing | 36 | .518872 | .499610 | .001652 | .00428458 | SELECT pilot |
| Run fitted | 36.881312 | .511680 | .512652 | .001704 | .00428318 | Not selected |

Residual units model-unit/s; no physical metre inference. Reloaded selected GLB at 240 Hz: walk residual .02275463, neither-near-ground 0% at .01 and .02 thresholds, floor .002586659, max landmark drift from mean .00104454/.00009899; run residual .02844974, neither-near-ground 35.5263% at .02 and 40.7895% at .01, floor .004284587, drift .00023565/.00031486. These are sampled estimates, not continuous collision proof. Hip drop max selected walk .018877, run .035538 model unit. Existing walk stride was rejected despite good key samples: 240Hz discovered between-key penetration. Do not ship it. Fixed same-time render comparison does not show equal world displacement. The fitted walking phase needs 17.36 logical px per cycle (0.868 tiles) instead of 27; movement speed and game mechanics remain unchanged. Actual runtime playback, discrete sprite slip, heel/toe roll, self-collision, visual anatomy, balance dynamics and Khronos remain NOT RUN. No full-body mass estimate or new reference motion authoring.

Original BIN prefix, geometry, mesh, material, textures, nodes, skin and Idle animation verified identical; finite tracks, increasing times, normalized rotations checked. Exported 80 individual 512x512 RGBA sprites at 25 degrees, 220 texture px/model unit, anchor 256/448; all file hashes and alpha bounds/dimensions match manifest. Standalone preview GIFs compare V2 and selected pilot.

## Local handoff

YZ_A01_FootLock_Package.zip: 96 files, ZIP integrity PASS; SHA256 e7d5a40dd9304f49b309bbd442b4bb1c91f680245d47e5f0752097c28b63fd85. Source foot_lock.py SHA256 214185e20e545deb86f5588dee4e6dab7010d233ccfcbada9b8bc0d8d2016a6d. QA SHA256 341e8c6718c21eef9d529383c227775ea085567ee43e22346c8c035f762e1abd. The second solve process timed out after candidate output but before final report; separately reloaded and checked both clips at 240Hz, and packaged exact scripts, captured log, finalizer, report, preview and selected GLB only. Source and binary package local, not uploaded by this documentation checkpoint. No main merge, new branch, deployment, Blender or Meshy. Next: distance-driven candidate phase in isolated existing lab, compare actual sampled sprite trajectories at fixed speed, then estimate support and mass; reconcile only verified tracks with latest activity candidate.