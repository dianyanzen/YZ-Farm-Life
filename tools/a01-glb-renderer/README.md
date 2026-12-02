# A01 GLB animation prototype — 2026-12-02

Status: experimental, not approved runtime. Source GLB: game-assets/candidates/characters/A01-v2/rigged-3d/20261202/yanzen-master-v2-rigged.glb
SHA-256: f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53

Chat prototype produced 48 individual Walking RGBA PNGs, 512x512, 12 per direction. Local recheck: 48 unique SHA-256 hashes, all RGBA and 512x512. Binary frames are not yet uploaded to this branch. Visual fidelity, direction calibration, foot contact, licensing and runtime QA remain pending.

Use the experimental Python renderer in this directory with numpy, scipy, pillow and numba. It is model-specific, not a general glTF implementation. No Blender, database, spritesheet or atlas. GIFs are review-only, not runtime assets. Keep all existing masters and runtime assets intact.

Next: render Idle and Running using a shared camera calibration across clips; verify root motion, lighting, alpha, animation loop and identity. Target 32 Idle + 48 Running + 48 Walking candidate frames. Tester only under existing /lab after basic build/security/smoke; no new Vercel project. Official release gates remain unchanged. No deployment from this PR.
