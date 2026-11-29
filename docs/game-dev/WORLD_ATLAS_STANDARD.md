# World Atlas Standard V1 — historical baseline

**Mandat terbaru Open Frontier Batch 01:** 6 kecamatan/36 kelurahan, kuota 188; tanpa layer/polygon wajib/dinding batas kota, jalan dan sungai tetap menerus ke frontier cadangan. 30/151 adalah roadmap. Ikuti [work order aktif](WORLD_ATLAS_CITYWIDE_WORK_ORDER.md); semua bagian lama yang bertentangan superseded.

**Mandat aktif terbaru — Unified Bandung World Atlas V2 (29 November 2026):** ikuti [work order](WORLD_ATLAS_CITYWIDE_WORK_ORDER.md). Desain 295 kotak ditolak sebagai final; satu daratan tanpa lubang, proporsional terhadap luas BPS, bentuk/adjacency peta asli sebagai acuan. 52 slot/72 edge V1 dan empat scene playable tetap. Target kasar 1.142–1.150, bukan angka wajib. Sungai masuk Kebun dari utara, bukan Gang. Review HTML pemilik sebelum merge/release; semua gate tetap berlaku.

**Isi setelah ini bersifat historis bila bertentangan dengan mandat V2.**

**Mandat aktif:** [CITYWIDE Game Logic First](WORLD_ATLAS_CITYWIDE_WORK_ORDER.md). Scope 30 kecamatan/151 kelurahan, peta asli referensi, desain game prioritas. Seluruh isi V1 di bawah adalah arsip baseline, bukan pembatas scope atau aturan Geography First aktif. Compact 600×300 m, seed 111, V1 52/72 terkunci, 4 playable. Rilis `/maps` publik setelah QA; tidak membuka wilayah gameplay.

