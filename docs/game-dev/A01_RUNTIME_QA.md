# A01 v2 runtime QA lokal

Jalankan dari checkout kandidat. Siapkan PNG individual di folder lokal yang diabaikan Git:

```powershell
node scripts/game-assets/export-a01-runtime-qa.mjs
$env:YZ_A01_RUNTIME_QA='1'
$env:NEXT_PUBLIC_YZ_A01_RUNTIME_QA='1'
npm run dev -- --hostname 127.0.0.1
```

Build uji juga dapat memakai kedua flag yang sama. Flag publik dibaca saat build, flag server saat request. Endpoint menerima hostname loopback, memblokir Vercel dan hanya membaca PNG QA bernama sederhana. Jalankan server dengan binding loopback. Jika texture QA tidak termuat, fungsi pemilih sprite bersama memakai aset legacy.

Exporter memeriksa hash sumber dan menghasilkan 185 frame tubuh, 12 state item serta 11 PNG potret 256×256 (wajah, delapan ekspresi, phone dan profession). Manifest lokal menyimpan bounds sumber, ukuran target, skala dan anchor. Frame memakai skala seragam pada kedua sumbu, dengan target tinggi maksimum 29 piksel dan penempatan berdasarkan batas alpha. Ini penempatan awal untuk QA. Titik kontak pose rebah dan skala anatomi antarpose masih membutuhkan kalibrasi visual. Koordinat pegangan makan/minum masih provisional. Konsumsi memakai timeline aktivitas bersama dengan transaksi warung yang sama, yang mendebit koin pada awal aktivitas.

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

- 208 PNG hasil ekspor terdekode sebagai RGBA pada ukuran kontrak. Seluruh 185 batas bawah alpha tubuh mencapai garis anchor, dan tidak ada hash output ganda. Batas bawah ini masih perlu dibandingkan dengan titik kontak anatomi tiap pose.
- Server Next lokal memberi `200 image/png` untuk Sleep-2 dan ketiga state Kopi Hitam. Nama yang tidak tersedia dan header Host di luar loopback memberi `404`.
- Bukti browser ada di `tmp/a01-runtime-qa/evidence/canvas-final` dan `tmp/a01-runtime-qa/evidence/phaser-final`. Folder berisi screenshot interior, eksterior, tanaman dan warung serta rekaman perjalanan dari dialog Inggit ke konsumsi kopi dan bala-bala.
- Sleep-2 masih berbeda pose dari frame sebelum/sesudahnya. Perbedaan tinggi cairan Kopi Hitam penuh dan partial masih kecil pada 20×20. Temuan ini tetap terbuka untuk QA visual.
