# Evaluasi Visual dan Posisi PSL-02 — 9 Desember 2026

## Kesimpulan

Kandidat v17 **kuat pada fungsi dan navigasi, tetapi belum mencapai standar visual profesional/natural atau siap disebut final**. Semua QA otomatis yang dijalankan lulus. Tinjauan ini menemukan beberapa hal yang luput dari gate: lebar jalan berubah mengikuti arah segmen, 48 sel kebun sulit dibaca sebagai petak terpisah, komposisi interior timur/selatan masih terbuka, dan satu kandidat pohon dewasa terlalu pendek dibanding A01. Persetujuan visual pemilik tetap diperlukan.

Penilaian berikut adalah tinjauan visual/UX subjektif berdasarkan screenshot game, inventory dan source geometry, bukan skor otomatis:

| Aspek | Nilai | Alasan utama |
|---|---:|---|
| Fungsi game dan keterjangkauan | 4/5 | 78 core checks; 48/48 petak; 13 target; 32 titik traversal; desktop dan mobile lulus. |
| Skala dan titik pijak | 3.5/5 | Skala tile/A01 dan pivot kandidat dicatat; beberapa pohon belum konsisten. |
| Penempatan fungsi | 3.5/5 | Rumah, gudang, persemaian, kebun, tangki, warung dan kandang punya zona; kompos jauh dari kebun. |
| Naturalitas dan komposisi | 2.5/5 | Border utara hidup, tetapi interior timur/selatan relatif kosong dan barisan kanopi berulang. |
| Konsistensi seni | 3/5 | Palet cukup serasi, tetapi karakter, tanah pixel-art, bangunan dan vegetasi punya tingkat detail/render berbeda. |
| Kesiapan visual untuk promosi | 2/5 | Master masih kandidat; kamera tepat 25° belum bisa dibuktikan dari PNG; temuan jalan dan keterbacaan kebun belum ditutup. |

## Yang sudah kuat

- 48×24 tile; skala renderer 20 px/tile berpasangan dengan standar desain 40 px/tile. A01 tampil 29 px di renderer (58 px desain).
- 34 objek authored, 13 target interaksi, 48 sel kebun dan 120 anchor scenery tercatat dengan posisi, pivot, skala, collision dan callsite.
- Smoke lulus untuk 797 tile terjangkau, 48 petak, collision tepi air/jembatan, jaringan irigasi, desktop, portrait dan landscape mobile. Tidak ada console error atau request eksternal; NPC baru tetap nol.
- Klaster rumah–gudang–persemaian dan klaster warung–bangku–meja–kandang–palung secara fungsi masuk akal. Keran/tangki berada di tepi kebun; orang-orangan sawah di bawah petak; kandang, palung, tempat minum dan jerami berdekatan.
- Border utara menempatkan 19 pohon kanopi dan 32 tanaman bawah; sisi timur 31 tanaman. Aset yang sedikit melewati batas peta memang sesuai arahan pemilik.
- Pagar kebun berada di utara dan barat (4 modul + 2 jalur), sisi timur/selatan terbuka, dan akses gameplay tidak berubah.
- Sparrow tidak dirender. Ini sesuai aturan art direction yang melarang burung statis terbang pada loop.

## Review UI/UX dari layar permainan

- Struktur HUD mengikuti keputusan 6 Desember: status ringkas di strip atas, alat dan aksi di area bawah, tanpa minimap atau kartu karakter mengambang. Ini menjaga dunia tetap terbaca.
- Kontrol sentuh punya target minimum 44 px; tombol Aksi berukuran 52–64 px dan pilihan alat aktif terlihat jelas. Kontras panel cokelat dengan label terang baik pada screenshot yang ditinjau. Jangan mengecilkan target saat merapikan layout.
- Portrait 390×844 menyediakan ruang dunia yang cukup untuk melihat petak dan bangunan. Landscape 844×390 membatasi tinggi pandang; pertahankan ukuran tombol dan optimalkan tinggi panel sebelum mengurangi area permainan.
- Screenshot lama menampilkan petunjuk WASD pada ponsel dan tidak menyebut pad arah. Source lab kini memilih petunjuk sentuh/pad untuk coarse pointer atau layar ≤600 px, dan petunjuk WASD/klik serta E/Shift untuk desktop. Perubahan ini belum diverifikasi melalui render ulang.
- Tombol Menu berada di dalam elemen `role="group"`. Label grup diperbarui dari “Pilih alat” menjadi “Alat dan menu”, dan diberi jarak visual 8 px dari tiga alat. Ini memperjelas konteks aksesibel tanpa mengubah fungsi tombol.
- Strip status memakai huruf sekitar 11 px pada layar sempit. Informasinya ringkas, tetapi perlu dinaikkan sedikit jika ruang memungkinkan atau diberi mode kontras/ukuran yang lebih jelas; jangan memadatkan informasi baru di status bar.
- Status interaksi dan instruksi memakai area pesan yang sama. Pastikan pesan sukses, gagal, dan petunjuk alat tetap jelas, sementara pesan sementara tidak menghilangkan instruksi sentuh secara permanen.

## Temuan prioritas

### P0 — Lebar jalan bergantung pada arah

`curveRoad()` menerapkan `ctx.scale(MW,MH)` lalu mengatur `lineWidth` di ruang normalisasi. Peta lebarnya 960 px dan tingginya 480 px, sedangkan lebar jalur desa disetel `.022`. Prediksi geometri sumber: segmen vertikal sekitar 21.1 px renderer (1.06 tile), sementara segmen horizontal sekitar 10.6 px (0.53 tile); angka raster ini belum diukur ulang dengan pixel ruler pada hasil render. Standar art direction meminta jalur desa sekitar satu tile dan pengukuran tegak lurus di centerline. Gate saat ini hanya memeriksa bahwa jalur lebih sempit dari jalan utama, belum bahwa lebar konstan atau sesuai target. Konfirmasi pada render menjadi langkah pertama sebelum perbaikan.

