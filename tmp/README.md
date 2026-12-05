# TMP — Inbox aset manual YZ Farm Life

Tempat transit upload artwork dari ChatGPT/Image Generation. Pemilik dapat mengunggah PNG asli melalui GitHub tanpa Codex; integrator menggunakan Git blob yang sudah tersedia di repository untuk menempatkan aset ke master tanpa mengirim ulang atau mengubah byte.

## Upload berikutnya

1. Buka folder `tmp/` pada branch `main`, pilih **Add file → Upload files**.
2. Ekstrak paket ZIP di perangkat. Unggah **file PNG individual asli**, bukan ZIP, screenshot, atau JPEG preview. Gunakan nama unik sesuai manifest; subfolder batch boleh digunakan.
3. Pertahankan resolusi, transparansi, nama file dan SHA-256. Dilarang spritesheet, gambar gabungan, foto pribadi, save, kredensial, atau data rahasia.
4. Commit dengan pesan `chore(assets): upload candidate artwork to tmp [skip vercel]`. Upload bukan izin deployment.

## Prosedur integrasi

- Inbox bukan direktori runtime atau master dan tidak boleh digunakan loader.
- Cocokkan Git blob dengan byte lokal terverifikasi atau baca byte untuk memeriksa SHA-256, PNG, dimensi dan alpha. Review fidelity, skala, serta kontinuitas.
- Pindahkan blob yang sudah diverifikasi ke master yang tepat. Pertahankan aset lama, NPC lain, save dan database; jangan menimpa master berbeda tanpa audit dan persetujuan.
- Perbarui manifest dan katalog, jalankan QA yang relevan. Status kandidat bukan persetujuan runtime.
- Setelah path master dan SHA terverifikasi, bersihkan hanya salinan transit dari batch tersebut. Simpan README dan file lain yang belum diproses. Git history menyediakan pemulihan upload asli.
- Jangan menjalankan deployment dari intake; ikuti kebijakan rilis repository.

## Checkpoint — A01 body masters, 28 November 2026

Empat PNG individual 1024×1536 RGBA berhasil diimpor sebagai kandidat master pada commit `5787a43644ad531be1edf3b79bb38bc04e61210a`, dengan Git blob SHA dan SHA-256 yang identik dengan paket asli. Alpha maksimum 254 pada seluruh file, dan review alpha edge, outfit serta runtime tetap pending. Katalog dan indeks karakter diperbarui; full checkout QA belum dijalankan.

| File | Git blob SHA |
| --- | --- |
| body-back.png | 7687019906ef60f45fbe33ed2aa0f4e1e2ea2717 |
| body-front.png | de21f06ae44096154d6145965c947cc79722ab38 |
| body-left.png | 51bcae40939af1a51fa6c7e44462ad5df2b9cc50 |
| body-right.png | 4542e2c65191eb80b7255aad408d3fa55127cdb3 |

Master: `game-assets/masters/characters/A01/identity-v2/`. Manifest: `game-assets/catalog/yanzen-identity-v2-batch-001.json`. Portrait-front, happy (batch 001), dan worried (batch 002) masih menunggu binary. Tidak ada aktivasi runtime.

ZIP dan tujuh file hasil ekstrak batch tubuh telah diproses dan salinan transit dibersihkan setelah verifikasi master. Seluruh upload awal dapat dipulihkan dari commit `5787a43644ad531be1edf3b79bb38bc04e61210a`. Folder siap menerima batch berikutnya.

## Checkpoint — A01 portrait upload

11 portrait candidates stored under canonical master paths with original Git blob SHA preserved. Full binary SHA-256, PNG decode, dimensions, alpha and fidelity QA pending (connector cannot read >1 MB binary). This is candidate storage, not technical admission or runtime approval. Mapping and upload provenance: `game-assets/catalog/yanzen-identity-v2-batch-003.json`. Keep originals in Git history; only identical transit paths may be removed after destination verification. Do not use these masters as approved production references before QA.

Destination metadata verification: all 11 source and destination blob SHAs and sizes matched at commit `c317c54703c51fe1f086c727c9a339a0ad471666`. Identical TMP transit copies removed, originals recoverable from upload commit `a04f405bf832e3729ba442e83a60973c54a5fec6`. Binary/visual QA remains pending. Inbox ready for next approved batch.

## Checkpoint — A01 Basic Right-02 manual intake, 30 November 2026

Owner requested removal of failed TMP uploads after review. Both candidates rejected; no candidate admitted or runtime changed. Originals remain recoverable from upload commit `e5a52d25c63e694720f2490ae68bb3dcbff04c8b`.

