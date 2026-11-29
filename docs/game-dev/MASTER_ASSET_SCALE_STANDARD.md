# YZ Farm Life — Master Asset Scale & Dimension Standard v1.0
Tanggal 29 November 2026 — fase STANDARD & PLANNING ONLY sesuai arahan pemilik. Tidak mengubah runtime, artwork, ukuran collision, save, database, branch kandidat Codex atau deployment. Standar proses wajib; rentang target baru adalah baseline desain untuk diuji dan disetujui, bukan ukuran terukur atau izin redesign/aktivasi.

## 1. Sumber kebenaran dan cakupan
- AGENTS.md, WORLD_SCALE_AND_PROPORTION_STANDARD.md, ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md, HELD_ITEM_SCALE_STANDARD.md, ASSET_FIDELITY_STANDARD.md dan art direction canonical tetap mengikat.
- Model aktual: WORLD 32×16 tile per scene dasar, tile 20×20 world px. A01 idle canvas 24×32, gait/turn canvas 32×40, tinggi anatomi referensi berdiri A01 29 world px. Ini bukan tinggi semua NPC atau semua pose. Preserve variation usia, anatomi, perspektif dan identitas sesuai Character Bible. Jangan menetapkan skala fisik meter/cm tanpa kalibrasi perspektif; rasio H=29 dan tile=20 adalah satuan kerja.
- Snapshot antrean: [asset-scale-audit-map-20261129.json](./asset-scale-audit-map-20261129.json). 3.328 path katalog berbeda, 3.127 dari main, 201 tambahan kandidat, 0 path main hilang/berubah hash pada perbandingan katalog. Kategori library 14, profile triage 28. Path/hash dari katalog bukan pemindaian tree terkini atau bukti file valid. Reconcile dengan Git tree dan katalog terbaru ketika audit dimulai. Jangan menambahkan 3.328 record ke runtime registry secara otomatis.
- Satu path bukan satu entitas gameplay. Satu aset fisik bisa punya source/master, runtime, dan variant; satu path lama dapat dipakai banyak placement. Audit path, logical identity dan instance/consumer terpisah. Jangan menganggap file public aktif atau file vault tidak relevan tanpa bukti. 201 file A01 termasuk 197 kandidat pending dan 4 riwayat ditolak; ukuran export lokal bukan media tracked Git.

## 2. Coordinate systems yang wajib dipisah
| Domain | Unit | Yang diperiksa |
|---|---|---|
| Source/master | source pixel | dimensi, alpha, rasio, detail/provenance; tidak menentukan ukuran gameplay |
| Runtime texture | texture pixel | canvas, visible alpha bbox, pivot, pixel sampling |
| World logical | world pixel / tile | ukuran terlihat, posisi, footprint, collision, depth, interaction |
| Character attachment | body-local + prop-local px | socket, grip pivot, face/hand occlusion, event/pose |
| UI | CSS px / rem, DPR | layout, hit area, crop/aspect, keterbacaan, responsive |
| Cinematic / reference | aspect ratio, frame pixel, duration | safe area, contain/cover yang disengaja, frame rate, orientasi |
| Audio | seconds, Hz, dB | duration, channel, loudness, peak, loop, latency; world px NOT_APPLICABLE |

Formula: visible width=(maxX-minX)*uniformScale, height=(maxY-minY)*uniformScale; runtime placement world top-left=world anchor - transformed pivot. Tile footprint dan collision dihitung dari kontak tanah (bukan keseluruhan tajuk/atap). Catat scaleX/scaleY dan larang nonuniform scaling untuk artwork dimensional. Zoom/DPR hanya presentasi, bukan pengganti standard. Untuk SVG ukur viewBox, transform dan rendered geometry; jangan anggap dimensi SVG otomatis world size. Untuk raster ukur alpha dengan threshold konsisten (>50 sebagai default audit), laporkan threshold dan cek edge/halo secara visual.

## 3. Master scale profiles (design targets, world logical)
Profile detail di [asset-scale-profiles-v1.json](./asset-scale-profiles-v1.json). Angka objek merupakan target awal blockout, bukan keputusan final footprint atau ukuran artwork existing. Jangan paksa seluruh objek dalam kategori ke satu ukuran.

