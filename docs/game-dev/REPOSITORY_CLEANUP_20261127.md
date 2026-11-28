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

## Tahap 2: hapus mirror imported pada kandidat cleanup
- game-assets/imported: 2.965 path, 197.565.766 byte dihapus pada kandidat. 2.949 path memiliki blob identik di luar folder; 16 path tersisa adalah empat jenis metadata berulang (README C-series dengan tambahan catatan deduplikasi di versi canonical, PREVIEW A-series dan tilemap vendor berbeda CRLF/LF, manifest A-series identik setelah penggantian jalur sheet). Seluruh empat paket canonical memiliki versi metadata yang sama. Tidak ada artwork unik di mirror.
- game-assets/yz-farm-life: 2.838 path, 80.224.431 byte; kurasi per paket, bukan menghapus semua. Jangan membuat shared asset lintas entitas untuk mengurangi file.
- game-assets/catalog dan library: generator mencakup tracked media; regenerasi kedua indeks saat media berubah. Test game-asset-database, game-asset-categories dan game-runtime-assets menuntut referensi utuh. Batas jumlah historis pada tes tidak boleh dilonggarkan tanpa pengganti kontrak berbasis fungsi.
- Skills: pertahankan yang diwajibkan AGENTS.md, termasuk Humanizer upstream. Periksa tumpang tindih sebelum konsolidasi; jangan menambah skill baru dalam cleanup. Dokumen historis: ringkas/keluarkan jika tidak ada consumer atau nilai pengembangan.
- Lindungi roster 248, semua ID/profesi/portrait key canonical, Character Bible, portrait terkait, legacy NPC aktif dan seluruh data pemain. Aset unik berkualitas untuk ekspansi dapat dipindahkan ke arsip eksternal setelah tersedia dan tervalidasi; aset usang tanpa nilai dapat dikeluarkan setelah audit dan QA. Jangan menyatakan Git history sudah terhapus.

Katalog diregenerasi dengan fungsi generator dari Git tree: 4.949 → 2.798 media, 1.503 blob unik tetap sama, 3.446 → 1.295 salinan ekstra. Ringkasan kategori baseline cocok persis dengan generator; 14 indeks kategori dan summary dibangun ulang, duplicateOf menunjuk path tersisa. Tidak ada perubahan test atau kontrak NPC. Audit terarah skrip aset, katalog, model dan tes tidak menemukan dependensi langsung ke mirror kecuali aturan klasifikasi lama dan indeks hasil generate. Pencarian bukan pengganti audit semua dynamic references. sourceArchive dalam pasirluyu-story.json adalah provenance historis (commit tersedia), bukan file yang dibaca runtime berdasarkan inspeksi terarah. Rollback: revert commit atau restore mirror dari parent, regenerasi indeks. 

QA: diff/tree verification wajib; full CI, build, dual renderer dan runtime QA belum dijalankan di sesi ini. Tidak merge main/deploy sebelum gate kandidat lulus. 

## Tahap 3: pisahkan master artwork dari distribusi publik — 28 November 2026
- 15 master PNG (11.768.068 byte) yang sudah mempunyai ekspor runtime terdaftar dipindahkan byte-identik ke `game-assets/masters/`, tanpa mengubah 15 URL runtime atau SHA256. Katalog runtime-raster-exports dan pasirluyu-field-atoms diperbarui; generator dan indeks kategori mengenali source-master. Test runtime kini juga mewajibkan master di luar public serta file lama tidak terpublikasi. Tidak menghapus master, tidak menambah salinan, tidak menurunkan kualitas runtime. Ukuran checkout Git pada dasarnya tidak berkurang dari pemindahan ini; direktori public turun 11,77 MB bruto, sebelum build/kompresi.
- V2/V3 masih memuat furniture/lamp/shelf runtime aktif bersama V6/V7/V8; nomor versi lama bukan bukti obsolete. Video sluice-poster.mp4 adalah cutscene aktif. Kandidat prototipe lain tetap ditahan sampai audit referensi dan QA pengganti. Tidak memilih kualitas artistik berdasarkan hash/nomor versi saja.
- Audit statis terarah atas manifest, loader interior/outdoor dan tes; pemeriksaan tree/hash, generator dan indeks dilakukan; visual/runtime CI belum dijalankan. Rollback dengan revert commit. Jangan merge/deploy sebelum QA.

## Tahap 4: konsolidasi QA — 28 November 2026
- Tambahkan qa:check dan qa:release sebagai satu definisi gate di package.json. Seluruh pemeriksaan Actions sebelumnya tetap tersedia; test save dan asset suite yang identik sudah tercakup dalam test:game, tidak dijalankan dua kali. qa:release menjalankan next build setelah QA, tanpa mengulang typecheck/test:game. Tidak menghapus skrip tes individu.
- Actions tetap aktif, memakai qa:check dan filter perubahan yang lebih luas untuk lockfile, source, semua test dan config; timeout 30 menit. Server 7 adalah jalur kandidat rilis dengan bukti SHA; belum mengubah pengaturan GitHub/runner atau mengakses Server 7. Tidak mengurangi required checks secara otomatis.
- Verifikasi konfigurasi dan cakupan command secara statis. Full QA, build, browser, login/save dan deployment belum dijalankan. Actions sebelumnya startup_failure dengan nol job; sebab belum diketahui. Tidak ada perubahan NPC, artwork, gameplay, dependensi atau database.

## Tahap 5: efisiensi instruksi GitHub
- Ringkas AGENTS.md dengan routing domain dan tetap jaga hard rule, NPC, cutscene, quest, QA dan deployment. Indeks docs diperbarui. Perbaiki konflik visual 16px/atlas, boundary satu-repo, dan setup SQL pertanian. Keluarkan docs/BASE-TEMPLATE.md dan docs/OPERATIONS-V2.md dari kandidat game (khusus aplikasi pertanian, riwayat tetap ada). Pencarian referensi terarah tidak menemukan tautan langsung; bukan audit seluruh branch. Jangan jalankan prosedur SQL lama.
- Pertahankan tujuh skill: fungsi atomic/art, Humanizer/dialogue/encyclopedia, cutscene dan deployment berbeda; checksum upstream tidak diubah. Ringkas duplikasi aturan pada dialogue dan encyclopedia. Tidak mengubah NPC, aset, runtime, test atau database. Dokumen historis lain tetap bahan audit; belum semua konflik dibersihkan. QA statis dan link check; full runtime belum dijalankan. Rollback via revert.
