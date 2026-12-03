# Sample work order — A01 Walking
Scope: experimental only. Read AGENTS.md and game-assets/catalog/yanzen-identity-v2-plan.json. The inspected main baseline confirms 24x32, [12,30] and candidate-only status. Never modify active artwork or deploy.
1. Run the technical smoke sample using actual Blender:
   blender -b --python-exit-code 1 --python .agents/skills/yz-character-studio/scripts/smoke_blender.py -- /tmp/yz-character-studio-smoke
   On Windows choose an output directory outside public/ and use the installed Blender executable.
2. Inspect fixture.blend, 24 PNGs and report.json. The fixture checks only native Blender rendering, armature binding, keyed closure, PNG dimensions, transparency and hash inventory. It intentionally has simple rigid-weight parts and procedural FK; no IK, actual A01 fidelity, foot lock, topology or artistic PASS is implied.
3. Use the provided four-view A01 references and portrait from game-assets/masters/characters/A01/identity-v2/ where available; enumerate exact paths and hashes. Compare to the supplied A01_Blender_V1.zip only as a reference/projection prototype, not golden master. Resolve bag side before production; if contradictory mark REVIEW_REQUIRED.
4. Build proper base mesh, sculpt and retopology, modular garments, UV/material, rig and deformation proof in a separate experimental .blend. Follow pipeline.md. Install audited compatible add-ons on Server 7 if needed; document versions and licenses.
5. Only after reference and deformation checks, create Walking with real contact/down/passing/up phases, foot IK/locking and secondary bag movement. Render 24 source samples per direction and compare 6 runtime review samples per direction (verify actual contract first). Compare at 24x32, 48x64, 96x128, fixed scale/pivot; individual candidate PNGs only.
6. Record exact commands, hashes, stage statuses and native-size playback for owner review. No asset admission, merge of artwork, or Vercel deployment.
