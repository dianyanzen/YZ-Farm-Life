# Quality Defect Registry

| ID | Finding | Evidence/state | Correction or next step |
|---|---|---|---|
| BAN-V3-01 | Narrow foliage silhouette near 90° | Measured V3 width 152 px at 512 vs V3.1 pass3 width 192 px | Correction retained after 36-view and 4K inspection; the side still reads narrow and needs owner/art-direction review |
| BAN-V3-02 | More aggressive pass2 leaf curl looked unnatural | Pass2 measured width 211 px but rejected during visual review | Preserve rejected render evidence; final pass uses restrained twist/camber |
| BAN-V3-03 | Fruit partly hidden at 180° | Reference bunch is source-facing; reverse view occlusion may be anatomical | Do not move bunch solely to maximize visibility; ask owner review during Tester |
| BAN-V3-04 | Initial wind-rig parenting shifted geometry | Rejected iterations stored under QA folders | Latest rig preserves six blade transforms and bounds against static pass3 within 1e-5; verify latest master hashes/roundtrip |
| BAN-V3-05 | Some GLB informational findings | Khronos Validator: zero errors/warnings, informational messages remain | Review UV/unused attribute infos when optimizing; no warning/error currently known |
| BAN-V31-06 | Three volumetric sheath meshes have no UV layer | UV JSON: 34 mesh objects; 31 have UVs, 3 sheaths have none, and the three have no image-texture assignment; 0 UV loops out of bounds | No current image-texture UV defect identified; add UV validation if these meshes gain image textures |
| BAN-V31-07 | LOD2 loses visible leaf/fruit detail | 36-view mean IoU 0.931608, mean SSIM 0.881316, max opaque RGB MAE 24.6587; runtime mean IoU 0.921270; pointed/dark trunk artifacts visually evident | Reject LOD2 for current visual target; keep isolated for reference, do not integrate |
| BAN-V31-08 | 90° leaf profile remains thin in turntable | Retained pass3 widened measured silhouette 152→192 px; 4K side view remains subjectively narrow | Keep as open art-direction issue; adjust leaf roll/camber locally only with 36-angle before/after evidence |
| HOST-01 | NUMA node memory is asymmetric and host load varies | Observed node 1 around 5.8 GiB in samples; protected apps active | Keep per-node resource gate; do not maximize threads without benchmark |
| PIPE-01 | Optimized master and LOD variants exist only as experimental candidates | 45,118 / 15,290 / 5,796 / 1,985 BLEND triangles; all have 36-angle and eight-view Runtime comparisons, round-trip and GLB checks | Compare game-size readability and obtain manual review; keep them isolated |
| PIPE-02 | No real texture atlas/bake workflow passed | Not demonstrated on banana | Keep source textures and separate materials; pilot bake only in a copy |
| GAME-01 | Current game-scale preview is not a live Phaser scene | Phaser code establishes a 900x600 logical outdoor viewport, zoom 3, 20px tiles, 24x32 player, and Legacy banana display height about 36.18px at scale 0.67; the Tester shows a scale proxy only | Add candidate to the isolated live Tester scene and inspect placement, ground contact, collision, occlusion and depth at the measured camera settings |
| GENERAL-01 | Additional asset families not tested in this V3.1 run | Pilot matrix below | Run controlled category pilots; do not mass-convert |
