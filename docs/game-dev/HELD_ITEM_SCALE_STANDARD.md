# YZ Farm Life — Held Item Scale & Attachment Standard v1.0
Tanggal: 29 November 2026. Dasar: laporan visual pemilik dari A01 runtime QA di warung Inggit (cangkir terlalu besar menutupi wajah). Standar desain dan gate penerimaan baru; angka adalah target awal world-logical yang wajib dibuktikan pada runtime, bukan ukuran master atau klaim QA lulus.

## 1. Diagnosis dan baseline
World tile 20×20 px; body idle canvas 24×32 px; tinggi anatomi berdiri acuan 29 px. Kandidat konsumsi saat audit menggunakan canvas 20×20, attachmentAnchor [10,10]. Exporter fit sumber utuh ke canvas; PNG kopi dari intake memiliki projected visible alpha sekitar 13.3×12.3–12.5 world px (estimasi dari source bounds, bukan hasil ukur PNG runtime). Canvas menggambar prop native size setelah tubuh; Phaser juga memakai texture native size dan depth depan. Pegangan di tengah gambar bukan titik genggam. Cangkir+tatakan pada artwork katalog tidak cocok untuk pose minum. Jangan mengatasi dengan memperbesar tubuh atau mengubah zoom.

## 2. Skala dan profil visual
Ukuran berikut adalah target visible-alpha bounds dalam world px pada tinggi tubuh canonical 29 px, bukan ukuran artboard. Jangan stretch; ukur lebar termasuk gagang serta tinggi aktual. Untuk humanoid lain gunakan rasio terhadap skala anatomi canonical karakter tersebut, lalu QA. Jangan menormalkan ulang setiap pose atau state; satu skala objek fisik konsisten lintas pose.
| Profil | Target visible W×H | Gate awal / catatan |
|---|---|---|
| CUP_ONE_HAND (kopi/teh) | 5–6 × 5–6 | maks 7×6 termasuk gagang; no saucer ketika diangkat |
| SMALL_SNACK (bala-bala) | 3–5 × 3–5 | maks 6×5; bentuk gigitan terbaca |
| SPOON / utensil kecil | 2–3 × 5–7 | sesuai grip; tidak menutupi mata |
| PLATE / BOWL (nasi tutug) | 8–10 × 5–7 | maks 11×8; posisi dada/pinggang atau meja; jangan angkat piring menutupi wajah |
| PHONE | 3–4 × 5–7 | maks 5×8; layar menghadap pemakai sesuai pose |
| SEED_PACKET | 4–6 × 4–7 | maks 7×8 |
| SMALL_HARVEST / egg / seed | 3–6 × 3–6 | ukur spesies dan varian |
| WATERING_CAN | 9–12 × 7–10 | sesuai gagang dan arah nozzle |
| HOE / SICKLE | bentuk berdasarkan fungsi | ukur handle dan panjang alat terhadap tubuh; boleh lebih panjang dari kepala, bukan alasan membesarkan item kecil |
| FISHING_ROD | bentuk berdasarkan fungsi | rod, line, float independen; panjang dan grip sesuai gameplay |
| LARGE_CARRY / basket / sack | 10–16 × 8–14 | profil dua tangan, berat dan occlusion disengaja; tidak dipaksakan pada pose EAT/DRINK |
Alat panjang dan benda besar memerlukan blueprint tersendiri; dimensi tabel bukan approval visual atau collision final. Perubahan skala di luar gate harus memiliki bukti dan persetujuan desain. Jangan menyamakan icon inventory, produk etalase, dekorasi meja, dan held prop.

## 3. Source dan export
- Pertahankan master HD dan artwork produk saat ini. Buat varian held individual yang memang dirancang untuk aktivitas jika komposisi berbeda, mis. cangkir tanpa tatakan. Tatakan adalah objek meja terpisah jika diperlukan; jangan crop atau cutting gambar cangkir+tatakan, jangan mirror, atlas, packing atau share artwork antar item. Redraw faithful individual jika perlu. Tidak perlu regenerate seluruh produk.
- Boleh mempertahankan canvas item 20×20 transparan selama visible size memenuhi kontrak dan pivot dikalibrasi. Canvas bukan ukuran visual. Alternatif canvas lebih kecil harus disinkronkan ke exporter, catalog, loader dan tes; jangan hardcode offset 10.
- Setiap item/state mempunyai assetId, itemId, usage=held, profile, direction/profile pose, source/runtime paths & SHA-256, canvasSize, visibleAlphaBounds, targetVisibleSize, scale, gripPivotPx, mouthContactPx jika relevan, draw order, provenance dan QA evidence. Satu objek per file. Ukuran wadah/gagang dan grip tidak berubah antara full/partial/empty; pergeseran batas wadah ekuivalen toleransi 0–1 px. Makanan mengecil karena dimakan, bukan karena transform per state. Wadah kosong tetap terlihat hingga selesai; tidak ada item makanan setelah habis.
- Render menggunakan transform seragam dan nearest-neighbor untuk pixel art. Simpan faktor skala berdasarkan referensi objek fisik, bukan fit semua state ke ukuran yang sama. Verifikasi alpha threshold konsisten (mis. >50, laporkan threshold) dan tidak ada clipping.

