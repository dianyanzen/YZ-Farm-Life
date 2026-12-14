# YZ Farm Life visual and asset standard

## Creative direction

The player begins on a fictional farm in Kelurahan Pasirluyu, Kecamatan Regol, Kota Bandung. The game draws on the warmth and readability of classic farming RPGs, especially Harvest Moon, while maintaining original Sundanese artwork and cultural identity.

The direction agreed on 3 December 2026 is high-resolution stylized chibi: compact adult characters, miniature architecture, rounded vegetation and animals, readable furniture and simplified tools. High resolution is an asset-quality requirement; realistic anatomy and architectural dimensions are not the target. Keep functional roads, watercourses, bridges, doors and collision logically connected. Existing dialogue portraits retain their established appearance. Do not translate or redesign player-facing content as a consequence of this visual decision.

The new art direction remains a design target. Validate character-to-world proportions in the existing Tester lab before mass production. New world assets are authored directly as 2D HD pixel art. Use the GBA Friends of Mineral Town as a reference for readability, scale relationships and placement. Draw a top-down ground plane with readable front facades and visible upper surfaces. Use horizontal and vertical built footprints, roads, fences and principal prop axes. Roof slopes and natural contours may remain angled. The 25-degree camera and 3D-to-2D pipeline belong to earlier experiments. Do not automatically change the existing logical grid, collision, NPC identities, mechanics or saves.

Visual motifs include shallow irrigation channels, cucumber trellises, wet and dry paddy plots, compact kampung lanes, modest rooftops, fruit crates, food stalls and urban building silhouettes. Never duplicate Harvest Moon's proprietary characters, map layouts, sprites or UI.

## Golden environment reference and clean gameplay HUD (6 December 2026)

The owner selected the latest illustrated HD farm concept for environmental quality: coherent adult-chibi proportions, Sundanese buildings, organic paths and terrain, dense planting around boundaries, legible activity spaces, coherent ground shadows and functional water infrastructure. Reconstruct this composition from individual assets. The concept's illustrated UI is explicitly excluded from the reference approval. Use Legacy's clean playfield as the visual baseline and follow the current controls below.

- Do not display a minimap, permanent map overlay, floating Yanzen name/portrait/status card or floating top Menu control in normal gameplay. Keep the world view unobstructed.
- Use a compact dedicated status strip outside the playfield for essential day/time/weather, money and save feedback where applicable. Keep tools, actions, inventory and menu access in the responsive lower control area; provide equivalent keyboard access on desktop. Do not reintroduce a top floating panel to fit extra features.
- Use D-pad movement and touch-first contextual actions on mobile; do not add a virtual joystick. Desktop must support WASD or arrow keys alongside touch and mouse access. Do not add pinch gestures. Preserve adaptive portrait/landscape layout, avoid forced orientation, and keep the established camera/navigation contract. Dialogue, contextual feedback and intentionally opened screens remain accessible. Hiding persistent HUD elements does not authorize deleting geographic data, existing menus, portraits, mechanics or saves.
- Compare Legacy and HD at the actual device size; require zero persistent prohibited overlays, unclipped controls, a usable menu, and unobstructed world rendering. Verify both orientations and desktop. Record screenshot evidence separately from owner visual approval. This policy governs future Tester and Official candidates; documentation alone does not change deployed UI.

## PSL-02 map composition and release gate (7 December 2026)

- **Road surfaces must never visually overlap.** Each ground pixel at a junction has one road surface. Trim side lanes at the higher-priority road and leave a clear entry in curbs or shoulders. Blend the transition without drawing another road, lane marking, or curb through it. The bridge deck replaces the crossing surface rather than stacking two visible surfaces. Record the geometry and capture desktop and phone screenshots at each junction; route passability alone is not visual approval.
- **No standalone front-house footpath by default.** Keep the door landing small and blend it into the yard. Add a path only if it looks continuous with the yard and ends at a clean junction; never extend it through an existing lane. QA waypoints are navigation annotations, not permission to paint new roads.
- Set road width by function and measure the displayed width perpendicular to the centerline, including at the junction. Initial PSL-02 targets are approximately 1.7 tiles for main-road carriageway and 1.0 tile for the village lane at its junction, not including shoulders. Do not stretch road textures or change canonical navigation to disguise visual seams.
- Place props only where they serve a zone. Review ground anchor, scale against A01, reachability and drawable depth before approval. Do not obstruct paths, doors, or farm cells with decorative assets. Canopies may visually overlap open ground when correctly depth-sorted; trunks and major roots/footprints supply collision, not the whole PNG. Use one normal terrain material per soil state across the farm; individual plot and crop state remains independent.
- Review mature trees and young plants separately against A01 at the same zoom. Mature trees must read as convincingly taller; avoid a global scale multiplier or stretched assets. Record the species, visible height, and foot anchor before expanding the batch.
- No visibly rigid airborne bird on a looping path. Keep unapproved flying animation out of the render; reintroduce only after wing motion, heading, takeoff/landing or perching, and screen readability have been reviewed in motion.

