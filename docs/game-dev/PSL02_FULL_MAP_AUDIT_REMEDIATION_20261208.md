# Audit dan Remediasi Peta PSL-02 — 8 Desember 2026

**Status:** kandidat lokal lulus build dan QA; persetujuan visual pemilik masih menunggu. Kandidat belum di-commit, di-push, digabung ke `main`, atau dipasang ke Tester publik.

## Baseline

- Worktree: `YZ-PSL02-Full-Map-Audit-20261208`
- Branch: `codex/psl02-full-map-audit-20261208`
- HEAD dasar: `9b868f86dfd4764d5d4e48a5b429d0329810aa57`
- `origin/main` pada worktree: `12ffc2ca9d63b1839742a3070f476d3c18f989ab` (ancestor HEAD)
- Hasil build: `dist-psl02-full-map-audit-v17-20261208`
- SHA-256 HTML kandidat runtime: `b4411fd21c797a725f2f9571aa9164e4f53e476a142aa31f9cf33cfa06f0de26`
- Snapshot kode kandidat memakai perubahan working tree di atas HEAD; bukan commit baru.

## Temuan dan perbaikan

1. Jalan penghubung utara dan selatan dirender sebagai lintasan lurus vertikal, satu belokan pendek, lalu sambungan horizontal. Bentuk navigasi dan collision scene tetap milik geometri game yang sudah ada.
2. Jalur batu 30 tile menghubungkan muka rumah, gudang, dan jalan. Pemeriksaan menemukan nol konflik, awal jalur di rumah, dan sambungan ke jalan.
3. Material jembatan lama memiliki arah papan yang tidak sesuai dengan bentang timur–barat. Kandidat INF-17 memakai papan melintang pada dek. Material baru adalah surface visual; batas air, dek, dan collision tidak diubah.
4. Border vegetasi utara berisi 19 kanopi pohon dan 32 tanaman bawah. Tepi barat memiliki 14 tanaman tepi sungai; border timur memiliki 31 tanaman dan dua aset yang sengaja sedikit melewati batas. Penempatan border hanya memakai vegetasi.
5. Pagar kebun memakai empat segmen di sisi utara dan dua jalur berorientasi barat. Sisi timur dan selatan tetap terbuka. Collision gameplay tidak berubah.
6. Kandidat gambar bibir bed FRM-21 yang membentuk rim berlebih dihapus dari paket runtime. Permukaan kebun memakai satu aset TER-13 di bawah 48 petak interaktif.
7. Builder sekarang mengikuti skema manifest yang terverifikasi: hash master, input kandidat, dan hasil optimasi runtime diperiksa sebagai tiga berkas berbeda. Inventory menyertakan path, hash, skala tampilan, pivot, layer-z, collision, interaksi, dan callsite renderer.

## Skala dan cakupan peta

- Peta 48×24 tile. Satu tile desain 40 px; renderer memakai 20 px, faktor skala 2.
- A01 berdiri 58 px dalam skala desain dan 29 px dalam renderer. Kandidat prop memakai skala seragam dan rotasi 0°.
- Ada 34 objek authored, 13 target interaksi, 120 anchor scenery, dan 48 sel kebun kanonik.
- Inventory runtime: 54 kandidat prop, 10 material permukaan, 214 gambar prosedural, 22 aset lingkungan, 80 frame karakter, dan 7 aset irigasi.

## Provenance gambar

- Satu panggilan native ImageGen menghasilkan master material dek INF-17: `masters/INF-17-bridge-deck-transverse-planks-imagegen-v1.png` — SHA-256 `97fb7588e6823b7370a4925c0ea6cce850a59d94378f5dee5255cb5f6ed0a3a8`.
- Pemrosesan CPU membuat derivative tile INF-17 berukuran 256×256 dengan sisi berlawanan identik — SHA-256 `281e006c9ff4e9f3326d67fa1965f3018c9fa1836f16b13605230a7dbca23eb7`. Build menghasilkan runtime derivative 36.508 byte — SHA-256 `84fa29c550f17f0ba202931cb65f190819c7df98174adb40f04934c8852ebda5`.
- Master TER-13 yang dipakai: `masters/TER-13-contiguous-furrow-pixel-art-imagegen-v2.png` — SHA-256 `0f5e242f9423d7d7440709726dc4aa34053148ca8d337c59717c5df9e4d5d17f`. Runtime image 415×311 berukuran 178.892 byte — SHA-256 `e8a3816083f803f96abe285369cb63daadbf0a9070cf6873c6efd3c47b392879`.
- INF-17 dan TER-13 masih berstatus kandidat; hash dan QA tidak berarti persetujuan visual.

## Gerbang verifikasi

- `node tests/game-hd-farm-assets.mjs`: **PASS** — 54 gambar prop, alpha, skala, hash master; 10 material RGB dengan sambungan tepi identik.
- `node tests/game-hd-farm-shared.mjs`: **PASS** — 797 tile terjangkau, 355 tile terblokir, 48/48 petak dan 13 target.
- Build v17: **PASS** — 258 rekaman skala aset; 64 berkas kandidat; 104.153.706 byte sumber menjadi 1.102.098 byte untuk 64 file kandidat.
- Smoke browser: **PASS** — 78 pemeriksaan core; 32 titik traversal; desktop dan mobile; kontrol mobile; siklus cangkul–tanam–siram–istirahat–panen; irigasi terbuka/tertutup; 48 petak dapat dijangkau.
- Collision: **PASS** — jembatan kontinu, kaki pada piksel transparan bisa lewat, piksel solid terblokir, air menghentikan gerak, dan footpath dapat dilalui.
- Permintaan eksternal: **0**. Error console: **0**. NPC baru: **0**.
- Pratinjau komposisi seluruh peta menggunakan backing canvas inspeksi QA. Kamera dan skala permainan tidak diubah.

## Bukti

- QA lengkap: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/psl02-evaluation.json`
- Inventory penempatan dan hash: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/psl02-map-asset-placement-inventory.json`
- Build evidence: `dist-psl02-full-map-audit-v17-20261208/lab/psl02/build-evidence.json`
- Runtime asset manifest: `dist-psl02-full-map-audit-v17-20261208/lab/psl02/runtime-asset-manifest.json`
- Screenshot seluruh peta: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/full-map-composition-desktop.png`
- Preview seluruh peta 1280×720: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/full-map-composition-review-1280.png`
- Screenshot mobile: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/mobile-390x844.png`
- Screenshot batas kanopi dan vegetasi: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/north-canopy-east-vegetation-desktop.png`
- Screenshot pagar kebun: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/home-garden-north-west-fence-desktop.png`

## Batas promosi

Kandidat ini siap untuk tinjauan visual lokal. QA otomatis tidak menggantikan penilaian pemilik terhadap gaya, skala, dan komposisi seni. Pertahankan status belum disetujui sampai screenshot ditinjau; setelah itu barulah perubahan dapat dipromosikan sesuai kebijakan Tester. Build ini tidak memakai database, login, API produksi, atau domain publik.

## Menjalankan ulang

Pilih nama output dan folder evidence baru untuk setiap percobaan agar hasil terdahulu tidak tertimpa:

```powershell
$env:YZ_PSL02_OUTPUT = 'dist-psl02-full-map-audit-next'
$env:YZ_PSL02_EVIDENCE_DIR = 'docs/game-dev/evidence/psl02-full-map-audit-next'
node scripts/deploy/build-psl02-optimized-tester.mjs
```
