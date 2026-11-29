# World Geographic Deep Audit — 29 November 2026

**Arsip audit awal delapan kelurahan; status PARTIAL.** Temuan awal di bawah menggunakan polygon historis dan OSM. Setelah audit ini, sumber resmi Bandung Geodata WFS berhasil diperoleh untuk seluruh 18 kelurahan. Untuk angka dan keputusan terkini, gunakan [Grand World Atlas Three Districts Review](WORLD_ATLAS_THREE_DISTRICTS_REVIEW.md), [registry kandidat](world-atlas-three-districts-candidate.json), dan [laporan validasi terbaru](WORLD_ATLAS_GEO_VALIDATION_REPORT.md). Temuan lama seperti “batas resmi belum tersedia” tidak lagi berlaku. Empat scene Pasirluyu dan runtime tetap utuh.

## Metode yang dapat diulang

Jalankan `python -m pip install shapely pyproj`, lalu `python docs/game-dev/world-geography/audit.py` dan `python docs/game-dev/world-geography/validate.py`. Raw historis/OSM diunduh ke cache temp eksternal repo (`YZ_ATLAS_CACHE` dapat mengubah lokasi). Manifest menyimpan URL, checksum SHA-256 dan waktu run. Polygon historis memakai CRS84, diubah menjadi EPSG:32748 untuk luas dan panjang. OSM API `map` dipecah menjadi 24 bbox; way dideduplikasi menurut ID, lalu di-overlay dengan delapan polygon historis. Karena snapshot OSM berubah, pengulangan di kemudian hari mungkin menghasilkan checksum/jumlah berbeda.

Geometri jalan dan air dalam JSON hasil ini berasal dari © OpenStreetMap contributors, ODbL 1.0; data tersebut dipisah dari atlas game. Simpan atribusi dan kewajiban ODbL saat menggunakan atau mendistribusikannya. Polygon historis tidak disalin ke repo karena lisensinya belum ditemukan. Hasil hitungan polygon bukan batas resmi.

## Temuan batas

Kedelapan polygon historis valid secara Shapely dan memiliki CRS yang dinyatakan. Shared boundary Pasirluyu: Ancol 2616 m, Ciseureuh 1108 m, Burangrang 745 m, Cijagra 1487 m, Wates 1043 m, Mengger 1110 m, dan Kelurahan Batununggal 333 m. Itu mendukung tujuh tetangga kandidat dalam dataset lama; tidak membuktikan batas resmi saat ini atau akses jalan. Pairwise overlap delapan polygon terukur 0 m². Gap seluruh kecamatan tidak dapat diuji dari subset delapan kelurahan.