- `A01-basic-right-02-r01.png` (`fe3fa269ec1f988806850e1209d116b2f2fa3436`): correct alternate limb phase, local fixed-scale 16×29 px, visual fidelity/stride rejected against Right-00/01. Prior QA evidence in draft PR #12.
- `Pixel-Art Adventurer in Motion.png` (`f147670e3f53b72017f373263708fe9755b41ae1`, SHA-256 `1e5252094ffdd6275df2c844ea9313bc4ef77bf0ea48599f084714dd0dea195b`): local bytes match Git blob, RGBA 1087×1447, alpha >50 bounds [107,61,832,1340]. Official exporter rejects uncalibrated resolution (requires 1086×1448). Diagnostic fixed-scale sampling only: bbox [5,4,19,30], 14×26 px, below minimum 28 px. Alternate phase visually correct; bag and stride still differ. Full preflight/runtime NOT RUN. Do not stretch or alter fixed scale to pass.

Cleanup limited to two transit PNGs; keep README, previous candidate, manifests, runtime, save and DB unchanged. No deployment. Next artwork: individual 1086×1448 PNG, target visible height 28–29 px with consistent reference anatomy and moderate stride.

## Checkpoint — A01 Basic Right-02 revision 03

Owner-requested TMP selection and cleanup, 30 November 2026. `Right-02 Explorer Walk Sprite.png` (892452 bytes; Git blob `e0e80047b0a2142a1a26910014ec83ad89565a2e`; SHA-256 `831fe97ad943770f4f658b201b57cb072bf8f834657c21ecd89785a7c817dd16`) matched the local generated file byte-for-byte by Git blob hash. PNG RGBA 1086×1448, transparent pixels 1142126, border alpha max 0, alpha >50 source bounds [96,38,901,1399]. Independent fixed-scale nearest-neighbor diagnostic at 29/1407, canvas 24×32 and foot anchor [12,30]: bounds [4,2,20,30], 16×28 px, 170 visible pixels. Correct alternate limb phase; technical geometry local PASS. Visual fidelity/continuity REJECT: silhouette width 16 vs Right-00 12, exaggerated stride and arm swing, exposed large satchel inconsistent with baseline side frames. Width comparison is a visual review criterion, not an official numeric exporter gate. Full peer preflight, playback, owner approval and runtime QA NOT RUN. No production admission. Remove only failed transit copy; original recoverable at upload commit `48314eb897b7ad9085bca15843a5421cb174b6bf`. Preserve previous candidate and all manifests/runtime/save/DB. No deployment. Next revision should retain correct limb polarity, reduce stride and arm swing, match satchel visibility and reference anatomy at fixed body scale.

## Checkpoint — A01 Basic Right-02 revision 05 selected candidate

Owner uploaded `Pixel-Art Explorer Walking Rightward.png` (735500 bytes, Git blob `fedb462ca4505bb5e2c338ca55cd7578e8fdec39`, SHA-256 `1f4248481df32a189c73d3dcfe29a7d48a2d5b083d49bd14ff5da2e2e20c215b`). Local generated PNG matches Git blob exactly. Independently measured RGBA 1086×1448, 1199517 fully transparent pixels, source alpha >50 bounds [223,52,850,1413]. Fixed-scale whole-image diagnostic sampling using repository scale 29/1407, 24×32 canvas and foot anchor [12,30] produces visible bounds [6,2,18,30], 12×28 px, 142 visible pixels, border alpha max 0. Geometry PASS; width matches Right-00. Visual initial alternate phase PASS (near arm forward, near leg backward); moderate stride and less exposed satchel than r03. Boot detail and master fidelity/sequence still require review. SELECTED_TECHNICAL_SAMPLE_PASS_FIDELITY_PENDING. Preserve exact uploaded bytes at `game-assets/candidates/characters/A01-v2/inbox-review/20261130-basic-right-02/A01-basic-right-02-r05.png`; do not supersede active intake or runtime. Full peer preflight against 83 motion slots, formal owner/fidelity approval, catalog rebuild, runtime playback, Docker and release NOT RUN. Remove only transit copy after verifying destination blob; original recoverable at upload commit `8644d0851569aec06f49d6fba48f1f0a995a0307`. No deployment.

## Checkpoint — A01 Basic Up-02 revision 02 selected candidate

