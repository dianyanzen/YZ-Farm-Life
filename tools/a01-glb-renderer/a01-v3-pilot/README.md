# Native A01 V3 pilot tools

Experimental, local-only source tools. Requires Python 3.12, NumPy, SciPy, Pillow and Numba (use existing Server 7 renderer environment/lock). No Blender or Meshy. A01-specific pinned input hashes, no general rig compatibility guarantee. Do not modify the original masters. Commands (run from this directory; supply real local paths and new outputs):

```sh
python repair_animation_bounds.py INPUT.glb OUTPUT.glb
python a01_procedural_hand_curl.py BASE.glb CANDIDATE.glb QA.json
python a01_foot_contact_ik.py SOURCE.glb OUTPUT.glb REPORT.json
python a01_morph_preview_renderer.py INPUT.glb OUTPUT_DIR
```

Hand curl requires GroundCalibrated_BoundsFixed; IK requires GroupedFingerCurl; renderer requires ContactIK. Each script has exact hash checks except the general bounds repair helper. Khronos validator remains a separate gate. The preview is a base-color pilot, not a production PBR renderer. The source scripts were syntax-checked in the handoff; no new full execution or runtime QA is implied. Never run Python with `-O` on these experimental scripts because they use assertions for checks.