Relasi administratif [OSM Pasirluyu 13290170](https://www.openstreetmap.org/relation/13290170) versi 6 berhasil dirakit dari anggota way: polygon valid, luas 1,0366 km². Ia hampir sama dengan polygon historis 1,0387 km² (irisan 1,0321 km²; beda simetris 0,0111 km²), tetapi keduanya berbeda dari [luas BPS Pasirluyu 2023 0,83 km²](https://bandungkota.bps.go.id/id/statistics-table/1/NDEyNCMx/luas-daerah-menurut-kelurahan-di-kecamatan-regol--2023.html). Kesamaan OSM dengan data historis tidak menjadikannya batas resmi; kemungkinan keduanya saling bergantung belum diaudit.

**Konflik Wates:** luas polygon historis terukur 0,7047 km², sedangkan [tabel BPS Bandung Kidul 2022](https://bandungkota.bps.go.id/id/statistics-table/1/MjIxMCMx/total-population--percentage-distribution-of-population--area--population-density--and-sex-ratio-o-by-village-in-bandung-kidul-subdistrict--2022.html) menyebut 1,57 km². Selisih 0,8653 km² (sekitar 55% dari angka BPS) terlalu besar untuk dianggap pembulatan. Penyebabnya belum dapat dipastikan tanpa polygon resmi berversi. Jumlah tujuh slot Wates tidak boleh dijustifikasi dari luas historis itu.

## Jalan, air, jembatan, dan landmark

Snapshot OSM memuat 2544 way `highway` dan 75 way `waterway` yang beririsan dengan polygon pembanding, serta 178 titik fasilitas publik bernama. Terdapat 71 way jalan bertag `bridge`; 46 di antaranya berpotongan secara geometri dengan way air OSM. Ini **kandidat penyeberangan OSM**, belum 46 jembatan terverifikasi di lapangan atau sumber resmi. Way dapat terpotong di batas, node tidak selalu tersambung, dan posisi layer/terowongan perlu audit per simpang. Semua geometri, ID sumber dan kelurahan yang diiris tercatat dalam registry terpisah.

Contoh jalan yang sekarang memiliki geometri OSM: Soekarno-Hatta (39 way), Mohammad Toha (18), BKR (15), Buah Batu termasuk nama variasi (70), Sukaati (26), Srimahi (12), Kembar (43), Cilentah (8), Murdasan (4), dan Waas (17). Jalan Pelajar Pejuang dan Gatot Subroto hanya bersinggungan sangat pendek dengan cakupan delapan polygon. Nama persis `Terusan Buah Batu` dan `Terusan Batununggal` tidak muncul dalam hasil overlay, meskipun ada referensi nama/ruas sebelumnya. Absennya label OSM bukan bukti ruas tidak ada.

OSM membedakan `Ci Kapundung` (6 way), `Ci Kapundung Kolot` (5), `Saluran Cipalasari` (10), dan aliran lain. Overlay `Ci Kapundung` mengenai Pasirluyu, Burangrang, Cijagra, Mengger dan Batununggal; `Saluran Cipalasari` mengenai Ciseureuh, Wates, Pasirluyu dan Mengger. **Keputusan pemilik setelah audit:** Cikapundung game sengaja melewati Kebun Pasirluyu (PSL-02), calon Peternakan Wates (WAT-01), dan Bantaran Pasirluyu (PSL-04) untuk cerita. Ketiganya adalah kontinuitas fiksi yang ditetapkan, bukan klaim trase nyata. ANC-05 dan MGR-01 dalam urutan V1 masih perlu keputusan desain. GIS membimbing kemiripan lingkungan dan pilihan referensi, tidak dipakai untuk membatalkan ketiga titik cerita. Urutan vertex OSM tidak dipakai sebagai arah hulu–hilir nyata.

`riverBanks(y)` di `src/lib/game/model.ts` membentuk kanal game berbasis interpolasi piksel; `fieldCanalBank(y)` membentuk tepi kanal kebun dengan fungsi Gaussian dan sinus. Keduanya geometri desain lokal, tidak memiliki koordinat bumi. Tidak ada transform yang membuktikan bentuk tersebut sama dengan garis sungai OSM.

## Audit 52 slot dan 72 edge

Seluruh 52 slot memiliki catatan pada `world-atlas-slot-mapping-review.json`; seluruh 72 edge pada `world-atlas-connectivity-review.json`. Kelima puluh dua ID/koordinat unik, seluruh edge kardinal dua arah, dan 52 simpul terjangkau dari PSL-02 apabila semua edge dibuka. Lima belas edge antarwilayah mempunyai panjang batas regional dan jumlah way jalan OSM yang melintasi kedua polygon sebagai **petunjuk regional**, bukan pembuktian edge slot. Karena tidak ada footprint geografis atau transform global untuk tiap slot, status geografis 52 slot dan 72 edge tetap `UNVERIFIED`. Tidak ada bukti yang cukup untuk mengubah jumlah atau posisi slot, termasuk empat scene existing.

## Tindak lanjut penelitian

1. Unduh polygon resmi Pemkot/BIG dengan versi, lisensi, kode wilayah, dan checksum; rekonsiliasi khusus Wates serta cek overlap/gap terhadap seluruh kelurahan di tiga kecamatan.
2. Buat transform global terkalibrasi dari titik referensi yang terlacak, sambil mempertahankan empat scene Pasirluyu sebagai constraint desain; baru bandingkan footprint tiap slot.
3. Audit topologi Ci Kapundung, Kolot, kanal dan saluran secara terpisah, dengan data elevasi/arah aliran resmi.
4. Periksa kandidat penyeberangan, simpang dan landmark penting terhadap sumber resmi atau citra lapangan berizin sebelum menaikkan statusnya.

Belum ada dasar untuk merge ke `main`, ekspansi gameplay, atau deployment.