## HD pixel art authoring and review

- Design first at the intended playfield scale. Use distinct pixel clusters, a consistent light direction, and a quiet ground palette so doors, tools, characters and crop states stay legible. Verify pixel edges at integral nearest-neighbor review magnifications and check the actual desktop and mobile viewports.
- Snap placement to the authored tile grid. Keep entrances and interaction approaches readable. Sort sprites by foot or base contact. Author overhanging roofs and canopies separately from solid footprints where the runtime supports it.
- Start with A01 and a small PSL-02 reference set at one zoom. Review the character in four directions against a door, a crop tile and a service prop. Record the baseline and candidate measurements, screenshots, and owner decision before promoting the pilot or extending it to NPCs and the full action catalog. Use the [A01 Codex brief](A01_HD_PIXEL_ART_CODEX_BRIEF.md) for the redesign pilot.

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

## Persistent image-generation contract (5 December 2026)

The owner requires consistent artwork across ChatGPT conversations, Codex sessions and production batches. This section is the canonical reusable image-generation brief, not a new visual redesign or release approval. Read it together with [Visual Identity Bible](YZ_VISUAL_IDENTITY_BIBLE.md), the art-director skill and the relevant asset/scale contracts before authoring. Use the latest owner-approved visual reference for the same asset family and the current calibrated scene; memory summaries and earlier generated candidates are not substitutes for reference artwork. If an exact reference cannot be accessed, identify that limitation and keep the result a candidate rather than inventing approval.

### Reusable master prompt

> Create original game-ready artwork for YZ Farm Life, a cozy Sundanese farming RPG set in Pasirluyu, Bandung, West Java. Match the supplied approved visual reference and current asset family precisely. Use high-resolution stylized adult-chibi / miniature world art, the warmth and readability of classic farming RPGs, compact functional forms, rounded organic shapes where appropriate, selective detail, consistent outline weight, natural materials and gentle coherent lighting. Use warm foliage greens, earthy umber, cream, natural wood, muted terracotta and muted teal/rain-blue where relevant. Keep authentic local architecture, vegetation and everyday objects recognizable. Maintain the established world camera, perspective, proportions, ground contact, material treatment and character-relative scale. Author exactly one uniquely owned asset or pose per independent output, fully visible, with clean transparent alpha for isolated assets. No unrelated objects, text, watermark, baked checkerboard, collage, spritesheet, atlas or cropped composite. No photorealistic or conflicting stylistic treatment, copied proprietary game artwork, arbitrary filler or per-frame scale changes.

Append the specific asset ID, owner/instance, function, reference path or image, required view/direction, action/state, material, target master dimensions, intended runtime display size, footprint, pivot, layering and any approved exception. Unknown dimensions or reference values must be marked for calibration, not fabricated. For continuous terrain and intentionally opaque UI/background art, use the relevant domain contract instead of requiring transparency.

### Cross-session reference and batch workflow

- Inspect the latest GitHub contract and actual existing candidates before generation. Record reference asset paths and their revision or hashes where available; use the same reference family across a batch. Preserve approved dialogue portraits and the canonical identity, outfit and proportions of each character. Do not use the world-sprite chibi direction to redesign portraits.
- For new PSL-02 HD artwork, calibrate the 2D composition at the lab's 58 world-px visible standing actor and 40 world-px tile targets. Measure source canvas, visible alpha bounds, displayed size, ground or foot anchor, and footprint independently. Give A01 original, independently authored front, back, left and right poses. Preserve the active direction and pivot contracts. These dimensions are pilot targets only. Compare character, vegetation, buildings, tools and furniture at actual game zoom before mass production.
- Generate each entity/instance/variant/frame separately. Multiple independent outputs are allowed; never generate a sheet and split it. Accumulate a practical batch of 10–20 assets when suitable, or a smaller calibration pilot, then review the batch and regenerate only failures. Follow [PSL-02 batch asset production](PSL02_BATCH_ASSET_PRODUCTION.md); do not upload, commit or deploy per image.
- Reject style drift, inconsistent perspective or lighting, wrong character identity or scale, distorted anatomy, baked backgrounds, duplicate artwork across owners, wrong pivots, and unusable silhouettes. Keep visual density purposeful, not uniformly empty or cluttered. Preserve functional roads, watercourses, entrances, paths, interactions and mobile readability.
- Keep individual masters, runtime files, references, provenance, hashes and QA records in the established repository structure. A generated image is a candidate until visual and technical acceptance. Fundamental creative changes require owner approval and a documented update to the canonical contract. Documentation changes alone do not authorize runtime asset replacement or deployment.
