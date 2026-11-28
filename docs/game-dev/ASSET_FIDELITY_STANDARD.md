# Asset Fidelity & Individual Review — 28 November 2026

Keputusan pemilik: analisis setiap aset secara individual; jangan mengubah detail asli demi kecepatan migrasi. Berlaku pada semua aset, master dan runtime. Atomic standard tetap wajib; tidak mengizinkan cutting atau shared artwork.

## Gate visual
Sebelum edit, lihat file asli pada resolusi yang cukup. Catat identitas, siluet, bentuk, palet, motif, tekstur, shading, ornamen, aksesori, proporsi, perspektif, fungsi, skala, anchor serta consumer. KEEP berarti jangan ubah artwork. Technical fix tanpa perubahan piksel lebih diutamakan. Faithful recreation adalah menggambar ulang satu aset secara setia, bukan crop dari sheet. POLISH terbatas pada masalah terbukti dan tidak boleh menghilangkan detail. Redesign fundamental, perubahan karakter canonical atau penghilangan detail memerlukan persetujuan pemilik sebelum aktivasi. Bila tidak dapat mereproduksi dengan setia, BLOCKED; lanjutkan pekerjaan independen.

Bandingkan original dan kandidat secara visual pada zoom pixel-perfect dan skala runtime. Pose dapat berubah sesuai anatomi dan occlusion alami, tetapi identitas, pakaian, rambut, warna serta proporsi tetap. Jangan menjadikan kandidat golden reference hanya karena validasi ukuran/hash lulus. Periksa animasi, Canvas dan Phaser sebelum promosi. Jangan menyederhanakan artwork untuk mengejar jumlah. Analisis per aset, eksekusi per batch, checkpoint bukan stop point.

## Bukti ledger
Gunakan visual-reviews.json yang sudah tersedia. Untuk review kandidat tambahkan fidelity: {decision, originalPath, originalSHA256, preservedDetails[], changedDetails[{detail,reason,ownerApprovalRequired,ownerApproval?}], missingDetails[], evidence}. Hash review harus sesuai kandidat; referensi asli dan hash wajib ditelusuri serta diverifikasi reviewer. FIDELITY_RECORDED pada Studio berarti format bukti tersedia, bukan pengesahan kualitas atau QA runtime otomatis. Review lama tanpa perbandingan asli tetap sah sebagai standalone review, bukan fidelity PASS. Jangan mengisi bukti yang belum dilakukan. Tidak boleh aktivasi final jika review fidelity belum disetujui. 

## Duplikasi
Gunakan assets:ownership:audit untuk memetakan grup blob. DECLARED_MASTER_RUNTIME_PAIR adalah pasangan yang dideklarasikan manifest, bukan bukti penggunaan aktual atau izin penghapusan. REGISTERED_IDENTITY_CONFLICT perlu perbaikan, OWNERSHIP_UNVERIFIED perlu audit consumer. Semua grup tetap NO_REMOVAL_AUTHORIZED; jangan menyatukan referensi lintas entitas. Katalog tidak membuktikan orphan. 

## A01
Foto yang diberikan pemilik untuk evaluasi wajah adalah referensi privat. Pemilik memilih portrait hasil generasi sebagai arah identitas visual A01 v2; persetujuan arah desain bukan persetujuan runtime. Ikuti `docs/game-dev/A01_VISUAL_IDENTITY_V2_MIGRATION.md`. Jangan menyimpan foto asli di GitHub/public, mengubah roster, cerita, outfit canonical atau mengaktifkan desain baru tanpa persetujuan. Pertahankan artwork lama dan kandidat QA; jangan produksi massal turunan A01 sebelum master exact diimpor dan referensi tubuh/arah disetujui.

## Gate executable
`npm run assets:fidelity:audit` audits the currently registered master artwork; `npm run assets:fidelity:strict` fails if any registered artwork lacks a current original comparison. Both candidate and original file hashes are checked against local bytes. The strict gate is required for release, not a substitute for atomic coverage or human visual/runtime QA. At introduction, 21 registered candidates have no structured fidelity comparison; do not backfill PASS without evidence. Tests use synthetic records; full checkout QA remains required.
