# Iyan Rustiana dan usaha unggas Pasirluyu

Iyan (W026) adalah pedagang pakan unggas dan pembeli telur di Pasar Warga, pukul 09.00–17.00. Peternakan yang dikelola pemain tetap di kebun. Inggit adalah pembeli telur untuk dapur warung, termasuk pembeli yang disyaratkan oleh misi.

| Alur | Aturan |
| --- | --- |
| Beli pakan | 5 porsi seharga Rp 2.000; stok yang terlihat adalah stok tas. Penjual belum memiliki persediaan harian yang disimulasikan. |
| Isi palung | Satu porsi per hari dan harus berada di titik interaksi kandang. Porsi kedua pada hari yang sama ditolak. |
| Produksi | Setelah pergantian hari, pakan hari sebelumnya menghasilkan satu telur. Sarang dapat menampung telur yang belum dipungut. |
| Ambil telur | Pindahkan telur dari sarang ke tas, sesuai kapasitas. |
| Jual hasil | Iyan dan Inggit membeli telur ayam dengan harga Rp 800/butir. Iyan membeli jumlah yang tersedia untuk dijual. Pada tahap penyerahan misi, satu telur tetap disisakan untuk Inggit. |
| Misi Telur buat Warung | Terima dari Iyan → beri pakan → tidur → ambil telur → jual kepada Inggit → lapor ke Iyan. Upah Rp 3.500 dibayar sekali. |

Satu paket pakan yang digunakan seluruhnya menghasilkan lima telur senilai Rp 4.000, dengan margin kotor Rp 2.000 sebelum memperhitungkan lima hari produksi dan waktu perjalanan. Harga yang sama membuat Iyan menjadi pilihan berdasarkan lokasi dan jam buka. Penjualan ke Iyan tidak memajukan misi dan tidak menambah kolom save. Simulasi saat ini tidak mencakup penetasan, pembelian ayam, daging, kualitas telur, atau spesies unggas lain.

## Cakupan aset

- **W026:** potret dialog dan Warga memakai satu tokoh dengan rambut pendek dan apron kerja. Sprite pasar merupakan aset terpisah pada tile depan lapak.
- **Katalog:** ikon pakan Iyan, ikon keranjang telur Iyan yang terpisah dari ikon warung Inggit.
- **Lapak:** bangunan, konter, papan, penutup, karung pakan, karung dedak, dan timbangan punya peran visual terpisah. Dedak dan timbangan belum merupakan produk yang bisa dibeli. Peta navigasi dan jejak tabrakan lapak harus dicek kembali bila bentuk bangunan direvisi.
- **Kebun:** titik palung dan sarang berada di sisi berbeda dari kandang. Aset telur yang muncul di sarang terkait jumlah telur yang belum diambil. Kandang dan sarang adalah titik produksi, sedangkan keranjang telur adalah ikon transaksi.
- **Warga/Jurnal:** direktori Warga mengenalkan Iyan; jurnal menampilkan tujuan misi sesuai tahap save. Petunjuk menyerahkan ke Inggit tetap berlaku.

Uji visual yang diperlukan mencakup potret pada 80 px dan 112 px, keterbacaan ikon pada 48 px, sprite depan konter pada zoom pasar, serta lapak buka dan tutup. Penjualan surplus perlu diuji sebelum misi, saat satu telur disisakan, dan sesudah upah diterima.
