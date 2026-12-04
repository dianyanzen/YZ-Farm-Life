# A01 V3 gait reconstruction pilot — Scientific Motion / Authoring Studio

Status: CONTACT_PHASE_PILOT_PASS / WALK_TRAJECTORY_REVIEW_REQUIRED / NOT_ADMITTED. The two experimental locomotion candidates derive from ContactIK SHA256 14e01246f5209eaddd6ff1987ce9d282a28809c905e47b02e7ae1511a85d4079, the exact baseline used by the Studio. No activity, hoe-impact, seat or runtime master is replaced. These are corrective experiments on the source clip, not new motion capture or fully authored key poses.

## Actual implementation and measurements

Sample both clips at 120Hz (125 walk / 77 run incl. endpoints). Provisional stance phase intervals inferred from source ankle motion: walk L .29–.84, R .79–1.34; run L .27–.53, R .77–1.03 (phase wraps at 1). Smooth periodic hip-height correction, bilateral two-bone IK retaining bone lengths and foot orientation, floor clearance target .005 model unit. V2 additionally fits a common in-place toe forward-velocity proxy, blends horizontal trajectory correction, and caps knee included angle at 175 degrees when IK solves the leg. This is a provisional geometric constraint, not a clinical limit. Original upper-body tracks, clip timing, idle, mesh, texture, morph and BIN prefix unchanged; seven modified tracks per locomotion clip (hips translation, six leg rotations), appended new accessors. Scale and camera remain fixed.

| Metric (120Hz; near-ground threshold .02 model unit) | Baseline walk | V1 walk | V2 walk | Baseline run | V1 run | V2 run |
|---|---:|---:|---:|---:|---:|---:|
| Left near ground % | 20.16 | 62.90 | 62.10 | 19.74 | 26.32 | 27.63 |
| Right near ground % | 42.74 | 66.13 | 66.13 | 30.26 | 31.58 | 30.26 |
| Neither near ground % | 41.94 | 0 | 0 | 50 | 42.11 | 42.11 |
| Both near ground % | 4.84 | 29.03 | 28.23 | 0 | 0 | 0 |
| Toe velocity residual RMS proxy (model units/s) | .2960 | .8058 | .7411 | .7212 | .8040 | .5764 |

V2 Running residual proxy improved ~20% from baseline; Walking residual remains worse, so do not mark locomotion biomechanics approved. Proxy compares different near-ground intervals and uses an inferred speed, not measured actual slip. Contact results depend on threshold: at .01, V2 walking still has 24.19% neither-near-ground, running 48.68%. No force, dynamic balance, anatomical approval or physical unit inference. V2 selected for preview, not release.

Reloaded V2 candidate SHA256 89d0021a0bcbffac13de28721c39c031a028f1ab74aafe8b0f7757adbd6c1394. All active tracks finite, increasing times, quaternion norm error <1e-5; idle animation JSON and base geometry/material/skeleton verified identical. Additional 240Hz sample test: walk neither near ground .02 threshold 0%, min mesh y .0046280; run 42.76%, min mesh y .0043700. Max loop endpoint displacement after horizontal hip removal walk 6.65e-7, run 2.18e-7 model unit. Source idle seam unchanged. Rendered all 80 individual 512x512 RGBA frames (16 idle, 32 walk, 32 run), 25 degree camera, 220 texture px/model unit, anchor 256/448. All hashes, dimensions and alpha bounds verified. Before/after GIFs use identical source times and scale. No browser/runtime, self-collision, Khronos, center of mass, physical balance or visual approval.

## Handoff

Local YZ_A01_Gait_Reconstruction_Package.zip (97 files, integrity PASS) SHA256 1d9c83ff71d8512fc4716ac31726ce660e3744d6b64386b61bfc1aa20f055b16. Includes V2 GLB, 80 preview sprites, both reconstruction scripts, pinned renderer, comparison script, reports, GIFs and reproduction README. V1 binary not bundled but reproducible. V1 script SHA256 b6d103356bf5b298d2f2998214d2a597f589e6b380e6fbce3eaea655cee08b6c; V2 script SHA256 9ae7a846d9479820ebdd527becfe5a80845d77055295f10625cb0b4285ddcc7f; V2 QA SHA256 ec369c12fedd317a2cee309e0a83166a733e70103591813921836d5abb2a94ff; reloaded QA SHA256 f78a702031e04d04d870f822be165e559f6b651ac3ea0193609e930d7f926cd7. Source and binary remain local, documentation only committed. Studio HTML not changed in this checkpoint.

Next P0: define real contact points on sandal sole and fixed stance windows; compare matched intervals at one calibrated runtime speed; add authorable contact/down/passing/up key poses and position/rotation curves, then coupled foot-lock/hip solve and support estimate. Do not repeat simple vertical-only IK. Preserve Running flight and review gait style before mass rendering. Later reconcile verified locomotion tracks into latest activity candidate via a multi-morph-aware sampler. No Blender, Meshy, new branch, main merge or deployment.
