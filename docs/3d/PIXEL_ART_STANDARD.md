# Pixel-art sprite experiment standard

Legacy YZ Farm Life supplies the palette, readability, world-scale and gameplay-camera baseline. The Blender review camera is an asset-production rig; the actual Phaser camera and game-size screenshots determine whether a sprite fits the environment. A high-resolution render reduced to a small PNG remains an experimental candidate until that review.

The first V4 banana experiment uses a fixed source-derived 48-color palette, 64 x 80 frame, binary alpha, stable projected ground anchor, no dithering, and restrained removal of fully surrounded singleton colors. Native rendering and four-times supersampling receive the same palette and framing. Keep these values recorded per asset family; do not silently apply them to characters, buildings, water or other categories.

## Visual review

Inspect the individual sprite at 1:1, nearest-neighbor enlargement and actual Phaser display scale alongside the Legacy banana and player. Record leaf and fruit readability, trunk contact, palette harmony, material gloss, cluster coherence, silhouette, edge stair-stepping and dense shading that becomes noise. Review every animation in motion, including its loop seam and transitions between wind profiles.

Use one scale and ground pivot for the full animation family. A leaf may bend and change silhouette; the tree's ground point stays fixed. Preserve pixel positions through camera rounding and stable sprite origin. Keep palette entries constant across time. Avoid dither patterns and per-frame adaptive palettes that can crawl during motion.

## Evidence and gates

- Technical evidence: frame inventory, source/output hashes, shared palette, alpha/framing validation, geometric ground/seam checks and temporal raster metrics.
- Runtime evidence: source commit/build identity, desktop and mobile-viewport captures, visible sprite dimensions, walkaround/depth/collision checks and animation recording.
- Visual evidence: named reviewer, inspected clips/frames, comparison method, recorded defects and retained/rejected candidate with reasons.
- Owner decision: explicit acceptance or rejection. Technical output and Codex review do not supply owner approval.

Do not trade away original master detail to force a low-resolution look. Preserve the Blender master, textures and raw renders; tune sprite lighting, controlled palette/cluster processing and the runtime scale in isolated candidates. A defect shared by multiple frames belongs in the rig, render preset or compiler correction queue.
