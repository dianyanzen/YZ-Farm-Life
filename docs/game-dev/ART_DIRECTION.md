# YZ Farm Life — Visual and Pixel Art Standard

> **ATURAN MUTLAK TERBARU — 24 November 2026:** Semua aset game termasuk setiap frame animasi, setiap ekspresi NPC, tile, furnitur, bangunan, dan efek **wajib berupa file individual milik satu entitas**, tanpa spritesheet, atlas, sumber gambar gabungan, teknik cutting/cropping dari sheet, atau penggunaan file bersama lintas entitas/instance. Tidak boleh mengemas ulang ke atlas pada runtime. Baca [Atomic Assets & Yanzen Scale Standard](./ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md) dan skill [yz-farm-atomic-assets](../../.agents/skills/yz-farm-atomic-assets/SKILL.md). Kunci skala tubuh dan titik kaki Yanzen di semua animasi. Instruksi historis dalam dokumen ini yang menyarankan atlas, sheet, shared asset, atau cutting **tidak berlaku lagi**. Aset lama dimigrasikan bertahap dan tidak boleh dihapus sebelum QA/rollback.


## Creative brief
**Familiar GBA-era warmth; an original Bandung identity.** The player begins on a fictional farm in **Kelurahan Pasirluyu, Kecamatan Regol, Kota Bandung**. Visual motifs: shallow irrigation channels, cucumber trellises, wet/dry paddy plots, compact kampung gang, modest rooftops, fruit crates, market food stalls and urban building silhouettes. Never duplicate Harvest Moon's copyrighted characters, map layouts, sprites or UI.

**Potret aktif:** ikuti [ACTIVE_NPC_PORTRAIT_STANDARD.md](ACTIVE_NPC_PORTRAIT_STANDARD.md) dan pilihan pemilik untuk Widi; delapan ekspresi individual adalah target wajib, bukan strip baru.

## Mandatory art rules
- **Portrait mobile target:** internal viewport **288 × 512** (target, not yet implemented); keep current 480 × 320 Canvas prototype unchanged until renderer/movement redesign is reviewed.
- **Tiles:** world 20 × 20 px (verify runtime); see [World Scale](WORLD_SCALE_AND_PROPORTION_STANDARD.md). Maintain 3/4 top-down structures and orthogonal movement.
- **People:** idle frame baseline 24×32 px, four cardinal directions; body height and foot pivot locked across frame sizes.
- **Animation baseline:** idle 1–2 frames; walk 4–6 per direction; interact 2–4; hoe/plant/water/harvest 3–6 each; flexible frame counts if visually coherent.
- **Portrait dialogs:** author high-quality emotion portraits from the **private reference sheets**, then optimize for runtime only. Avoid uploading full 1122×1402 reference sheets to public web.
- **Palette:** warm leaf green, wet-soil umber, beige stone, muted terracotta, rain-blue; urban-neutral buildings. High contrast for dialogue and UI, distinguish wet/dry soil by shape/pattern as well as color.
- **Rendering:** nearest-neighbor filtering, integer camera rounding, no anti-alias smoothing on pixel tiles. Avoid scale factors that cause shimmering.
- **Layers:** terrain → paths/water → soil/crops → props → characters → foreground → interaction → HUD → YZ Phone.
- **Seasonal identity:** Bandung's tropical rainy and relatively drier periods, *not* mandatory four temperate seasons, snow or autumn leaf cycles.
- **Landmarks:** creative silhouettes inspired by documented Bandung sites. Do not use logos or proprietary map tiles without permission.
- **Authenticity:** distinguish verified location names, fictional farm streets, and invented NPC establishments.

## Asset harmonization
Source packs may vary in hue, perspective, shadow and line weight. Do not simply combine all packages:
1. Select a coherent terrain and city art direction; do not share a file across entities.
2. Compare character proportions, roof projection, stroke outlines, shadows and palette.
3. Redraw inconsistent doors, market props and irrigation art as independent individual assets.
4. Normalize logical world scale to the verified 20px grid; author individual source images and register world offsets without cutting sheets or shifting pivots.
5. Export individual PNG with alpha, manifests and source attribution IDs; no atlas.

## Performance budgets (targets, to measure)
- Main entry initial network asset transfer: target 5–15 MB or less; portrait area-specific assets lazy-loaded.
- Optimize individual runtime files subject to readability; keep masters outside public and measure transfer.
- 30 districts should load as separate scenes and individual asset collections: avoid shipping the entire city on first load.
- Critical 4-direction character controls, interaction targets and phone affordance must be reachable one-handed on mobile.

## Pixel quality acceptance
- Pixel-grid correctness (no subpixel blur).
- All characters readable in foliage and twilight.
- Collision box does not include overhead character sprites or tree canopy.
- Camera framing and UI safe zones at 360×800, 393×852, 430×932 CSS px.
- Player-to-NPC orientation and walk cycles coherent at 2x–4x nearest-neighbor scaling.
- No copyrighted Harvest Moon imagery or restricted third-party asset files added to repository.
