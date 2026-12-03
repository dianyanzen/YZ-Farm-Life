# YZ Farm Life visual and asset standard

## Creative direction

The player begins on a fictional farm in Kelurahan Pasirluyu, Kecamatan Regol, Kota Bandung. The game draws on the warmth and readability of classic farming RPGs, especially Harvest Moon, while maintaining original Sundanese artwork and cultural identity.

The direction agreed on 3 December 2026 is high-resolution stylized chibi: compact adult characters, miniature architecture, rounded vegetation and animals, readable furniture and simplified tools. High resolution is an asset-quality requirement; realistic anatomy and architectural dimensions are not the target. Keep functional roads, watercourses, bridges, doors and collision logically connected. Existing dialogue portraits retain their established appearance. Do not translate or redesign player-facing content as a consequence of this visual decision.

The new art direction remains a design target. Validate character-to-world proportions in the existing Tester lab before mass production. A 25-degree orthographic camera and the existing 3D-to-2D rendering pipeline are starting points for calibration, not evidence of final runtime approval. Do not automatically change the existing logical grid, collision, NPC identities, mechanics or saves.

Visual motifs include shallow irrigation channels, cucumber trellises, wet and dry paddy plots, compact kampung lanes, modest rooftops, fruit crates, food stalls and urban building silhouettes. Never duplicate Harvest Moon's proprietary characters, map layouts, sprites or UI.

## Individual asset ownership

The 24 November 2026 rule requires a distinct file for every entity, animation frame, NPC expression, tile, furniture item, building and effect. No spritesheets, atlases, combined-source cutting/cropping, shared files across entities or instances, or runtime atlas packing for new production. Preserve legacy assets until migration, QA and rollback are complete. Keep Yanzen's body scale and foot anchor consistent across animations. See [Atomic Assets & Yanzen Scale Standard](./ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md) and [yz-farm-atomic-assets](../../.agents/skills/yz-farm-atomic-assets/SKILL.md).

## Existing technical baseline

- The historical portrait-mobile target is 288 × 512 internally; the earlier 480 × 320 Canvas prototype remains a baseline, not proof of current implementation. Verify current renderer and movement contracts.
- Logical world tiles are 20 × 20 px; verify actual runtime. See [World Scale](WORLD_SCALE_AND_PROPORTION_STANDARD.md). Maintain compatible top-down/three-quarter structures and orthogonal movement until a reviewed migration.
- The legacy idle frame is 24 × 32 px with four cardinal directions. Lock body height and foot pivot across differing frame sizes. High-resolution masters and logical display sizes are separate.
- Historical animation guidance was idle 1–2 frames, walk 4–6 per direction, interact 2–4 and farming actions 3–6. Use the current canonical animation manifest for implementation rather than these early targets.
- Keep approved dialogue portraits and expressions. Follow [ACTIVE_NPC_PORTRAIT_STANDARD.md](ACTIVE_NPC_PORTRAIT_STANDARD.md), including the owner's Widi selection and individual expression files. Do not publish private reference sheets (including the historical 1122 × 1402 format).
- Palette: warm greens, wet-soil umber, beige stone, muted terracotta, rain-blue and neutral urban materials. Distinguish wet and dry soil by shape or pattern as well as color. Ensure dialogue and UI contrast.
- Existing pixel tiles use nearest-neighbor filtering and integer camera rounding. Avoid shimmer and blur. Evaluate HD rendering separately in the lab; do not silently replace production filtering.
- Layer order: terrain → paths/water → soil/crops → props → characters → foreground → interaction → HUD → YZ Phone.
- Reflect Bandung's tropical rainy and relatively drier periods, not obligatory temperate seasons or snow. Use sourced local landmark references without unauthorized logos or proprietary map tiles. Distinguish real location names, fictional streets and invented establishments.

## Asset harmonization

Compare silhouette, character proportions, roof projection, material, line weight, lighting and palette before combining assets. Redraw only genuinely incompatible elements. Normalize logical scale against the verified grid, register world offsets, and export individual PNGs with alpha, manifests and source attribution. No cutting sheets or changing pivots per frame.

## Performance targets

- Measure initial network transfer against the historical 5–15 MB budget; lazy-load location-specific portraits and assets.
- Keep masters outside public runtime delivery and optimize individual files without sacrificing readability.
- Load districts as separate scenes and asset collections rather than shipping all 30 on first load.
- Ensure four-direction movement, interaction targets and phone access work one-handed on mobile.

## Acceptance

Inspect readability in foliage and twilight, consistent actor scale, foot-based collision that excludes overhead sprites and tree canopies, camera framing at 360 × 800, 393 × 852 and 430 × 932 CSS pixels, and coherent orientation/walk cycles. Check the legacy pixel-art baseline at 2×–4× nearest-neighbor scaling and the HD candidate at intended display size. Do not admit copyrighted Harvest Moon images or restricted third-party assets.

Compare a small set of characters and environment objects in context before establishing the production standard. No asset replacement, gameplay redesign or deployment is authorized by this document alone.
