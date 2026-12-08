# PSL-02: pagar bambu utara dan barat

**Referensi art direction, bukan aset runtime.** Lihat [gambar rancangan](./psl02-pagar-bambu.svg).

| Modul | Panjang v7 | Tebal visual melintang v7 | Target |
| --- | ---: | ---: | --- |
| Utara, HOM-20 | 40 world px (dua tile) | 10,43 world px | Pertahankan profil bambu dan panjang |
| Barat, HOM-19 | 60 world px (tiga tile) | 12,45 world px | Uji siluet 10–11 world px, pertahankan panjang |

[Sumber ukuran: bukti QA v7](https://github.com/dianyanzen/YZ-Farm-Life/blob/9b868f86dfd4764d5d4e48a5b429d0329810aa57/docs/game-dev/evidence/psl02-environment-art-20261208/fence-calibrated-v7/psl02-evaluation.json). Luas siluet bukan footprint collision. Gunakan ketebalan target sebagai titik awal, bukan alasan menipiskan tiang secara paksa jika proyeksi berbeda.

## Handoff Codex
- Gambar ulang orientasi barat sebagai aset 2D HD pixel art sendiri, bukan PNG utara yang diputar atau digepengkan. Dua palang pada ketinggian berbeda boleh terbaca hampir menumpuk dari atas, bukan sebagai dua rel tanah berjauhan.
- Samakan diameter, warna, arah cahaya, ikatan bambu, serta tinggi tiang dari titik pijak. Pertahankan X/Y kardinal. Cocokkan dengan A01 yang benar-benar tampil; angka lama 58 px tidak mewakili tinggi sprite v7 yang tampak (29 px).
- Sediakan satu tiang siku dan satu tiang per sambungan. Tentukan siapa pemilik tiangnya sebelum menempatkan modul; jangan gandakan tiang di ujung dua PNG. Gunakan file independen untuk aset produksi, bukan memotong ilustrasi referensi.
- Tinjau berdampingan pada zoom yang sama. Ambil satu gambar utuh sudut L dan detail sambungan; audit tidak ada celah atau tiang ganda, tidak menutup 48 petak, akses timur/selatan tetap terbuka. Uji desktop dan mobile; jangan ubah collision untuk menutupi masalah visual.
- Pisahkan master runtime dari ilustrasi konsep. Tidak ada perubahan kode, gameplay, branch Codex, atau deploy dalam referensi ini.
