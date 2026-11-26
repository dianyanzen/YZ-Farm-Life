# Deployment YZ Farm Life — migrasi 26 November 2026

**Aktif untuk repository baru, status kandidat.** Repository pertanian dianyanzen/Yanzen-E-Farmer dihibernasikan, tidak dihapus. Repository game dianyanzen/YZ-Farm-Life privat. 76 branch identik saat migrasi. Main historis belum diubah. Branch migration/game-only-20261126 untuk QA pemisahan dari baseline 982fb5d; kandidat visual qa/merchant-visual-20261126 harus diintegrasikan setelah perbaikan QA.

Target tunggal: team dianyanzens-projects, project yanzen-e-farmer-staging, ID prj_NShhHPImzY1zNXHRksrYAOHGYkJ5, domain https://yanzen-e-farmer-staging.vercel.app/game. Project pertanian prj_xdgYmmEYYaldB4TVzjvIFrp7qepl tidak boleh disentuh untuk revisi game. Koneksi staging masih repository lama sampai pemilik mengalihkan di Vercel. Alias web lama pernah menunjuk deployment staging historis, wajib verifikasi isolasi aktual sebelum deploy. Jangan membuat project atau domain baru.

## Gate
1. Kandidat game-only tidak memiliki entrypoint farm/admin; debug route hanya dihapus dari checkout Vercel. Komponen bersama, riwayat SQL dan aset dipertahankan sampai audit dependensi.
2. npm ci, typecheck, test:game, chars:public:check, assets:index:check, assets:categories:check, test:game:starter:ui dan :phaser, build. Simpan hasil CI aktual, screenshot dan regresi save. Tidak boleh mengganti main jika QA gagal.
3. Pertahankan akun, RLS, tabel yz_game_saves, env, private roster 248 dan deployment rollback. Tidak ada migration/reset database live sebagai bagian pemisahan repo.
4. Setelah QA, rilis commit game teruji dari Server 7 ke **project staging yang sudah ada** melalui Vercel CLI. GitHub menyimpan source dan hasil QA Server 7 menjadi bukti rilis untuk jalur ini. Pastikan project ID, commit dan alias. Build npm run build:vercel:game-playtest dengan NEXT_PUBLIC_YZ_GAME_PLAYTEST=1. Siapkan deployment produksi tanpa mengalihkan domain sebelum pengujian.
5. Jangan membuat preview rutin; docs-only [skip vercel]. Pertahankan satu live + dua rollback sebagai target; tidak menghapus tanpa audit alias dan izin. Jangan mengklaim deploy jika belum diverifikasi.

Dokumen historis satu-repo pada riwayat lama bukan kebijakan aktif. Pemisahan kode tidak memisahkan database secara fisik. 

## Rilis game bersama Server 7

Gunakan SHA penuh dari checkout bersih yang sama untuk kedua target. Jalankan gate QA di Server 7 dan simpan hasilnya untuk SHA itu. Siapkan paket game di Server 7 dan buat deployment di project Vercel staging dengan `vercel deploy --prod --skip-domain --project prj_NShhHPImzY1zNXHRksrYAOHGYkJ5 --scope dianyanzens-projects`. Teruskan SHA yang sudah diuji sebagai `YZ_RELEASE_SHA` ke runtime kedua target. Simpan deployment serta paket yang sedang aktif untuk rollback.

Uji roster, login dan save pada kedua kandidat sebelum mengalihkan trafik. Setelah aktivasi, jalankan pemeriksaan di kedua URL:

```sh
node scripts/deploy/verify-mirrored-release.mjs <sha-penuh> https://yanzen-e-farmer-staging.vercel.app/game https://10.32.73.7:3002/game
```

Pemeriksaan gagal jika salah satu target tidak melaporkan SHA yang diminta atau roster 248 belum siap. Jika hanya satu target berhasil beralih, gunakan paket atau deployment sebelumnya pada target tersebut. Verifikasi login dan save secara terpisah dengan akun QA.

Jalankan pemeriksaan dari mesin atau runner yang bisa mengakses kedua target dan mempercayai CA Server 7. Jika URL memakai alamat IP, sertifikat TLS harus mencantumkan IP tersebut sebagai Subject Alternative Name.

Saat menjalankan Docker di balik port mapping atau reverse proxy, set `YZ_GAME_PUBLIC_ORIGIN` ke origin yang persis dibuka pemain, termasuk protokol dan port, tanpa path atau slash terakhir. Save dan reset memeriksa origin tersebut sebelum memproses perubahan.

## Pemulihan kata sandi

Tambahkan `https://yanzen-e-farmer-staging.vercel.app/login?mode=recovery` ke Redirect URLs di Supabase Auth. Tambahkan URL Server 7 setelah alamat HTTPS final bisa diakses pemain. Template Reset Password harus memakai tautan konfirmasi Supabase yang meneruskan redirect tersebut. Untuk penggunaan pemain umum, siapkan pengiriman email melalui SMTP dan uji dengan akun QA. Pemain membuka tautan di browser yang dipakai untuk memintanya karena alur PKCE memerlukan verifier yang tersimpan di browser itu.

Sebelum promosi, pastikan domain pertanian tidak terpasang pada deployment staging dan cegah integrasi Git lama mengambil alih domain staging pada push berikutnya. Promosikan kandidat Vercel yang sudah diuji, aktifkan paket yang sama di Server 7, lalu cocokkan SHA keduanya.