### P0 — Petak kebun belum cukup terbaca

Mesin dan hit-test memastikan 48 sel terpisah, tetapi screenshot bed TER-13 tampak sebagai satu massa tanah bergalur horizontal. Batas delapan kolom hampir tidak terbaca saat tanah belum ditanami. Tambahkan pembeda visual yang halus per sel/state (tanpa mengembalikan rim berat atau melemahkan gate) agar pemain paham tiap titik aksi.

### P1 — Komposisi masih berat di border

84 dari 120 anchor scenery (70%) berada di dua zona border utara dan timur. Screenshot seluruh peta menunjukkan kanopi utara efektif, tetapi lapangan tengah-timur dan sisi selatan masih mempunyai hamparan rumput panjang tanpa fungsi visual. Isi ruang dengan kelompok yang punya alasan tempat—kebun buah, area kerja, tepi jalan/air—bukan taburan acak. Jumlah objek authored saja tidak mewakili kepadatan visual.

### P1 — Barisan pohon utara terasa ditanam seragam

Kanopi menyambung dan mengisi batas, tetapi jarak trunk dan pengulangan siluet membentuk ritme hampir satu baris. Pecah menjadi kelompok rapat dan celah pandang yang bervariasi; stagger understory supaya hutan terasa tumbuh alami tanpa menutup jalur atau menambah collision sembarang.

### P1 — Salah satu pohon dewasa terlalu pendek

Inventory kandidat `tree3`/PSL02-WO-403 mencatat tinggi visual 28.8 px renderer, setara 57.6 px desain atau kira-kira 0.99× A01. Lab skalanya mengusulkan sekitar 1.18× A01. Standar meminta pohon dewasa terbaca meyakinkan lebih tinggi daripada karakter. Periksa spesies dan titik pangkalnya di zoom gameplay yang sama; naikkan ukuran atau tetapkan jelas sebagai pohon muda/kerdil.

### P1 — Fungsi kebun belum diterjemahkan sepenuhnya ke tata ruang

Klaster ayam sudah rapat dan tangki dekat petak. Sebaliknya, kompos berada di tile (43,15), jauh di seberang sungai dari kebun (tile x=2–9, y=8–13). Jika kompos adalah layanan kebun, pindahkan ke margin kebun atau jelaskan fungsi lokasi timurnya. Pijakan batu 30 tile rumah–gudang–jalan lolos collision dan menyambung, tetapi panjang/luas paving perlu ditinjau terhadap arahan “landing pintu kecil”; jangan sampai halaman lebih terasa seperti jalan beraspal daripada pekarangan.

### P2 — Gaya material dan hidrologi perlu tinjauan satu layar

Screenshot memperlihatkan tanah pixel-art bergalur, karakter sprite beresolusi rendah, bangunan tile-detail dan pepohonan painterly HD. Palet cukup harmonis, tetapi batas detailnya belum sepenuhnya menyatu. Saluran U di sisi timur/selatan dan material jalan juga tampak rapi/bersudut; periksa apakah itu pipa, saluran terbuka, atau jalur servis agar tiap bentuk terbaca sebagai satu sistem hidrologi.

### UI/UX — Koreksi yang sudah diterapkan, masih perlu verifikasi layar

Petunjuk kontrol kini menyesuaikan perangkat, dan grup aksesibel Menu sudah dilabeli dengan tepat. Langkah berikutnya adalah verifikasi render portrait/landscape dan keyboard desktop, lalu perbaiki bila perubahan memotong tombol atau menutup dunia. Pertahankan target sentuh ≥44 px, area HUD bawah, dan status strip ringkas. Area status interaksi masih dapat menggantikan instruksi awal setelah aksi; evaluasi screenshot belum membuktikan perilaku pesan setelah rangkaian interaksi panjang.

## Batas verifikasi

- Screenshot membuktikan komposisi dan skala pada resolusi yang diuji, tetapi **tidak membuktikan sudut kamera sumber tepat 25°**. Aset 2D sendiri tidak menyimpan informasi sudut kamera.
- QA tidak menggantikan review visual manusia. 54 prop, 10 material, 22 aset lingkungan, 214 gambar prosedural, dan 80 frame tercatat, tetapi tidak semua 214 gambar prosedural diperiksa satu per satu pada kontak-sheet.
- Semua master yang dipakai masih berstatus `HD_MASTER_CANDIDATE_NOT_RUNTIME_APPROVED`. Belum ada promosi ke main atau Tester publik.

## Bukti

- Full map: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/full-map-composition-review-1280.png`
- Tepi kanopi/timur: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/north-canopy-east-vegetation-desktop.png`
- Petak dan pagar: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/home-garden-north-west-fence-desktop.png`
- Jembatan/jalan: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/walk-bridge-west-landing-desktop.png`
- Inventory posisi/hash: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/psl02-map-asset-placement-inventory.json`
- QA browser: `docs/game-dev/evidence/psl02-full-map-audit-20261208/candidate-v17-final/psl02-evaluation.json`

## Batas perubahan

Dalam kelanjutan evaluasi ini, hanya copy petunjuk input, label aksesibel dan jarak visual Menu pada lab kandidat yang diubah. Gameplay, aset, collision, branch `main`, deployment dan Tester publik tidak diubah. Worktree kandidat sudah memuat perubahan implementasi dan aset yang belum dikomit dari pekerjaan sebelumnya; semuanya dibiarkan utuh. Perubahan UI baru belum diuji ulang di browser.
