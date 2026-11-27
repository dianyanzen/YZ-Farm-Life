# Repository cleanup — 27 November 2026
Scope: kandidat migrasi game, bukan main atau live. Pemilik meminta efisiensi sebelum penambahan fitur/skill, termasuk mengeluarkan duplikat dan artefak tidak relevan; roster NPC tetap dilindungi.

## Tahap 1: arsip root
Baseline 3092ce0a684f0a16ec91748520054a5adb17066f: 7.535 blob path, 500.051.612 byte checkout, 1.420 grup duplikat nonempty, 4.491 salinan ekstra (253.959.096 byte). Git blob deduplication membuat angka tersebut berbeda dari ukuran Git pack/clone history.

| File dikeluarkan | Byte | Alasan |
| --- | ---: | --- |
| YZ_Farm_Life_Bandung_151.zip | 40032377 | Arsip paket historis, bukan file runtime; tersedia di Git history |
| YZ_Farm_Life_Explore_Bandung.zip | 48924107 | Arsip paket historis, bukan file runtime; tersedia di Git history |
| Alur_YZ_Farm_Life_Bandung.html | 68007 | Salinan byte-identik; copy tetap di game-assets/yz-farm-life |
| Bandung_Selepas_Senja.html | 4743553 | Salinan byte-identik; copy tetap di game-assets/yz-farm-life |

Total 93768044 byte bruto dikeluarkan dari tree. .dockerignore sudah mengecualikan ZIP dan HTML; root HTML juga di luar public. Inspeksi package.json, Dockerfile, skrip atlas, export, migration, katalog, test aset serta dokumen terkait tidak menemukan referensi eksplisit ke empat nama tersebut; pencarian GitHub tidak menemukan hasil tetapi bukan bukti lengkap karena indeks belum pasti. Generator atlas menerima SOURCE.zip sebagai argumen; arsip historis dapat dipulihkan dari commit baseline bila diperlukan. Isi ZIP tidak diekstrak atau dibandingkan sepenuhnya. HTML memiliki copy identik: game-assets/yz-farm-life/bandung-151/Mulai-di-sini.html dan game-assets/yz-farm-life/explore-bandung/Bandung-Selepas-Senja.html. Tidak ada perubahan media terindeks, runtime, roster, Character Bible, save, database, atau deployment. Tidak ada history rewrite. Rollback: revert commit cleanup atau restore empat path dari baseline.

## Tahap 2: target prioritas, belum dihapus
- game-assets/imported: 2.965 path, 197.565.766 byte; 2.949 path (197.213.918 byte) memiliki blob identik di luar folder, 16 path (351.848 byte) tidak. Audit relative path, manifest, provenance, license, source/master, NPC, generator dan runtime sebelum hapus.
- game-assets/yz-farm-life: 2.838 path, 80.224.431 byte; kurasi per paket, bukan menghapus semua. Jangan membuat shared asset lintas entitas untuk mengurangi file.
- game-assets/catalog dan library: generator mencakup tracked media; regenerasi kedua indeks saat media berubah. Test game-asset-database, game-asset-categories dan game-runtime-assets menuntut referensi utuh. Batas jumlah historis pada tes tidak boleh dilonggarkan tanpa pengganti kontrak berbasis fungsi.
- Skills: pertahankan yang diwajibkan AGENTS.md, termasuk Humanizer upstream. Periksa tumpang tindih sebelum konsolidasi; jangan menambah skill baru dalam cleanup. Dokumen historis: ringkas/keluarkan jika tidak ada consumer atau nilai pengembangan.
- Lindungi roster 248, semua ID/profesi/portrait key canonical, Character Bible, portrait terkait, legacy NPC aktif dan seluruh data pemain. Aset unik berkualitas untuk ekspansi dapat dipindahkan ke arsip eksternal setelah tersedia dan tervalidasi; aset usang tanpa nilai dapat dikeluarkan setelah audit dan QA. Jangan menyatakan Git history sudah terhapus.

QA: diff/tree verification wajib; full CI, build, dual renderer dan runtime QA belum dijalankan di sesi ini. Tidak merge main/deploy sebelum gate kandidat lulus. 