Owner uploaded `Rear-View Wanderer with Satchel.png` (857589 bytes; Git blob `4b120bc3fbe85378415dd7934393d1adcc5b5691`; SHA-256 `1dc15f81a713cad8a78341a8530e4df5779cc9019e840d0aa66b105e0f55242d`). Exact local PNG matches uploaded Git blob. RGBA 1086×1448, 1200448 fully transparent pixels, source alpha >50 bounds [311,18,770,1415], border alpha max 1. Independent fixed-scale diagnostic whole-image nearest-neighbor export at 29/1407, canvas 24×32, foot anchor [12,30]: visible bounds [7,1,17,30], 10×29 px, 143 visible pixels, runtime border alpha max 0. Geometry PASS; initial pose review PASS (rear-facing, viewer-left/anatomical left sole lifted, right boot planted, opposite to current Up-00; strap right shoulder to left hip, satchel present). Master fidelity, accessory details and arm/leg timing require sequence review. SELECTED_TECHNICAL_SAMPLE_PASS_FIDELITY_PENDING; no active intake or runtime change. Preserve exact blob at `game-assets/candidates/characters/A01-v2/inbox-review/20261130-basic-up-02/A01-basic-up-02-r02.png`. Full peer preflight, formal fidelity/owner approval, index rebuild, Canvas/Phaser playback, Docker and release NOT RUN. Clean only verified transit copy. Original recoverable from `abc318e3118cd2f8c2394d5b28e818c28dcc1096`. No deployment.

## Checkpoint — A01 Basic Up-01 revision 01 selected candidate

Owner uploaded `Rear-View Adventurer Sprite.png` (783188 bytes; Git blob `5f1233a4efbbfaebeeaf9556592a91ee568a7729`; SHA-256 `43658d27a5de170f5d57d36f216e98c3ff4523b9fc4c922c15d08189541e1783`). Local PNG matches uploaded Git blob. Pillow decode/verify PASS, RGBA 1086×1448, 1181023 fully transparent pixels, source alpha >50 bounds [321,30,753,1419], border alpha max 0. Independent fixed-scale whole-image nearest-neighbor diagnostic at 29/1407, canvas 24×32, foot anchor [12,30]: bounds [8,1,16,30], 8×29 px, 152 visible pixels, runtime border alpha max 0. Geometry PASS including neutral height; initial visual review PASS for rear neutral stance, both boots planted, relaxed arms, left-hip satchel. Master fidelity, clothing detail and sequence continuity pending. SELECTED_TECHNICAL_SAMPLE_PASS_FIDELITY_PENDING. Preserve exact blob at `game-assets/candidates/characters/A01-v2/inbox-review/20261130-basic-up-01/A01-basic-up-01-r01.png`; no active intake or runtime change. Full peer preflight, formal owner/fidelity approval, derived index rebuild, Canvas/Phaser playback, Docker and release NOT RUN. Original recoverable at upload commit `c88fcf4f2a36b02dbceaeea688a4cf12e64fb18f`. Remove only verified transit copy. No deployment.

## Checkpoint — A01 rigged 3D master V2 candidate, 2 December 2026

Owner-provided GLB matched the locally uploaded file exactly by Git blob hash and SHA-256. Stored as a **non-runtime development candidate**, not an approved master or production asset.

- Candidate: `game-assets/candidates/characters/A01-v2/rigged-3d/20261202/yanzen-master-v2-rigged.glb`
- Manifest: `game-assets/candidates/characters/A01-v2/rigged-3d/20261202/yanzen-master-v2-rigged.json`
- Size: 7,824,756 bytes; Git blob `1d7af65cf76b0a26a12258b41b0437844d783bf3`; SHA-256 `f0146f298aabd62959b197cea02c3ecf2663b924543add66135ec51123b4ce53`.
- GLB metadata inspection: 24 joints; Running, Walking, Idle_9, each with 48 channels. Blender import, full visual motion QA, four-direction rendering, licensing/redistribution review and runtime approval remain pending.
- Original recoverable at `6625fcec769bcad7df379898568b1a2486050011`. Only the identical GLB transit path is removed; unrelated TMP files and existing approved/candidate assets remain intact. No runtime changes, no deployment. Keep future rendered frames individual; do not use a sprite sheet or atlas.

## Transit cleanup — 4 December 2026

PR #21 removes two unreferenced uploads from the working tree, not Git history. Neither has a current named consumer in the indexed repository search, and neither is admitted to runtime. Their contents were not re-decoded; do not treat retirement as a visual rejection or permanent loss. Recover exact bytes from these ancestor commits if needed:

- `tmp/A01-HD-Transparent.zip`: upload commit `21e9105c5cb077142aad3bf995276828ae84be54`, blob `1e85a0a0589882a337489a9b00e075045767b163` (40,487 bytes).
- `tmp/Passing Step Adventurer Slice.png`: upload commit `ac098da6f3e880f6cdf79f20d71d2eb128096890`, blob `ea979ffc3a3c832543a29fe9d09aae56ab2b968c` (784,691 bytes).

Retain `A01-HD-Prototype.zip`: Tester packaging and smoke scripts reference it. Retain `A01-HD-128-frames.zip`: locked source archive for the validated legacy importer. Retain QA notes. No canonical or runtime asset changed; no history rewrite.
