# Audit 251 aset dan penempatan HD PSL-02

7 Desember 2026. Audit katalog dan kode: kandidat HD `1c23b7a`, Legacy `0821971`. Bukan persetujuan visual 251 PNG atau audit semua frame/NPC Legacy. Semua koordinat per posisi deklaratif, bukan pengukuran siluet di HP.

## Mengapa Legacy terasa lebih rapi

- Legacy menaruh vegetasi dalam kelompok tiga elemen, membersihkan bagian depan rumah, dan sengaja melarang dekorasi alat di petak/jalur kerja (`src/lib/game/modular-outdoor.ts`). HD punya pemilik dan anchor per objek, tetapi banyak aturan baru hanya membuktikan titik/sel bisa dilewati, bukan ruang bebas, ujung jalan, atau tumpang tindih visual. Foto simpang membuktikan beda ini.
- Pertahankan pola Legacy, bukan koordinat mentah: tepi rapat, tengah lapang, perlengkapan menempel pada aktivitasnya. Di HD, tajuk boleh menutupi secara visual, tetapi pangkal dan footprint yang diuji untuk collision.
- Pemeriksaan daftar: 34 kotak objek dan 19 anchor dekorasi yang diperiksa berada di luar 48 petak. Ini tidak menyingkirkan tumpang tindih siluet atau gangguan di akses pintu. Bedakan kandidat metadata dan tampilan browser.
- Prioritas: simpang dan ambang → tree3 dan hirarki skala → klaster rumah/gudang serta bantaran → set bangunan dan perilaku hewan. Setapak panjang dan burung placeholder tidak dirender pada basis audit ini, meskipun filenya masih dalam paket.

## Skala pohon yang terukur dari batas alfa renderer

A01 nominal 58 world-px. Angka ini tinggi siluet aset kandidat saat dirender, bukan dimensi file sumber. Standar master memberi kisaran awal 100–160 world-px untuk pohon dewasa (2,5–4 tile x 40), dengan pengecualian spesies/umur; jangan terapkan satu pengali ke semua.

| Pemilik | Tinggi world-px | Rasio A01 |
| --- | ---: | ---: |
| banana | 98 | 1.69× |
| tree1 | 110 | 1.9× |
| tree2 | 90 | 1.55× |
| tree3 | 58 | 1× |
| tree4 | 84 | 1.45× |
| shade-west | 122 | 2.1× |
| guava-west | 84 | 1.45× |
| coconut-west | 115 | 1.99× |
| papaya-west | 124 | 2.14× |
| rambutan-north | 104 | 1.79× |
| jackfruit-east | 105 | 1.81× |
| mango-south | 98 | 1.69× |

## 60 aset yang tertaut ke renderer atau paket kandidat

