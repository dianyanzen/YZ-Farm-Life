# A01 V3 object attachment and hoe contact pilot

Status: ATTACHMENT_PREVIEW_ONLY / FULL_SHAFT_CONTACT_BLOCKED / NOT_ADMITTED. No GLB changes, runtime asset admission, or deployment.

## Actual execution, 4 December 2026

Source HandGrip candidate SHA-256 6d194b2cd5b0af971a3549944fa3e6489fb8a40248ace684db6c4438cc0b2e8a. Existing public/game/assets/characters/activities/held-hoe.png and held-water.png are the actual 15x15 legacy artwork, pinned Git blobs a5fa4ad79ec690a3ef69f2d8d5917056bd4d65e6 and d1f263585052df481fc70e0825e235fa56f9e6cb. No replacement artwork. The local attachment test used both exact sources, all 24 verified body frames, fixed texture conversion 331/29 px, camera 25 degrees, provisional shaft endpoints and handle pivot. It recomputed grip projections from the authored pose metadata, aligned the 2D shaft, and approximated foreground/background occlusion using the skinned character depth buffer. All 24 frames had opaque grip points, projected alignment within numerical precision, both foreground/rear prop pixels and no canvas clipping (minimum 7 px prop margin). Body files and GLB remained unchanged. Composited images are QA review only, not runtime art.

Visual review: legacy tools lack the HD character's detail; the hoe impact does not reach soil; the watering can has only one source view, its spout is incorrect in some directions, and -30 degree pour is a provisional 2D rotation. The 2D preview is not 3D prop collision or physical grasp validation. Original wrist extension proxy remains as high as 78.28 degrees.

## Full-length shaft feasibility search

Read-only diagnostic for Hoe_Pilot phase 2. Assumed shaft length 0.98 world unit, radius 0.018, head endpoint y=0.025, grip separation 0.19. Search 243 target configurations with variable shaft axis, head location, wrist twist and elbow pole. 21 satisfied the reach/error (<0.004 world unit), extension proxy (<45 degrees) and upper-arm change (<75 degrees) filters. All 21 failed the combined full capsule clearance and floor gate. No feasible candidate in this bounded search; no corrected GLB was emitted. This does not prove a solution is impossible. Next identify collision locations, optimize arm choices and torso/hip stance jointly, then fit actual shaft/blade and ground target. Do not weaken the gate merely to produce more sprites.

## Reproduction and traceability

Committed source blobs match executed local files:
- a01_object_attachment.py: 7e1b641d6e584ffcd012c1bb94f6c6e0918b889b
- audit_hand_grip.py: d7c5ded5186fd6d21adb75944aba730fdafeec7b
- a01_hoe_contact_search.py: ac2f38e57d62c77150520aedd3ec5130869eccb6

Run with existing Python dependencies from tools/a01-glb-renderer/a01-v3-pilot:
```
python a01_object_attachment.py PATH_TO_HANDGRIP PATH_TO_LEGACY_ACTIVITY_PNG_FOLDER NEW_OUTPUT_DIR
python a01_hoe_contact_search.py PATH_TO_HANDGRIP NEW_REPORT.json
```
HandGrip folder must contain the exact GLB, manifest and 24 body images from the previous handoff. Output directory/report must not exist. Attachment manifest SHA-256 5010cbe35f8257b1ec838511fda96d8298783ef7f97b797df852301514a5d38a; search report SHA-256 93334c02bea1bc05af777f67fbe6fa0128e6cf44e91e21c90cd9087a12ed0d8c. New local ZIP includes the scripts, 24 QA composites, contact sheet, manifests and exact legacy prop copies; SHA-256 de4b492c5b3494164275b447d0a7247c53ac75f360041923125ef6426be125a0. No binary upload or commit of the older HandGrip generator in this checkpoint. No new branches, credit usage or Actions runs. Khronos, real tool geometry, visual approval, browser/runtime QA remain blocked or not run.

Do not proceed to additional activity batches until actual tool-contact and wrist direction are reconciled. Keep character and tool artwork separate, and preserve original masters.
