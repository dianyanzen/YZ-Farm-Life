# Public World Map — /maps

**Mandat terbaru Open Frontier Batch 01:** 6 kecamatan/36 kelurahan, kuota 188; tanpa layer/polygon wajib/dinding batas kota, jalan dan sungai tetap menerus ke frontier cadangan. 30/151 adalah roadmap. Ikuti [work order aktif](WORLD_ATLAS_CITYWIDE_WORK_ORDER.md); semua bagian lama yang bertentangan superseded.

**Mandat aktif terbaru — Unified Bandung World Atlas V2 (29 November 2026):** ikuti [work order](WORLD_ATLAS_CITYWIDE_WORK_ORDER.md). Desain 295 kotak ditolak sebagai final; satu daratan tanpa lubang, proporsional terhadap luas BPS, bentuk/adjacency peta asli sebagai acuan. 52 slot/72 edge V1 dan empat scene playable tetap. Target kasar 1.142–1.150, bukan angka wajib. Sungai masuk Kebun dari utara, bukan Gang. Review HTML pemilik sebelum merge/release; semua gate tetap berlaku.

**Isi setelah ini bersifat historis bila bertentangan dengan mandat V2.**

Keputusan pemilik 29 November 2026. Halaman mandiri publik di origin game existing, target yang diminta https://yanzen-fl.vercel.app/maps. Login tidak diperlukan; gameplay tetap mengikuti login existing. Peta bernuansa visual YZ Farm Life: hijau, krem, gold, sungai biru, nyaman dibaca desktop/mobile. Tampilkan empat zona Pasirluyu sebagai Tersedia; seluruh rencana zona lain berbingkai putus-putus; tulisan Coming Soon hanya muncul pada hover, fokus keyboard atau tap mobile, tidak permanen (tanpa tanggal rilis atau akses palsu). Rencana bisa berubah. Peta merupakan adaptasi fiksi, bukan peta navigasi Bandung.

## Kontrak
- Snapshot publik memuat nama kelurahan/kecamatan, nama kandidat zona, koordinat grid, koneksi game dan aliran cerita. Tampilkan hanya skenario Compact World (GLOBAL_600X300M, snapshot 111 zona untuk tiga kecamatan). Skenario 52/179/392 hanya arsip internal, bukan pilihan publik. Pertahankan identitas slot existing dan tiga sambungan aktif. Jangan publish catatan QA, raw GIS tanpa izin, konflik internal, private roster, kredensial, data pemain, save atau editor. Jangan membocorkan data melalui HTML/script/network. Tidak ada hak mutasi publik.
- Halaman statis public/maps.html dengan rewrite persis /maps; bypass auth hanya GET/HEAD untuk /maps, /maps/ dan /maps.html. Tidak menambah route Next server (guard 8 route dipertahankan); tidak mengubah proteksi /game atau API. Snapshot offline/read-only; tidak mengakses Supabase pada fase ini. Supabase sync fase berikut hanya melalui proyeksi publik terpisah/approved snapshot; admin editor tetap terotorisasi. Tidak ada migration DB tanpa izin spesifik.
- QA wajib: akses anonim /maps 200 tanpa redirect/auth request; 4 scene tersedia, semua cadangan Coming Soon; filter, snapshot Compact tunggal, zoom, detail zona, Coming Soon hanya hover/fokus/tap, keyboard dan mobile; tidak ada request save/DB/secret; /game dan API tetap terlindungi; build guard dan qa:release; verifikasi project/alias yanzen-fl.vercel.app terhadap deployment policy sebelum deploy. Jangan merge kandidat atau deploy sampai gate lulus. Tidak menambah project/domain atau membuka wilayah gameplay.

## Keputusan skala pemilik
Revisi berikutnya wajib membaca `world-atlas-scale-policy.json`: hanya Compact World aktif; hapus pemilih skenario dari UI publik tanpa menghapus data historis penelitian. Perubahan ini tidak mengizinkan deploy sebelum QA.

## Mandat citywide terbaru
Target rilis berikutnya adalah Compact World seluruh 30 kecamatan/151 kelurahan, bukan hanya seed 111 kotak. Gunakan [citywide work order](WORLD_ATLAS_CITYWIDE_WORK_ORDER.md). Logika dan kontinuitas sungai/jalan game mengatasi kecocokan GIS. Coming Soon hanya hover/fokus/tap. Public read-only, empat scene playable, QA/release policy tetap. Jumlah kota dihitung dari hasil atlas, bukan ditentukan sebelumnya.