### 3A. Karakter dan animasi
- A01: H=29 berdiri, equivalent standing pose tolerance 0–1 px; 24×32 idle/action, 32×40 gait/turn sesuai kontrak slot. Jangan menormalisasi tinggi tiap pose. Kepala, bahu, torso, tangan, kaki dan pakaian harus konsisten; ukur landmark anatomi pada frame aktual. Pose crouch/sit/sleep boleh memiliki bbox berbeda; gunakan hip contact/mattress contact, bukan footAnchor palsu.
- NPC dewasa/anak, postur dan tubuh beragam: ukur terhadap A01 dan Character Bible; tetapkan H per NPC atau canonical body profile setelah review, jangan menyeragamkan semua 248 NPC. Setiap karakter, arah, frame, ekspresi, instance tetap individual; legacy packed sheet diklasifikasi dan dimigrasi tanpa cutting.
- Portrait/expression/phone/profession: UI presentation domain, bukan 29px world body. A01 candidate export 256×256 hanya kontrak QA; per profile kunci framing mata/kepala, margin, aspect, ekspresi dan fallback. Jangan memaksa ratio source yang berbeda menjadi stretch.

### 3B. Benda interaktif dan attachment
- Kopi/teh: held target 5–6×5–6, max 7×6 incl handle; tanpa tatakan. Bala-bala 3–5×3–5, max 6×5; piring/mangkuk nasi 8–10×5–7, max 11×8. HP 3–4×5–7; benih 4–6×4–7; telur kecil 3–6×3–6; gembor 9–12×7–10; keranjang/karung 10–16×8–14. Detail, max, socket, occlusion dan state mengacu HELD_ITEM_SCALE_STANDARD.md. Cangkul/arit/joran punya panjang, arah, tangan dan interaksi sesuai fungsi, bukan box ukuran cangkir.
- Product/inventory/shop icon terpisah dari held item dan table display; gambar HD asli dipertahankan. Table cup/props terkait Ryan/Widi/Inggit perlu skala yang masuk akal terhadap meja dan NPC. Semua state fisik kunci geometry wadah dan pivot. Generic EAT/DRINK tetap dipertahankan.

### 3C. Pertanian, hewan dan perikanan
- Petak tanah 1 tile=20×20 sebagai unit baseline, bukan ukuran seluruh sprite bedeng. Crop stage gameplay timun dirender pada 16×18 menurut consumer saat pemeriksaan sebelumnya; verifikasi kembali. Target tanaman kecil visible 8–16×8–18, tanaman tinggi/ajir dapat melampaui tile secara visual bila pivot/occlusion dan jarak bedengan benar. Jangan samakan tinggi padi, jagung, timun. Gunakan tiap stage, maturity, post-harvest/regrowth dan state air/soil sebagai individual logical states; hasil panen/item punya profile sendiri.
- Ayam dewasa target awal visible 10–14×10–14; anak ayam 5–8×5–8; telur dunia 3–5×4–6. Spesies ternak lain ditetapkan melalui body+footprint blueprint; jangan infer ukuran atau jumlah spesies dari ikon. Kandang, palung, sarang, pakan dan jalan masuk berhubungan dengan ukuran hewan.
- Ikan: tangkapan kecil 6–12×3–7 sebagai target awal held/ground display; spesies lebih besar butuh profile tersendiri. Ikon inventory terpisah. Ukur joran, grip, senar, pelampung, splash, hook, titik air; panjang rod tidak menentukan ukuran ikan.