| ID dan nama | Pemilik · lokasi | Keputusan / alasan penempatan |
| --- | --- | --- |
| FRM-09 Persemaian bibit | nursery · 7, 6 | Jaga di zona layanan sisi kebun, pisahkan persemaian dari 48 petak. |
| LST-13 Wadah kompos tertutup | compost · 43, 15 | Jauh dari pintu rumah, dekat kegiatan ternak, tetapi sisakan ruang mendekat. |
| WAT-06 Batu sungai kecil | river-pebble · 18.5, 14.8 | Dalam klaster batu tepian, bukan di lintasan sempit. |
| HOM-10 Bangku teras | porch-bench · 1, 5 | Samping teras bila pintu dan ruang putar tetap terbuka. |
| HOM-13 Pot bunga | home-pot | Aksen sudut teras; jangan di sumbu pintu. |
| HOM-14 Jemuran pakaian | laundry-rack · 6, 3 | Halaman servis samping rumah, bukan jalur umum. |
| SHD-07 Tumpukan kayu bakar | shed-woodpile | Ikut dinding gudang sebagai bahan simpan, di luar pintu. |
| SHD-08 Karung pupuk | fertilizer-sack · 13, 2 | Klaster gudang bersama karung benih; jangan mengapit leher akses. |
| SHD-09 Karung benih | seed-sack · 14, 2 | Klaster gudang, bukan petak tanam. |
| SHD-10 Peti kayu | shed-crate · 11, 6 | Dekat tempat simpan, di luar jalur angkut gudang. |
| FRM-17 Orang-orangan sawah | scarecrow · 1, 11 | Di tepi kebun sebagai penanda; tidak menggantikan petak. |
| FRM-18 Gerobak dorong | wheelbarrow · 10, 8 | Cek ruang putar di luar petak dan akses persemaian. |
| WRG-20 Tempat sampah | warung-bin · 36, 6 | Sudut servis, jauh dari pintu dan meja pelanggan. |
| LST-07 Tempat minum ayam | chicken-waterer · 39, 16 | Dekat palung dengan akses gerbang tersisa. |
| LST-11 Jerami | straw-bundle · 35, 15 | Di sisi kandang, tidak menghalangi area makan. |
| VEG-04 Pohon jambu | guava-west · 7, 2 | Tepi halaman; audit tinggi, bidang tajuk, dan jarak dari pintu. |
| VEG-05 Pohon kelapa | coconut-west · 2, 18 | Perimeter; audit tinggi spesies sebagai pembentuk siluet vertikal. |
| VEG-06 Pohon pepaya | papaya-west · 10, 17 | Tepi rute; koreksi tinggi tanpa mengubah proporsi atau menutup akses. |
| VEG-07 Pohon rambutan | rambutan-north · 28, 2 | Klaster tepi utara; beri semak rendah hanya di luar jalur. |
| VEG-08 Pohon nangka | jackfruit-east · 45, 2 | Penanda tepi timur; cek tajuk tidak menutupi akses penting. |
| VEG-10 Pohon peneduh | shade-west · 3, 7 | Peneduh di tepi kebun; cek pangkal dan bayangan tidak mengganggu petak. |
| VEG-11 Semak hijau rendah | low-shrub-west · 1.5, 7.8 | Batas lunak barat tanpa memasuki lahan tanam. |
| VEG-13 Semak berbunga | flower-shrub-warung · 30.5, 6.8 | Bingkai muka warung dan jaga jalur pelanggan. |
| VEG-15 Tanaman talas | taro-river · 27.5, 12.8 | Tanah lembap; biarkan garis tepian air tetap terlihat. |
| VEG-18 Bunga melati | jasmine-yard · 1.5, 4.8 | Klaster rendah kiri halaman; kosongkan ambang. |
| VEG-19 Bunga sepatu | hibiscus-yard · 5.5, 4.8 | Aksen kanan halaman; jauh dari jalur masuk. |
| VEG-20 Bunga kertas | bougainvillea-yard · 6.5, 1.8 | Klaster dekat sudut/pagar, bukan pulau warna di tengah. |
| DEC-01 Batu kecil | small-stone-west · 10.5, 10.8 | Rapat ke tepi tanah; cek jarak dari jalur kerja. |
| ANI-02 Capung | ambient-dragonfly | Gerak di koridor air; jangan tampak meluncur kaku di darat. |
| ANI-03 Lebah | ambient-bee | Pusat lintasan harus tanaman berbunga, bukan koordinat arbitrer. |
| ANI-04 Burung gereja | ambient-sparrow | Sembunyikan sampai hinggap, kepakan, dan perubahan arah meyakinkan. |
| TER-01 Rumput pendek tropis | grass | Lapisan dasar area bebas; jangan menggantikan permukaan jalan. |
| TER-02 Rumput hijau subur | lush | Variasi permukaan dekat klaster tepi, bukan fokus di tengah. |
| TER-05 Tanah pekarangan | yard | Gunakan untuk ambang yang membaur, bukan jalan kedua. |
| TER-12 Tanah bantaran sungai | bank | Sisakan tanah pijak terbaca sebelum batas air. |
| INF-01 Material aspal jalan utama | road | Aspal memiliki simpang, marka tidak tertimpa material lain. |
| INF-03 Jalan paving | village-road | Lebih sempit dari aspal dan berhenti pada simpang. |
| INF-04 Jalan setapak batu | footpath | Setapak ini ditahan: file ada, tetapi jalur tempelan tidak digambar. |
| INF-05 Bahu jalan | shoulder | Jaga bukaan simpang; jangan terbaca sebagai lajur baru. |
| WAT-02 Permukaan sungai dalam | water | Gunakan kontur render yang selaras dengan batas pijakan. |
| FRM-20 Gulma | farm-weed · 1.5, 16.8 | Di batas kebun, jangan di atas 48 petak. |
| LST-01 Kandang ayam bambu | coop · 36, 13 | Cek sebagai satu set kandang dengan ambang, pagar, dan rute pakan. |
| LST-06 Palung pakan ayam bambu | feeder · 40, 13 | Rapatkan ke kandang dan arahkan sisi akses ke jalur layanan. |
| VEG-01-v2 Pohon pisang dewasa | banana · 43, 4 | Penanda tepi; cek ruang pada pangkal dan siluet, bukan kotak PNG. |
| VEG-03-v2 Pohon mangga | mango-south · 31, 16 | Peneduh selatan; periksa kontras ukuran terhadap semak. |
| VEG-14 Pakis | fern-river · 27.5, 8.8 | Tanah lembap; kelompokkan di luar dek. |
| VEG-16 Rumput liar | grass-farm-edge · 1.5, 15.8 | Di luar petak agar bidang tanam rapi dan seragam. |
| VEG-17 Alang-alang | reed-river · 27.5, 16.8 | Tepi air dengan celah untuk akses karakter. |
| VEG-21 Bunga liar | wildflower-north · 29.5, 4.8 | Aksen tepi utara, bukan taburan di tengah. |
| VEG-22 Lumut | moss-river · 27.5, 10.8 | Tambahan lapisan dekat batu/air, bukan penghalang. |
| VEG-23 Daun jatuh | fallen-leaf-yard · 5.5, 6.8 | Dekat pohon sumber, tanpa collision. |
| DEC-15 Daun pisang jatuh | banana-leaf-east · 43.5, 6.8 | Dekat pisang di timur, tanpa collision. |
| ANI-01 Kupu-kupu | ambient-butterfly | Gerak kecil dekat bunga, tidak menutupi indikator aksi. |
| PSL02-WO-398 Bangku utara PSL-02 | benchN · 33, 9 | Bagian dari set meja warung, bukan aksen lepas; jaga celah duduk. |
| PSL02-WO-399 Bangku selatan PSL-02 | benchS · 33, 12 | Pasangan bangku utara; cek celah duduk dan belok dari samping. |
| PSL02-WO-400 Meja luar PSL-02 | table · 33, 10 | Pertahankan satu set dengan bangku; jangan tutup muka warung. |
| PSL02-WO-401 Pohon owner Tree-01 | tree1 · 39, 9 | Sisi timur; siluet 110 world-px. Audit jarak dari kandang dan akses; pisahkan pangkal dari tajuk. |
| PSL02-WO-402 Pohon owner Tree-02 | tree2 · 43, 9 | Sisi timur; siluet 90 world-px. Audit jarak dari kandang dan akses; pisahkan pangkal dari tajuk. |
| PSL02-WO-403 Pohon owner Tree-03 | tree3 · 42, 12 | Sisi timur; siluet 58 world-px. Koreksi prioritas, saat ini setinggi A01. |
| PSL02-WO-404 Pohon owner Tree-04 | tree4 · 45, 13 | Sisi timur; siluet 84 world-px. Audit jarak dari kandang dan akses; pisahkan pangkal dari tajuk. |