Keputusan pemilik 29 November 2026. Atlas ini metadata perencanaan YZ Farm Life, bukan map runtime. Baca [registry JSON](world-atlas-v1.json) dan [Issue #7](https://github.com/dianyanzen/YZ-Farm-Life/issues/7). Nama, fungsi, jumlah dan posisi slot cadangan adalah kandidat yang dapat direvisi pemilik. Tidak ada izin design artwork, generate aset, isi kotak, perubahan gameplay, penambahan NPC, pembukaan portal, database atau deployment.

## Standar skala terpilih — Compact World
Pemilik memilih **GLOBAL_600X300M** sebagai satu-satunya skala aktif untuk perencanaan 30 kecamatan/151 kelurahan jangka panjang. Snapshot tiga kecamatan 111 slot/179 koneksi, 52 slot/72 edge V1 tetap terkunci; 4 playable dan 107 cadangan. Baca [policy skala](world-atlas-scale-policy.json). Skenario 300×150 dan 450×225 menjadi arsip saja; `/maps` pada revisi berikutnya menampilkan hanya Compact. Jumlah kota belum ditentukan, transformasi geografis tetap provisional, scope saat ini 18 kelurahan. Tidak ada izin deployment atau ekspansi playable.

## Mandat penelitian aktif
Baca [Geographic Scale Work Order](WORLD_GEOGRAPHIC_SCALE_WORK_ORDER.md) sebelum bekerja. Google Maps/Earth sebagai pembanding visual yang sah; data GIS berlisensi untuk komputasi dan penyimpanan. Scope aktif seluruh 18 kelurahan Regol, Bandung Kidul dan Lengkong dalam satu atlas global; 8 kelurahan/52 slot/72 edge di bawah adalah baseline V1 yang tidak diubah. Evaluasi seluruh kandidat tambahan, skala global dan konflik luas; hasil provisional sampai bukti cukup. Tidak membuat desain visual atau mengubah runtime. Keputusan terbaru ini mengatasi instruksi atlas historis yang bertentangan.

## Geography First (historical reference, superseded by Game Logic First)
- Identitas administratif mengikuti bukti peta asli: batas resmi Pemkot/BIG dan koordinat lokasi referensi, kemudian adjacency, sungai, jalan, landmark. Peta game adaptasi bukan 1:1. Dataset historis hanya pembanding; jangan distribusikan polygon mentah tanpa lisensi.
- Slot global abstrak bukan koordinat bumi; belum ada transform geografis global. Posisi dan nama arah/toponim wajib ditinjau setelah overlay. Referensi landmark belum berarti objek ada atau lokasi final. Lima koordinat sekolah berasal dari analisis sebelumnya, perlu validasi ulang terhadap catatan resmi dan transform; sumber tepat belum lengkap. BPS vs polygon Wates belum direkonsiliasi.
- Pasirluyu tetap satu-satunya playable. WAT-01 di plot kiri bawah kandidat Wates, bukan Pasirluyu sesuai arahan pemilik; administratif provisional. MGR-01 di bawah bantaran, ANC-05 di utara kebun provisional. Slot Wates versi ini merevisi susunan enam slot bawah dari catatan sebelumnya satu kolom ke barat untuk menghindari benturan Mengger.

## Registry dan nama
ID slot stabil, nama zona kandidat berbeda dari nama properti, landmark dan scene ID runtime. Jangan rename scene ID existing. `field` tetap field, meskipun kandidat nama Kebun Pasirluyu. Empat nama existing tetap berlaku di runtime sampai izin revisi. Semua 48 slot tetangga `RESERVED_NON_PLAYABLE` dan EMPTY, tanpa scene ID. Peternakan Wates merupakan kandidat nama/fungsi, bukan bangunan atau ternak yang telah ada. Jika kelak disetujui, fokus sapi dengan nol sapi pada awal cerita; kandang ayam existing tetap di kebun. Ini bukan izin implementasi ternak.

| Kelurahan | Kecamatan | Kotak | Playable |
|---|---|---:|---:|
| Pasirluyu | Regol | 4 | 4 |
| Ancol | Regol | 5 | 0 |
| Ciseureuh | Regol | 5 | 0 |
| Burangrang | Lengkong | 6 | 0 |
| Cijagra | Lengkong | 6 | 0 |
| Wates | Bandung Kidul | 7 | 0 |
| Mengger | Bandung Kidul | 9 | 0 |
| Batununggal | Bandung Kidul | 10 | 0 |
| Total | 3 kecamatan | 52 | 4 |

## Nama kandidat per kotak
| ID | Col | Row | Nama kandidat | Potensi (bukan land use nyata) |
|---|---:|---:|---|---|
| PSL-01 | 1 | 0 | Pasar Pasirluyu | Perdagangan warga |
| PSL-02 | 0 | 1 | Kebun Pasirluyu | Pertanian dan properti Yanzen |
| PSL-03 | 1 | 1 | Gang Pasirluyu | Permukiman |
| PSL-04 | 1 | 2 | Bantaran Pasirluyu | Cikapundung, fishing, pintu air |
| ANC-01 | -1 | -2 | Ancol Utara | Permukiman |
| ANC-02 | -1 | -1 | Kawasan Srimahi | Gang dan pertokoan |
| ANC-03 | 0 | -1 | Pasar Ancol | Perdagangan |
| ANC-04 | -1 | 0 | Kawasan Kembar | Permukiman dan jalan lokal |
| ANC-05 | 0 | 0 | Bantaran Ancol | Koridor air |
| CIS-01 | -3 | 1 | Ciseureuh Barat | Permukiman |
| CIS-02 | -2 | 1 | Koridor Mohammad Toha | Perdagangan dan transportasi |
| CIS-03 | -1 | 1 | Kawasan Nugraha | Pendidikan |
| CIS-04 | -2 | 2 | Ciseureuh Selatan | Permukiman |
| CIS-05 | -1 | 2 | Perbatasan Ciseureuh | Penghubung Wates |
| BUR-01 | 1 | -3 | Burangrang Utara | Permukiman |
| BUR-02 | 2 | -3 | Kawasan Gatot Subroto | Pendidikan dan jalan utama |
| BUR-03 | 1 | -2 | Gang Burangrang | Permukiman |
| BUR-04 | 2 | -2 | Kawasan Cilentah | Pendidikan dan jasa |
| BUR-05 | 1 | -1 | Bantaran Burangrang | Koridor air |
| BUR-06 | 2 | -1 | Burangrang Timur | Penghubung Cijagra |
| CIJ-01 | 3 | -1 | Cijagra Utara | Penghubung Burangrang |
| CIJ-02 | 2 | 0 | Bantaran Cijagra | Seberang sungai |
| CIJ-03 | 3 | 0 | Kawasan Suryalaya | Pendidikan dan permukiman |
| CIJ-04 | 2 | 1 | Gang Cijagra | Permukiman |
| CIJ-05 | 3 | 1 | Cijagra Tengah | Permukiman dan perdagangan |
| CIJ-06 | 4 | 1 | Cijagra Timur | Penghubung Batununggal |
| WAT-01 | 0 | 2 | Peternakan Wates | Kandidat peternakan sapi Yanzen |
| WAT-02 | -2 | 3 | Wates Barat | Permukiman |
| WAT-03 | -1 | 3 | Wates Tengah | Aktivitas warga |
| WAT-04 | 0 | 3 | Wates Timur | Penghubung Mengger |
| WAT-05 | -2 | 4 | Wates Kidul | Perluasan selatan |
| WAT-06 | -1 | 4 | Kawasan Pasawahan | Pendidikan dan permukiman |
| WAT-07 | 0 | 4 | Wates Tenggara | Cadangan |
| MGR-01 | 1 | 3 | Bantaran Mengger | Koridor hilir |
| MGR-02 | 1 | 4 | Mengger Barat | Penghubung Wates |
| MGR-03 | 2 | 4 | Mengger Tengah | Permukiman |
| MGR-04 | 3 | 4 | Pasar Mengger | Perdagangan |
| MGR-05 | 4 | 4 | Mengger Timur | Penghubung Batununggal |
| MGR-06 | 1 | 5 | Kebun Mengger | Kandidat pertanian |
| MGR-07 | 2 | 5 | Mengger Hilir | Koridor air |
| MGR-08 | 3 | 5 | Kawasan Cipagalo | Budaya dan sejarah |
| MGR-09 | 4 | 5 | Mengger Tenggara | Perluasan Kujangsari |
| BAT-01 | 5 | 1 | Batununggal Timur | Permukiman |
| BAT-02 | 6 | 1 | Batununggal Timur Laut | Cadangan |
| BAT-03 | 2 | 2 | Bantaran Batununggal | Kandidat koridor air |
| BAT-04 | 3 | 2 | Batununggal Barat | Permukiman |
| BAT-05 | 4 | 2 | Kawasan Perdagangan Batununggal | Perdagangan dan jasa |
| BAT-06 | 5 | 2 | Kawasan Sekelimus | Pendidikan dan permukiman |
| BAT-07 | 2 | 3 | Batununggal Selatan | Penghubung Mengger |
| BAT-08 | 3 | 3 | Batununggal Tengah | Aktivitas warga |
| BAT-09 | 4 | 3 | Kawasan Parakanwaas | Pendidikan dan permukiman |
| BAT-10 | 5 | 3 | Batununggal Tenggara | Cadangan |

## Konektivitas
Pertahankan 3 sambungan dua arah existing. 69 sambungan lain hanya reservasi graf, bukan jalan nyata terverifikasi. Semua 72 edge menghubungkan tetangga kardinal; 52/52 simpul dapat dicapai dari PSL-02 jika seluruh edge kelak dibuka. Tidak menambah portal sekarang. Jalur air utama usulan ANC-05 → PSL-02 → WAT-01 → PSL-04 → MGR-01, belum overlay GIS. Cikapundung Kolot bukan otomatis aliran yang sama. Jalan dan air harus memakai geometri sambungan yang konsisten setelah izin implementasi; jangan menutupi air dengan seam rumput atau membuka jalan melalui air tanpa jembatan. Pertahankan irigasi dan sluice existing independen.

## Gate perubahan mendatang
1. Periksa bukti geografis dan konflik nama; approval pemilik untuk revisi canonical.
2. Validasi ID/koordinat unik, edge kardinal dua arah, keterjangkauan, dan empat scene existing.
3. Perbarui registry dan dokumen dalam commit docs-only. Jangan import registry perencanaan ke runtime. Tidak boleh mengaktifkan wilayah baru hingga pemilik mengizinkan.
4. Saat implementasi diotorisasi, analisis dependensi save/NPC/quest/renderer/collision, uji Canvas/Phaser, desktop/mobile dan release gate. Tidak berlaku sebagai izin deployment.

Validasi saat penyusunan: 52 ID unik, 52 koordinat unik, 72 edge, 3 existing, 69 reserved, 52 reachable (graf hipotetis). Tidak ada pengujian runtime karena tidak mengubah runtime.