### 3D. Arsitektur, interior dan eksterior
- Pintu rumah: opening walkable 1–1.5 tile (20–30 world px), tinggi visual terhadap H/perspektif ditentukan blueprint. Pintu, ambang, spawn, return, NPC route, collision dan occluder adalah satu kontrak fungsi.
- Kasur single: footprint design 2–2.5×3.5–4.5 tile (40–50×70–90 world px), sesuai standar dunia sebelumnya; bukan otomatis visible sprite. Mattress contact, akses samping dan depth selimut harus diuji. Kursi/bangku satu orang target footprint 0.75–1×0.75–1 tile; hip/socket di permukaan duduk. Meja kerja 2–3 tile lebar, kedalaman 1–1.5 tile sebagai blockout. Meja kopi 1.25–1.75 tile lebar, 0.75–1.25 tile kedalaman. Rak/lemari 1–2 tile kedalaman sesuai standar existing; tinggi visual sesuai akses tangan dan perspektif. Peti kecil target footprint 0.75–1.25 tile; barrel/pot 0.5–1 tile; no arbitrary scaling. Footprint final wajib walkability, depth, interior visual check dan persetujuan.
- Rumah/gudang/lapak/kios/kandang/warung/jembatan/pintu air: ukuran berdasarkan blueprint per instance dan fungsi; tidak ada satu ukuran bangunan universal. Pisahkan atap, facade, pintu, jendela, trim, furniture, shadow, layer dan hotspot. Ukur clear opening/ceiling, facade projection, ground footprint, z-depth, collision, approach, transition. Konter pedagang harus memungkinkan transaksi, tidak menutupi wajah yang seharusnya terlihat. Jangan mengubah collision hanya karena gambar besar.
- Koridor sirkulasi: minimal 1 tile benar-benar walkable, ideal 2 tile ruang komunal. Ukur akses rumah/gudang/pasar dan NPC routing.

### 3E. Terrain, lingkungan, infrastruktur, efek
- Tile tanah/rumput/jalan/air logical 20×20; layer besar dan chunk memakai kelipatan grid atau proyeksi yang dibuktikan, bukan dipaksa menjadi satu tile. Scene dasar model 32×16 => 640×320 world px; interior/viewport/scene lain bisa berbeda, cek renderer. Jangan samakan map overview 480/768 dengan scene logical canvas. Peta kecamatan/kelurahan adalah reference sampai consumer playable terverifikasi.
- Lebar jalan, jembatan, titian minimal lane walkable satu tile jika jalur yang dituju satu karakter; target dua tile untuk lintasan umum. Pagar, kanal, talud, gerbang, irigasi, keran, pintu air: sambungan tile, physical footprint, depth, jalur, state buka/tutup, hotspot.
- Pohon dewasa target awal siluet 2–3 tile lebar × 2.5–4 tile tinggi; batang ground footprint berbeda dari tajuk. Semak 0.5–1.25 tile lebar, 0.4–1 tile tinggi; bunga/rumpun/pot kecil 0.25–0.75 tile. Spesies, perspektif, vegetasi besar/kecil boleh berbeda dengan blueprint; jangan menyamakan semua tanaman dekorasi.
- Efek kecil aksi/water splash/partikel target awal 0.25–1 tile, area effect mengikuti radius mekanik; bayangan berdasarkan contact footprint; night/weather overlay mengikuti scene/viewport, tidak dibandingkan H. Ukur efek, alpha, durasi, depth dan FPS; tidak menghalangi informasi gameplay penting.

### 3F. UI, cerita, audio, vendor
- UI: peran icon, panel, HUD, inventory slot, dialog, quest, map, YZ Phone, Wargapedia, jurnal dan tombol. Target desain awal icon 24–32 CSS px, touch target 44×44 CSS px, body text 14–16 CSS px; uji viewport mobile 393 dan desktop 1280, zoom/DPR, contrast, wrapping, scroll dan keyboard; tidak mengubah world scale.
- Story/cutscene: aspect ratio/presentation per consumer, safe area, no stretch, no hidden content, frame/duration; asset story portrait/photo bukan objek world. Audio: audit metadata/loop/gain/peak/overlap sesuai kategori musik/ambience/SFX, tanpa aturan piksel. Vendor: source/license/atomic restriction, tidak memakai packed artwork baru; ukuran visual hanya setelah use-case dan owner diverifikasi.