## 4. Hand socket, pivot, face safety
- Kalibrasi per frame, arah dan pose pada PNG output aktual. handSocketPx pada tubuh berbeda dari gripPivotPx item (gagang atau bagian yang disentuh). worldTopLeft = actorOrigin + handSocket - transformedGripPivot; jika rotasi, putar di titik grip, bukan tengah canvas. Mouth contact hanya saat event teguk/suap, rim dekat bibir, mata dan rambut tetap terlihat. Hold/lower: prop tidak melintasi wajah; sip: hanya kontak lokal bibir/bagian bawah wajah. Jangan menggeser tubuh untuk mengompensasi item yang terlalu besar.
- Ukur polygon/bounds mata, mulut, tangan dan objek pada ukuran runtime; gate awal: tidak menutupi mata pada semua frame, tidak overlap area wajah pada hold/lower, overlap sip/bite terbatas pada area mulut dan prop tidak menggantikan siluet wajah. QA visual wajib untuk perspektif dan arah. Prop harus bersinggungan dengan genggaman (toleransi target 1 px) tanpa melayang, melompat atau menembus tubuh secara janggal.
- Gunakan layer body/prop/hand occlusion sesuai pose dan arah; hand foreground atau mask independen hanya bila diperlukan dan authored atomically, tanpa cutting. Jangan otomatis menggambar semua prop di atas wajah. Canvas dan Phaser harus menerima transform, pivot, depth dan event dari kontrak yang sama; reset state texture/origin/scale tiap pergantian prop. Gunakan fallback utuh jika satu bagian set tidak tersedia/approved; jangan campur prop raksasa dengan badan baru.
- Generic EAT/DRINK berdasarkan profil aksi, bukan SKU; piring/sendok atau dua tangan hanya profil terpisah bila mekanik pose berbeda. Bite/sip event sinkron dengan timeline; jaga transaksi, inventory, stamina, cancel/reload idempotent dan save compatibility. Tidak menambah fitur ekonomi diam-diam.

## 5. Remediasi P0 dan quality gate
1. Re-fetch active branch; ukur actual PNG output ketiga state kopi dan teh. Perbaiki exporter/registry menggunakan target visible profile; jangan sekadar mengecilkan CSS atau layar.
2. Buat cangkir held tanpa tatakan secara individual bila artwork sekarang tidak sesuai. Gunakan ukuran/gagang konsisten dan full/partial/empty terbaca. Perbaiki kopi dahulu, teh, bala-bala dan nasi tutug berikutnya. Aset produk/master lama tetap disimpan. Gunakan zero-incremental-cost tools; bila artwork baru tidak tersedia lanjutkan kalibrasi teknis yang sah dan laporkan blocker.
3. Kalibrasi setiap hand/mouth pivot terhadap badan A01; buat pengujian data-driven untuk ukuran, grip, face overlap, state transition, fallback, no clipping, identitas file dan rasio. Jangan memalsukan PASS atau memakai placeholder sebagai final.
4. Asset Studio: tampilkan body+held prop pada zoom 1x/4x, grid 20 px, bounds, pivot, face zones, full/partial/empty dan playback. Buat bukti sebelum/sesudah di warung Inggit pada Canvas dan Phaser, desktop/mobile; jalankan hold, raise, sip/bite, lower dan cancel. Uji alat/prop lain dan pastikan tidak ada perubahan skala tubuh.
5. Jalankan tes terkait motion/studio/browser dan qa:check; rilis hanya setelah approval visual dan gate qa:release sesuai AGENTS.md/deployment policy. Tidak ada deployment atau aktivasi final dari dokumen ini.
