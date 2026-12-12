# YZ Blender Technical Artist Workflow

Use this gated sequence for a new static asset. A gate requires a saved image or measured report, not a claim that the step ran.

1. **Reference analysis** — hash and dimensions; note identity, palette, alpha bounds, anchor, scale clues and unshown surfaces. Save a clean source view, coordinate grid and detail crops. Mark observations versus inference.
2. **Component segmentation** — annotate each independent part and its source pixel range. Save masks, overlays and coverage statistics. Keep original source bytes unchanged.
3. **Blockout** — make a ground-contact proxy and distinct component volumes. Render front, side, rear and 45-degree views. Correct silhouette, scale and pivot before adding detail.
4. **Geometry and topology** — create tapered volumes, curved surfaces or meshes by component. Identify where geometry is volumetric, thin surface, relief or cross-plane. Inspect wireframe and non-manifold/degenerate geometry.
5. **UV and texture** — use per-component UVs. Inspect checker stretch and texture orientation. Preserve source RGB/alpha where reliable; record inferred or reconstructed regions. Never bake lighting into a source master.
6. **Material and light** — separate source shading from new lighting deliberately. Inspect base-color, alpha, normal and shaded views. Check front/back material behavior and the exported GLB.
7. **Render** — deterministic orthographic review camera, transparent PNG and recorded resolution, samples, denoiser, threads, color management and world/light settings. Render the complete 360-degree preview set. The PSL-02 runtime is a Phaser 2D camera with responsive zoom; the 25-degree Blender camera is only a source/Golden-reference review rig.
8. **Visual inspection** — review the image sequence and contact sheet, then inspect side and rear images at native pixels. Annotate defects and track them to component/object names.
9. **Correction** — edit the source segmentation/build script in focused changes. Rerender affected angles and a complete regression set after changes that can affect rotation or visibility.
10. **Validation and delivery** — verify hashes, blend, GLB round-trip, geometry/UV, scale and pivot, transparent outputs, benchmark and manifest. Record technical results and artistic judgments separately. Human review is required; approval and activation are separate decisions.

## Critical stage evidence

| Gate | Minimum saved evidence |
|---|---|
| Reference and segmentation | Source hash, dimensions, annotated component map, masks, coverage and unresolved gaps |
| Blockout and geometry | Fixed-view renders, wireframe, component count, bounding box and depth comparison |
| UV and material | UV inspection image, checker or source-texture view, alpha test and exported-material inspection |
| Render and correction | All-angle contact sheet, named defect log, before/after angle pairs |
| Delivery | GLB import report, final manifests, source hashes, thread/memory record, QA score and review status |

## Review language

Call a shape “volumetric” only when it has meaningful thickness and a continuous side/rear surface. Call it a “curved surface” when it is a thin sheet with organic deformation. A relief, billboard or cross-plane technique must be explicitly labeled and cannot be represented as a volumetric reconstruction. Automated metrics support inspection; they do not establish artistic approval.