## 191 master di luar paket kandidat

Triase posisi/fungsi, bukan persetujuan memasang. Lokasi dari manifest masih usulan; masukkan hanya setelah fungsi, anchor dan ruang bebas disetujui.

| ID dan nama | Calon penempatan dan alasan |
| --- | --- |
| INF-08 Permukaan jembatan | Existing STRUCT-004 footbridge deck. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| INF-09 Pagar jembatan | Existing STRUCT-004 bridge side edge. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| INF-10 Fondasi jembatan | Existing PSL-02 footbridge STRUCT-004; exact support coordinates unverified. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| INF-11 Ramp pendekat jembatan | Existing STRUCT-004 approach; orientation and elevation unverified. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| INF-12 Saluran drainase jalan | Roadside drain candidate; exact route and outfall undecided. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| INF-13 Gorong-gorong | PSL-02 road crossing; exact route and hydraulic connection undecided. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| INF-14 Papan penunjuk arah | PSL-02 roadside junction; exact location and direction copy undecided. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| INF-15 Tiang penerangan jalan | PSL-02 roadside; location and spacing undecided. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| INF-16 Pagar pembatas jalan | PSL-02 road edge; exact route and segments undecided. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| WAT-04 Tepian sungai berbatu | Existing CIK riverbank envelope; exact segment positions unresolved. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-05 Dinding penahan tanah | PSL-02 slope/bank areas; exact segment and retained soil geometry unresolved. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-07 Batu sungai besar | Existing CIK riparian corridor; specific boulder position not assigned. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-13 Pintu air | PSL-02 water network candidate; exact channel placement and connections undecided. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-18 Sambungan pipa siku | Existing water pipe network; elbow connection points not assigned. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-20 Bak penampungan air | PSL-02 clean water storage zone; hydraulic source and exact placement undecided. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| HOM-03 Dinding samping rumah | Existing Yanzen home side wall; exact house-side orientation and dimensions not assigned. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-07 Fondasi batu rumah | Existing Yanzen home foundation; exact wall run and segment length not assigned. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-08 Teras rumah | Yanzen home entrance; exact dimensions and approach overlap not resolved. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-09 Tangga teras | Existing Yanzen home front entrance; step/terrace elevation and approach clearance not verified. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-11 Lampu teras | Yanzen home terrace wall; side and clearance not assigned. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-12 Keset pintu | Yanzen home entrance; exact doorway clearance not assigned. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-15 Pagar pekarangan | Yanzen home-yard boundary; run, height and openings not assigned. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-16 Gerbang pekarangan | Yanzen home-yard entrance; hinge direction, opening arc and clearance unassigned. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| SHD-03 Dinding samping gudang | Tool-shed side wall; joinery, orientation and final shed dimensions unverified. Satu set gudang; peralatan di interior/sisi servis, jangan tutup pintu atau jalur angkut. |
| SHD-05 Pintu gudang tertutup | Tool shed doorway; dimensions, hinge direction and overlap with wall pending. Satu set gudang; peralatan di interior/sisi servis, jangan tutup pintu atau jalur angkut. |
| SHD-06 Rak peralatan | Inside tool shed; wall orientation, storage height and dimensions unassigned. Satu set gudang; peralatan di interior/sisi servis, jangan tutup pintu atau jalur angkut. |
| SHD-11 Ember | Tool shed utility storage; exact placement and scale pending. Satu set gudang; peralatan di interior/sisi servis, jangan tutup pintu atau jalur angkut. |
| SHD-12 Tempat penyimpanan alat | Tool shed interior storage; wall face and clearance unassigned. Satu set gudang; peralatan di interior/sisi servis, jangan tutup pintu atau jalur angkut. |
| FRM-08 Rambatan tanaman | Farm crop plot edge; orientation and vine/crop compatibility unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-10 Rak persemaian | Garden nursery zone; ground footprint, access and shade placement unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-13 Pagar bambu lurus | Crop-bed boundary; exact bed perimeter and walkways unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-14 Pagar bambu sudut | Crop-bed fence corner; orientation and boundary mapping pending. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-15 Tiang pagar bambu | Modular crop-fence system; spacing, insertion depth and rail heights pending. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-16 Pintu pagar kebun | Crop garden access; opening direction, path width and boundary placement pending. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-19 Tumpukan hasil panen | Harvest staging area; gameplay pickup path and item count mapping unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| WRG-12 Gelas kopi | Inggit warung drink serving; table and gameplay placement unassigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-13 Gelas teh | Inggit warung drink serving; table and gameplay placement unassigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-14 Piring makanan | Inggit warung food service; serving counter and interaction mapping pending. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-15 Toples kerupuk | Inggit warung counter; customer access and safe placement pending. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-16 Etalase makanan | Inggit warung service zone; counter relation and interaction access unassigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-17 Papan menu | Inggit warung entrance or counter; placement and readability pending. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-18 Lampu gantung | Inggit warung interior; hanging point, ceiling and safe flame placement pending. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-19 Kanopi tambahan | Inggit warung side extension; attachment points, clearance and weather coverage unassigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| LST-02 Pintu kandang ayam | Chicken coop opening; coop dimensions, hinge side and predator-safe fit pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| LST-03 Pagar kandang ayam | Chicken enclosure perimeter; panel length, predator safety and coop access pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| LST-04 Sarang ayam | Inside coop nesting zone; height, cleaning access and egg interaction pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| LST-05 Telur ayam | Coop nest interaction; gameplay pickup and scale contract pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| LST-08 Ayam jantan | Chicken yard roam area; flock spacing, scale and collision pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| LST-09 Ayam betina | Chicken yard roam area; flock spacing, scale and collision pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| LST-10 Anak ayam | Coop chick area; scale against adults, navigation and collision pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| LST-12 Karung pakan | Coop feed storage; moisture-safe location and replenishment gameplay pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| LST-14 Tumpukan kompos | Compost processing zone beside contained bin; runoff setback and access pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| LST-15 Sekop kompos | Compost work zone; safe tool storage and reachability pending. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| VEG-02 Pohon pisang muda | Pasirluyu tropical garden; young/mature spacing and tile footprint pending. Perimeter atau zona teduh; klaster sesuai spesies dan jangan mempersempit jalur. |
| VEG-09 Rumpun bambu | Pasirluyu garden edge; spacing, canopy clearance and tile footprint pending. Perimeter atau zona teduh; klaster sesuai spesies dan jangan mempersempit jalur. |
| VEG-12 Semak hijau tinggi | Pasirluyu garden boundaries; clearance and tile footprint pending. Perimeter atau zona teduh; klaster sesuai spesies dan jangan mempersempit jalur. |
| VEG-24 Tunggul pohon | Pasirluyu clearing; ground anchor and placement pending. Perimeter atau zona teduh; klaster sesuai spesies dan jangan mempersempit jalur. |
| VEG-25 Batang kayu tumbang | Pasirluyu forest edge; orientation, collision footprint and placement pending. Perimeter atau zona teduh; klaster sesuai spesies dan jangan mempersempit jalur. |
| DEC-02 Batu sedang | Pasirluyu riverbank/landscape scatter; scale relationship and placement pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-03 Batu besar | Pasirluyu river/forest boundary; scale, clearance and placement pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-04 Tumpukan batu | Pasirluyu landscape edge; stability, scale and placement pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-05 Pot tanah liat | Generic village gardening prop distinct from planted HOM-13; placement and scale pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-06 Pot semen | Generic village garden prop; distinguishable from clay HOM-13 and DEC-05; placement pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-07 Gentong tradisional | Village household water storage; location and scale pending, not connected to irrigation system. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-09 Tampah | Pasirluyu kitchen/harvest workflow prop; usage owner and placement pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-10 Bangku bambu | Village yard resting place distinct from porch bench HOM-10; location and scale pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-11 Lampu taman | Village garden path; light height, spacing and placement pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-12 Papan informasi warga | Pasirluyu community hub; location, height and clearances pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-13 Bebatuan pijakan | Garden/path crossing; intervals, passability and placement pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| DEC-14 Tumpukan bambu | Shed/workyard storage; orientation and collision footprint pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| ANI-05 Burung kutilang | Village garden/rooftop ambient life; scale and perch pose pending. Habitat dan waktu kemunculan harus masuk akal; tahan sampai animasi dan perilaku teruji. |
| ANI-06 Kucing kampung | Village home yard ambient animal; behavior, placement and scale pending. Habitat dan waktu kemunculan harus masuk akal; tahan sampai animasi dan perilaku teruji. |
| ANI-08 Ikan sungai | River fauna; habitat, scale and movement contract pending. Habitat dan waktu kemunculan harus masuk akal; tahan sampai animasi dan perilaku teruji. |
| ANI-07 Katak | Paddy and wet garden fauna; habitat, scale and behavior contract pending. Habitat dan waktu kemunculan harus masuk akal; tahan sampai animasi dan perilaku teruji. |
| ANI-10 Siput | Garden and moist soil fauna; habitat, scale and behavior contract pending. Habitat dan waktu kemunculan harus masuk akal; tahan sampai animasi dan perilaku teruji. |
| DEC-08 Bakul anyaman bambu | Farm harvest and storage interaction; gameplay role and scale pending. Cadangan prop; pakai hanya ketika fungsi lokal dan jarak bebasnya jelas. |
| TER-03 Rumput kering | PSL-02 dry-season or dry yard surface; no current runtime state assignment verified. Material permukaan; terapkan per kondisi tanah, bukan sebagai prop dekoratif. |
| TER-04 Rumput dengan tanah terbuka | PSL-02 yard/field margin transition; exact placement not verified. Material permukaan; terapkan per kondisi tanah, bukan sebagai prop dekoratif. |
| TER-06 Tanah pertanian alami | PSL-02 farm soil surface; exact placement not verified. Material permukaan; terapkan per kondisi tanah, bukan sebagai prop dekoratif. |
| TER-07 Tanah dicangkul | PSL-02 cultivated plot before sowing; exact integration not verified. Material permukaan; terapkan per kondisi tanah, bukan sebagai prop dekoratif. |
| TER-08 Tanah pertanian basah | PSL-02 cultivated plot after irrigation and before seedlings; hydraulic timing not authored in this task. Material permukaan; terapkan per kondisi tanah, bukan sebagai prop dekoratif. |
| TER-09 Tanah berlumpur | PSL-02 muddy ground zone; exact placement not verified. Material permukaan; terapkan per kondisi tanah, bukan sebagai prop dekoratif. |
| TER-10 Transisi rumput ke tanah | PSL-02 grass-to-yard/farm boundary; orientation and exact placement not verified. Material permukaan; terapkan per kondisi tanah, bukan sebagai prop dekoratif. |
| TER-11 Tanah berkerikil | PSL-02 gravelly yard/path surface; exact use not verified. Material permukaan; terapkan per kondisi tanah, bukan sebagai prop dekoratif. |
| INF-06 Marka jalan | PSL-02 main road only if route marking plan confirms; no crossing placement. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| INF-07 Kerb jalan | PSL-02 road margin only if existing route plan allows; exact position not verified. Satu pemilik permukaan; ikat ke jalan atau jembatan, tanpa lapisan tumpang tindih di simpang. |
| WAT-03 Tepian sungai alami | Existing PSL-02 riverbank; segment direction, adjoining tiles, exact mapping and footprint unverified. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-08 Riak air | PSL-02 river surface only; spawn locations and timing not assigned. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-09 Buih air | PSL-02 river flow only; spawn locations and timing not assigned. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-10 Refleksi cahaya air | PSL-02 river surface only; exact points and timing not assigned. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-11 Aliran air irigasi | PSL-02 irrigation path only; route, orientation, continuity and exact mapping not verified. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-14-CLOSED Keran air (closed) | PSL-02 faucet connection; exact fixture and plumbing position unresolved. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| WAT-14-OPEN Keran air (open) | PSL-02 faucet connection; exact fixture and plumbing position unresolved. Kontur atau utilitas air; ikat ke bantaran, sambungan air atau kondisi aliran sesuai nama. |
| HOM-01 Atap genteng Sunda | Yanzen home roof; exact roof span and alignment with facade unresolved. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-02 Fasad rumah anyaman bambu | Yanzen home front; roof, foundation and aperture alignment not verified. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-04 Pintu kayu | Center doorway of HOM-02 facade. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-05 Jendela left rumah | left window aperture in HOM-02 facade. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| HOM-06 Jendela right rumah | right window aperture in HOM-02 facade. Satu set rumah; kalibrasi ke fasad, pintu, jendela, dan ambang Legacy, bukan tempelan tambahan. |
| SHD-01 Atap gudang | YanZen shed; roof span and attachment to SHD facade unresolved. Satu set gudang; peralatan di interior/sisi servis, jangan tutup pintu atau jalur angkut. |
| SHD-02 Fasad gudang | YanZen shed front; roof, doorway and base alignment unresolved. Satu set gudang; peralatan di interior/sisi servis, jangan tutup pintu atau jalur angkut. |
| SHD-04-OPEN Pintu gudang terbuka | Center opening of SHD-02 shed facade. Satu set gudang; peralatan di interior/sisi servis, jangan tutup pintu atau jalur angkut. |
| FRM-01 Bibit timun | Cucumber seed inventory item; gameplay consumer and item-scale rendering not reassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-02 Timun tahap tunas | PSL-02 cucumber crop stage 1; crop plot instance and render scale unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-03 Timun tahap pertumbuhan daun | PSL-02 cucumber crop stage 2; crop plot instance and render scale unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-04 Timun tahap berbunga | PSL-02 cucumber crop stage 3; plot instance/render scale unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-05 Timun siap panen | PSL-02 cucumber crop stage 4; plot instance/render scale unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-06 Timun hasil panen | Harvested cucumber produce item; exact item icon/world consumer and scale not validated. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-07 Ajir bambu | Single bamboo stake for PSL-02 cucumber plot; exact plot placement and scale unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-11 Keranjang hasil panen | PSL-02 harvest carrying prop; gameplay consumer, placement and scale unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| FRM-12 Caping | PSL-02 farming prop; gameplay consumer and world/inventory role unassigned. Fungsi kebun; tahap tanaman lewat state, objek kerja di perimeter tanpa mengganggu 48 petak. |
| TLS-01 Cangkul | PSL-02 cangkul master; world/held/inventory roles and exact scale not assigned. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-02 Gembor penyiram tanaman | PSL-02 gembor master; world/held roles and exact scale unassigned. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-03 Sabit | PSL-02 sickle master; world/held/inventory role and scale unassigned. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-04 Kapak | PSL-02 axe master; world/held/inventory roles and exact scale unassigned. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-05 Alat pancing | PSL-02 fishing-tool master; actor grip, line attachment, world/inventory role and scale unassigned. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-06 Ember perah susu | PSL-02 milking equipment master; animal-use interaction, world/held role and scale unassigned. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-07 Pemotong rumput (sabit panjang) | PSL-02 grass-clearing scythe; world/held/inventory roles and exact scale unassigned. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-08-01 Ikon inventaris cangkul | Inventory icon paired only with TLS-01; exact slot pixel size and runtime binding unverified. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-08-02 Ikon inventaris gembor | Inventory icon paired only with TLS-02; exact slot pixel size and runtime binding unverified. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-08-03 Ikon inventaris sabit | Inventory icon paired only with TLS-03; exact slot pixel size and runtime binding unverified. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-08-04 Ikon inventaris kapak | Inventory icon paired only with TLS-04; exact slot pixel size and runtime binding unverified. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-08-05 Ikon inventaris alat pancing | Inventory icon paired only with TLS-05; exact slot pixel size and runtime binding unverified. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-08-06 Ikon inventaris ember perah susu | Inventory icon paired only with TLS-06; exact slot pixel size and runtime binding unverified. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| TLS-08-07 Ikon inventaris pemotong rumput | Inventory icon paired only with TLS-07; exact slot pixel size and runtime binding unverified. Alat saat aksi atau ikon inventaris; jangan menambah dekorasi atau collision petak. |
| WRG-01 Atap utama warung Inggit | Standalone primary roof for Inggit warung; roof/facade assembly, dimensions and attachment points unverified. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-02 Fasad warung Inggit | Standalone Inggit warung front facade; fit with WRG-01 roof and interaction openings uncalibrated. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-03 Papan nama Warung Inggit | Hanging name sign for Inggit warung; attachment points under WRG-01 eaves unverified. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-04 Meja pelayanan warung Inggit | Inggit warung service counter; must align with WRG-02 service aperture and permit customer/NPC access. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-05 Rak dinding warung Inggit | Wall-mounted Inggit warung shelf; mounting surface, height, customer access and exact dimensions pending. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-06 Toples kopi warung Inggit | Inggit warung coffee jar; shelf/counter placement, display scale and interaction unassigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-07 Toples teh warung Inggit | Inggit warung dried-tea jar; shelf/counter placement, display scale and interaction unassigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-08 Cerek enamel warung Inggit | Inggit warung enamel kettle; counter support surface and serving interactions unassigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-09 Kain gantung batik warung Inggit | Decorative cloth panel for Inggit warung; exact wall/roof location and safe clearance unassigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-10 Bangku pengunjung warung Inggit | Visitor seating for Inggit warung; NPC interaction anchor, approach clearance, footprint and display scale not assigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| WRG-11 Meja pengunjung warung Inggit | Inggit warung visitor table; seating clearances, footprint and interaction mapping unassigned. Warung sebagai satu set; ikat ke fasad, ambang, rak, meja, atau status layanan sesuai nama. |
| LST-04-v2 Sarang ayam anyaman kosong | Empty chicken nest only; LST-05 egg is separate; coop installation and interaction remain unvalidated. Zona kandang; gerbang, pakan, sarang dan hewan harus memiliki akses yang saling masuk akal. |
| ANI-09 Kunang-kunang | PSL-02 garden and river ambient fauna; night-only activation, world scale, and flight path pending. Habitat dan waktu kemunculan harus masuk akal; tahan sampai animasi dan perilaku teruji. |
| FX-02 Bayangan pohon peneduh | VEG-10 village shade tree only; sunlight vector and world scale pending. Efek keadaan tertentu; tidak menetap sebagai dekorasi, tidak menambah collision. |
| FX-13 Genangan air | PSL-02 ground after rain; accumulation locations, footprint, and depth not assigned. Efek keadaan tertentu; tidak menetap sebagai dekorasi, tidak menambah collision. |
| FX-14 Kabut pagi | PSL-02 outdoor scenes at morning only; target zones, opacity, drift and timing not assigned. Efek keadaan tertentu; tidak menetap sebagai dekorasi, tidak menambah collision. |
| FX-19 Uap kopi warung | PSL-02 warung coffee cups only; cup anchors and emission state not assigned. Efek keadaan tertentu; tidak menetap sebagai dekorasi, tidak menambah collision. |
| INT-210 Lantai rumah Yanzen | Yanzen home interior, PSL-02; room mapping and exact displayed area follow existing yanzen-room-layout.json. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-211 Dinding belakang rumah Yanzen | Yanzen home interior, PSL-02 back wall. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-216 Bantal rumah Yanzen | Yanzen home bed head-side; independent pillow asset. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-217 Selimut rumah Yanzen | Yanzen home bed cover. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-221 Tirai jendela interior rumah Yanzen | Yanzen home interior window. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-222 Karpet anyaman interior rumah Yanzen | Yanzen home interior floor; existing homeMat footprint. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-223 Rak rendah rumah Yanzen | Yanzen home interior at existing homeShelf anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-224 Bangku kayu jati rumah Yanzen | Yanzen home interior at existing homeBench anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-227 Keset interior rumah Yanzen | Yanzen home interior entry at existing homeDoormat anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-228 Bingkai pemandangan perbukitan rumah Yanzen | Yanzen home interior at existing homeHillsideFrame anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-229 Buku jurnal pertanian Yanzen | Yanzen home interior at existing homeJournal anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-232 Pintu interior rumah Yanzen | Tahan: belum ada slot. Yanzen home interior; no door anchor in src/lib/game/yanzen-room-layout.json. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-233 Lantai interior gudang Yanzen | Yanzen shed interior floor; existing shed-floor surface. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-234 Dinding belakang gudang Yanzen | Yanzen shed back wall at existing shedWall slot. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-242 Karung pupuk bagian bawah Yanzen | Yanzen shed fertilizer stack lower anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-243 Karung pupuk bagian atas Yanzen | Yanzen shed fertilizer stack upper anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-244 Peti hasil panen gudang Yanzen | Yanzen shed at existing shedHarvestCrate anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-245 Tong air interior gudang Yanzen | Yanzen shed at existing shedBucket anchor; runtime filename indicates barrel while code key says bucket. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-246 Keranjang anyaman interior gudang Yanzen | Yanzen shed interior, owner item 246. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-247 Gentong tanah liat interior gudang Yanzen | Yanzen shed interior at existing shedClayJar asset anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-248 Gulungan tali gudang Yanzen | Yanzen shed interior storage area. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-249 Lampu dinding gudang Yanzen | Yanzen shed interior wall near existing shed-lantern-light effect location. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-250 Kotak peralatan gudang Yanzen | Yanzen shed interior storage area. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-251 Sekop penyimpanan gudang Yanzen | Yanzen shed interior tool storage at/near tool-rack system. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-252 Garu gudang Yanzen | Yanzen shed interior tool storage near SHD-06 tool rack. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-253 Ikatan tali tanaman gudang Yanzen | Yanzen shed interior small-item storage. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-254 Rak penyimpanan kotak kecil gudang Yanzen | Yanzen shed interior at existing shedSupplyCubby anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-255 Ventilasi gudang Yanzen | Yanzen shed wall at existing shedVent anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| INT-258 Keset interior gudang Yanzen | Yanzen shed interior threshold at existing shedDoormat anchor. Interior; ikat ke ruang dan fungsi, jaga akses furnitur, jangan taruh di luar. |
| PSL02-WO-343 Kemasan benih timun | Seed inventory and Ayu market sale; exact icon mapping pending. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-345 Bala-bala | Warung menu/product inventory; exact display scale pending. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-346 Nasi tutug oncom | Warung menu/product inventory; plate assembly and display scale pending. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-352 Kemasan umpan pancing | Widi fishing stall and fishing inventory; exact display scale pending. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-353 Ikan bandeng | Fish inventory and market candidate only. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-354 Ikan belanak | Fish inventory and market candidate only. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-355 Ikan kakap putih | Fish inventory/market candidate only. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-356 Ikan lele | Fish inventory and existing river-catch result candidate. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-357 Ikan nila | Fish inventory and existing river-catch result candidate. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-359 Piring makanan sebagian | Warung meal serving consumption states. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-360 Piring makanan kosong | Warung meal serving consumption states. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-362 Gelas kopi sebagian | Inggit warung coffee serving states. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-363 Gelas kopi kosong | Inggit warung coffee serving states. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-365 Gelas teh sebagian | Inggit warung tea serving states. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-366 Gelas teh kosong | Inggit warung tea serving states. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-407 Tajuk pohon area terang | PSL-02 bright-area canopy owner. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-408 Tajuk pohon area teduh | PSL-02 shaded-area canopy owner. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-411 Tiang kandang ayam | PSL-02 chicken-coop structure. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-413 Talud sudut kanal | PSL-02 canal corner. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-414 Titian kayu utara-selatan | PSL-02 north-south crossing. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
| PSL02-WO-415 Tanaman hias halaman | PSL-02 yard ornamental plant owner. Pasang pada pemilik yang sesuai: item melalui aksi/inventaris, bagian dunia mengikuti struktur yang disebut. |
