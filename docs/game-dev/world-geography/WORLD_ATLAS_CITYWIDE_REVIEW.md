# Citywide Compact World — hasil desain

Status: **DESIGN_VALIDATED** untuk peta dunia game fiksi. Referensi administrasi dan GIS tidak menyatakan bahwa posisi kotak, trase air, jalan, atau jembatan sama dengan Bandung nyata.

## Hasil terukur

- 30 kecamatan dan 151 kelurahan tercakup dalam satu grid.
- 295 kotak: 111 seed Compact, 133 kotak kelurahan baru, 51 kotak koridor. Empat scene Pasirluyu existing tetap playable; 291 kotak lain kosong dan non-playable.
- 396 sambungan jalan kardinal. Seluruh 52 kotak dan 72 sambungan V1 tetap pada ID, identitas, dan koordinat semula. Seluruh 111 kotak dan 179 sambungan seed tetap ada.
- Satu alur Cikapundung game dari batas utara ke batas selatan, 46 seam berpasangan. Urutan cerita melewati PSL-02 → WAT-01 → PSL-04. Seluruh 89 persinggungan rencana jalan dan air memiliki struktur ber-ID: jembatan atau jalan tepi sungai.
- Semua kotak berada dalam satu komponen graf. Tidak ada scene, aset, save, database, atau collision runtime baru.

| Kecamatan | Kotak | Kecamatan | Kotak | Kecamatan | Kotak |
|---|---:|---|---:|---|---:|
| Andir | 7 | Antapani | 5 | Arcamanik | 5 |
| Astanaanyar | 8 | Babakan Ciparay | 8 | Bandung Kidul | 43 |
| Bandung Kulon | 10 | Bandung Wetan | 5 | Batununggal | 10 |
| Bojongloa Kaler | 7 | Bojongloa Kidul | 9 | Buahbatu | 5 |
| Cibeunying Kaler | 8 | Cibeunying Kidul | 8 | Cibiru | 8 |
| Cicendo | 8 | Cidadap | 3 | Cinambo | 6 |
| Coblong | 8 | Gedebage | 7 | Kiaracondong | 6 |
| Lengkong | 39 | Mandalajati | 6 | Panyileukan | 6 |
| Rancasari | 8 | Regol | 29 | Sukajadi | 7 |
| Sukasari | 4 | Sumur Bandung | 5 | Ujungberung | 7 |

## Cara membaca dan melanjutkan

`world-atlas-citywide-compact.json` adalah master atlas. Nama kelurahan dan ID induknya mengikuti snapshot registry canonical; nama zona, tema, balai kampung, jalan dan struktur air adalah rancangan fiksi. Kotak seed memakai nama kandidat sebelumnya. Semua titik baru memakai satu skala referensi `GLOBAL_600X300M`; grid tidak dimaksudkan sebagai overlay poligon administratif.

`build_citywide.py` membagi 27 kecamatan baru menjadi enam batch. Berkas `citywide-checkpoints/batch-*.json` menyimpan kotak dan hash sumber tiap batch. Saat dijalankan ulang, builder memuat checkpoint yang cocok tanpa mengulang penempatan; perubahan sumber membuatnya berhenti agar reviewer meninjau ulang. `world-atlas-citywide-progress.json` memuat hitungan dan hash batch. Tahap sambungan global serta hidrologi dibuat deterministik dari checkpoint. `validate_citywide.py` memeriksa cakupan administrasi, V1, seed, posisi unik, graf jalan, arah/port sungai, terminal utara-selatan dan struktur crossing.

## Keputusan desain dan batas bukti

Koridor penghubung mengisi jarak antarkelompok agar semua kotak bisa dicapai. Jumlah 51 muncul dari kebutuhan kontinuitas grid, bukan target produksi. Jembatan dan jalan tepi sungai berstatus **FICTIONAL_GAME_DESIGN**; koordinat dan jenisnya belum diverifikasi terhadap fasilitas nyata. Nama dan tema wilayah yang belum ada dalam seed berasal dari registry serta rancangan game. Cache WFS/OSM dalam riset sebelumnya tidak dipublikasikan ulang karena lisensi geometri belum jelas. Jika kelak ada implementasi gameplay, setiap koridor dan crossing harus diaudit ulang terhadap aset, collision, quest, navigasi, dan save.

Perintah validasi:

```sh
python docs/game-dev/world-geography/build_citywide.py
python docs/game-dev/world-geography/validate_citywide.py
```