## 4. Data contract per asset dan per placement (rencana, bukan migrasi runtime)
Existing catalog tetap authoritative untuk path/hash. Buat measurement registry terpisah dari inventory snapshot; satu row per asset identity dan variant, record placement/consumer terpisah (jangan duplikasi path untuk menyiasati ownership).
- Identitas: assetId, ownerId, objectId, instanceId bila relevan, category, profileId, action, direction, frameIndex, state, usageDomain, sourceFile, runtimeFile, sourceSHA256, runtimeSHA256, consumer refs, scene/location, activeUse verified/unverified.
- Dimensi: sourceCanvas, runtimeCanvas, alphaThreshold, visibleAlphaBounds, visualLandmarks, canonicalBodyReference, targetVisibleRange, measuredVisibleWorldPx, scaleX/Y, rotation, source/runtime pivot, world anchor, handSocket/gripPivot/mouthContact, face zones, footprintTiles, collisionTiles, approach/hotspot, zDepth/occlusion.
- UI/media: display constraints, aspect, CSS target, DPR/viewport; audio duration/sampleRate/channels/gain/loop; irrelevant fields explicit NOT_APPLICABLE.
- Bukti: commit, renderer, viewport, zoom, actual screenshot/video/fixture, measurement method, reviewer, date, decision, corrective action and status. Null unknown; NOT_RUN until measured. Distinguish physical file existence, technical scale PASS, fidelity PASS, functional PASS, owner approved and runtime activation.
- Prioritas awal map bukan defect verdict. Multiple consumers/instances must be enumerated by source search and runtime trace, including dynamic keys. Existing legacy composite/cutting/share is marked for migration not approval, preserve files until gates pass.

## 5. Definition of done per asset/scene
1. Inventory reconciled to current commit; file and hashes validated; no unclassified use without explicit blocker.
2. Scale profile selected, actual bounds and world placement measured; source vs runtime vs UI distinguished; no accidental stretch/zoom.
3. Correct owner/instance, identity/fidelity, pivot/contact/socket and state continuity; no unintended face overlap or object collision.
4. Render and compare on identical logical zoom in both engines, desktop/mobile, relevant scene/action/state; measure actual screenshot and functional collision/path/interaction. Source-only fit or URL preload is not runtime proof.
5. Status PASS/FAIL/BLOCKED/NOT_RUN/NOT_APPLICABLE per gate. Review no-delete/no-replacement without dependency/approval; save compatible.
6. Approvals and release policy apply independently. This planning phase creates no release or implementation authorization; wait for explicit owner direction to begin technical execution.

## Phase 1–2 planning deliverables — 29 November 2026
- [Characters & Attachments](./ASSET_SCALE_PHASE_1_CHARACTERS_AND_ATTACHMENTS.md): 185 body slots, NPC, pose contacts, held-state scale estimates, sockets and visual/functional gates.
- [Farming, Animals & Fishing](./ASSET_SCALE_PHASE_2_FARMING_ANIMALS_FISHING.md): current gameplay consumers, provisional species/stage/infra targets and regression plan.
- [Individual path queue](./asset-scale-phase-1-2-queue-20261129.json): 2,019 distinct paths, 1,102 phase 1, 1,082 phase 2, 165 overlapping; all measurements NOT_RUN. Path-based preliminary scope, not full verified instance/consumer enumeration.
- Planning outputs complete for this scope; measurement and implementation pending explicit owner direction.

## 6. Audit sequence and deliverables
A0 baseline + full path map (documented), reconcile actual tree/consumer/instance ownership before measurement.
A1 A01 + active NPC scale and held items (coffee P0, tea, snack, rice, tool, rod, phone); 197 A01 candidate body/items, 15 masters, 16 legacy props reviewed by identity; do not count attempts as new slots.
A2 Pasirluyu world scenes, farming & irrigation, crop/harvest, animal/egg/fishing; verify tile grid/paths first.
A3 home/shed and NPC rooms, market Inggit/Ayu/Iyan/Widi, architecture & furniture; blockout, depth, collision, hotspots.
A4 trees, decorations, terrain, infrastructure, effects; compare world scale and placement instance inventory.
A5 UI, portraits, audio, cutscenes and references; distinct domain contracts.
A6 vault and Bandung expansion; classify readiness and references, no blanket regenerate; audit active dependents before removal.
Deliverables: source-backed measurement registry, scene-by-scene scale boards (review artifact only, not runtime atlas), issue log with severity, actual before/after screenshots, regression evidence, approval log. P0–P3 in map orders triage, not bug severity. Do not execute these stages until owner directs implementation.
