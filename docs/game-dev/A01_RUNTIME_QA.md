# A01 v2 runtime QA lokal

Jalankan dari checkout kandidat. Siapkan PNG individual di folder lokal yang diabaikan Git:

```powershell
node scripts/game-assets/export-a01-runtime-qa.mjs
$env:YZ_A01_RUNTIME_QA='1'
$env:NEXT_PUBLIC_YZ_A01_RUNTIME_QA='1'
npm run dev -- --hostname 127.0.0.1
```

Build uji juga dapat memakai kedua flag yang sama. Flag publik dibaca saat build, flag server saat request. Endpoint menerima hostname loopback, memblokir Vercel dan hanya membaca PNG QA bernama sederhana. Jalankan server dengan binding loopback. Jika texture QA tidak termuat, fungsi pemilih sprite bersama memakai aset legacy.

Exporter memeriksa hash sumber dan menghasilkan 185 frame tubuh, 12 state item serta 11 PNG potret 256×256 (wajah, delapan ekspresi, phone dan profession). Satu faktor skala berlaku untuk setiap resolusi sumber. Faktor dihitung dari tinggi berdiri referensi untuk target anatomi 29 piksel, sehingga tinggi siluet tiap pose dapat berubah tanpa mengubah faktor skala. Exporter gagal jika piksel tampak keluar dari kanvas pada skala tersebut.

Manifest lokal mencatat garis kontak kaki, grip item, dan kontak flank di kasur untuk ketiga frame Sleep. Ketiga frame Sleep terbaru sama-sama rebah dan telah diperiksa pada ukuran runtime sebagai urutan extended → middle → curled. Keempat kandidat Sit masih menggambarkan pose tegak, sehingga mode QA tetap memakai fallback Sit. Faktor skala per resolusi menghilangkan normalisasi per pose, tetapi perbedaan proporsi yang sudah ada dalam gambar tetap memerlukan review.

Dialog QA menampilkan pilihan delapan ekspresi Yanzen. Beranda HP memakai potret phone, Statistik memakai master wajah, dan IKD memakai potret profession. Fallback potret lama tersedia jika gambar QA gagal dimuat.

Pegangan EAT dan DRINK diukur pada PNG runtime per frame yang membawa item. Kopi dan teh memakai cup tanpa saucer berukuran tampak 6×5 piksel (batas kontrak maksimal 7×6), dengan pivot pada handle dan perbedaan penuh/sebagian/kosong yang terbaca. State item mengikuti tahap pegang, angkat, suapan/tegukan pertama, dan suapan/tegukan terakhir pada timeline aktivitas. Transaksi warung yang sama mendebit koin pada awal aktivitas. Soket alat pertanian dan memancing masih memerlukan kalibrasi per PNG.

Uji browser terisolasi memakai komponen game, endpoint save fixture, dan kedua renderer. Contoh perintah PowerShell setelah ekspor:

```powershell
$env:NEXT_PUBLIC_YZ_A01_RUNTIME_QA='1'
$env:FARM_A01_QA_VIDEO='1'
$env:FARM_TEST_ENGINE='canvas'
$env:FARM_GAME_UI_OUTPUT='tmp/a01-runtime-qa/evidence/canvas-video'
node tests/game-starter-room-ui.mjs
```

Ulangi dengan `phaser` dan direktori keluaran terpisah. Untuk perekaman WebM, pasang FFmpeg Playwright melalui `npx playwright install ffmpeg`. Fixture menguji ukuran desktop dan mobile serta memverifikasi 197 URL frame tubuh dan item dilayani. Cakupan preload berbeda dari cakupan pose: screenshot dan rekaman warung menunjukkan alur yang dijalankan, sementara pose lain memerlukan skenario tambahan dan penilaian visual pemilik.

## Bukti checkout

- 208 PNG hasil ekspor memakai ukuran kontrak. Exporter memeriksa garis kaki dengan toleransi satu piksel untuk pose berdiri, titik kontak kasur untuk ketiga frame Sleep, dan grip pivot item. Titik kontak duduk belum dapat diverifikasi dari kandidat yang tersedia.
- Server Next lokal memberi `200 image/png` untuk Sleep-2 dan ketiga state Kopi Hitam. Nama yang tidak tersedia dan header Host di luar loopback memberi `404`.
- Bukti browser terbaru ada di `tmp/a01-runtime-qa/evidence/canvas-contacts` dan `tmp/a01-runtime-qa/evidence/phaser-contacts-final`. Kedua folder berisi screenshot interior, eksterior, tanaman dan warung serta masing-masing dua WebM desktop/mobile. Seluruh WebM dapat dibuka dan di-seek pada browser.
- Uji gameplay Canvas dan Phaser mendekode kesebelas potret lewat consumer UI, mengamati Sleep-2 serta ketiga state kopi pada renderer, dan memeriksa saldo setelah reload ketika konsumsi bala-bala berjalan. Uji Phaser juga memaksa PNG idle QA mengembalikan 404 dan memastikan renderer tetap aktif.
- Dengan `FARM_A01_MATRIX_ONLY=1`, fixture menjalankan satu pose representatif dari masing-masing 15 kelompok melalui renderer Canvas dan Phaser di viewport 1280 dan 393 piksel. Sit diverifikasi melalui fallback legacy. Ini uji render deterministik, sedangkan skenario interaksi dan save memakai mode browser reguler.
- Regresi browser Canvas dan Phaser lulus pada desktop 1280 dan mobile 393 setelah remediasi Sleep serta cup. Kandidat tetap berstatus visual-QA-pending dan belum dipromosikan menjadi runtime produksi.
