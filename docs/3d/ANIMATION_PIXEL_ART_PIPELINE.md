# Animation-Ready and Pixel-Art Pipeline

This standard keeps high-resolution source quality, 3D motion and final 2D readability as separate concerns.

## Static asset flow

1. Preserve and hash the original PNG.
2. Identify semantic parts and anchor/pivot locations.
3. Reconstruct independently editable geometry and texture assignments.
4. Make turntable views before adding animation.
5. Add a small, looped motion only for assets with an evidenced wind/action direction.
6. Render source-resolution transparent frames using the same camera, scale and anchor.
7. Downsample only as an isolated runtime candidate; compare silhouette and color at display size.
8. Validate alpha edge, ground contact, loop seam, texture coherence, frame size and runtime layering.

## Animation acceptance

For any character/farming action: record rig hierarchy, neutral pose, action phase labels, frame rate, loop seam, root/foot pivot and per-frame displacement. Inspect motion at full size and game size. Check foot sliding, limb intersections, weight, timing, crop/tool contact and silhouette readability. A leaf wind loop is not evidence of character animation competence.

## Pixel-art constraints

Do not apply pixelation filters to high-resolution artwork as a substitute for intentional authored detail. Preserve the source's edge language, palette, selective highlights and per-entity file convention. If producing a pixel-scale derivative, choose a measured target display scale, use deterministic resampling, inspect nearest-neighbor output and store it separately. Never overwrite the master.
