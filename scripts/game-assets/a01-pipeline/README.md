# A01 deterministic pixel pilot

`render.py` draws one pose directly to one transparent PNG with Pillow primitives. It does not sample, crop, flip, or resize any master pixel. The four directions have explicit geometry. The existing 15 identity-v2 master files are inventoried in the candidate manifest by dimensions, RGBA mode, alpha bounds, and SHA-256; their visual QA remains a separate human review.

Run from the repository root:

```powershell
python scripts/game-assets/a01-pipeline/render.py
python scripts/game-assets/a01-pipeline/render.py --check
```

The current output is an isolated **neutral-idle review candidate** for down, left, right, and up. Each PNG is 24×32 RGBA with 29 visible rows and a foot-contact edge at Y=30. The nearest-neighbor enlargement at `docs/game-dev/evidence/A01-v2-pilot-preview.png` is a review aid only, not a game asset. Outputs live under `game-assets/candidates/`, not `public/` and not the runtime master directory.

Palette, geometry, anatomy, and pose coordinates are authored constants in the renderer. `left-step` and `right-step` shape parameters are present for iteration, but the remaining eight basic frames have **not** been rendered or approved. The four-frame preview is not proof of fidelity to the owner-selected master or visual approval. Do not activate, copy to runtime, or extend this into batch production until the pilot receives visual review.

This renderer is a deterministic low-resolution reconstruction workflow. It cannot preserve high-resolution texture detail pixel-for-pixel; keep the accepted 15 masters intact and review likeness, clothing details, strap visibility, face and proportions at native runtime size before any further production.
