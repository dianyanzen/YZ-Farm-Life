# YZ Farm Life Visual DNA for 3D and Pixel-Art Assets

Use [ART_DIRECTION.md](../game-dev/ART_DIRECTION.md) and [YZ_VISUAL_IDENTITY_BIBLE.md](../game-dev/YZ_VISUAL_IDENTITY_BIBLE.md) as the authority. The target is a high-resolution stylized chibi evolution of Legacy: warm, readable, rounded forms with Sundanese identity, functional village infrastructure and game-size clarity. The game remains an established 2D Phaser experience unless a separately reviewed change is approved.

## Practical rules

- Preserve recognizable source palette, shape language, texture detail and cultural motif. Model missing views with restraint; do not invent hidden decorative details without evidence.
- Build volumetric trunks, rocks, buildings and tools as appropriate. Use independent curved foliage components for leaves. A leaf surface may be thin, but the whole tree must not be a flat billboard or a single curved relief.
- Keep display readability at actual game scale. High-resolution masters and runtime sprite dimensions are separate artifacts.
- Preserve clear foot/ground anchors, coherent contact shadow and collision footprint. Do not let foliage imply collision where gameplay should pass.
- Match Legacy's warmth, scene density and comfort. Don't add photorealistic lighting or contrast that fights the hand-painted/pixel-authored look.
- Use orthographic 25° Blender view as a repeatable review rig only. Calibrate against the actual Phaser scene rather than treating it as final runtime camera evidence.
- Maintain one entity/file and existing atomic-asset rules. Do not atlas-pack new production entities without explicit direction; atlases are isolated experiments only.

## Not yet locked by measurement

The current documentation does not provide a numeric palette tolerance, universal pixel scale, or a measured camera transform for every PSL02 scene. Calibrate each family against Legacy and real runtime screenshots instead of inventing a global scale.
