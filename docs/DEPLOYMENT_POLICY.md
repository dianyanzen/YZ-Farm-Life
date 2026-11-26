# Deployment YZ Farm Life — migrasi 26 November 2026

**Aktif untuk repository baru, status kandidat.** Repository pertanian dianyanzen/Yanzen-E-Farmer dihibernasikan, tidak dihapus. Repository game dianyanzen/YZ-Farm-Life privat. 76 branch identik saat migrasi. Main historis belum diubah. Branch migration/game-only-20261126 untuk QA pemisahan dari baseline 982fb5d; kandidat visual qa/merchant-visual-20261126 harus diintegrasikan setelah perbaikan QA.

Target tunggal: team dianyanzens-projects, project yanzen-e-farmer-staging, ID prj_NShhHPImzY1zNXHRksrYAOHGYkJ5, domain https://yanzen-e-farmer-staging.vercel.app/game. Project pertanian prj_xdgYmmEYYaldB4TVzjvIFrp7qepl tidak boleh disentuh untuk revisi game. Koneksi staging masih repository lama sampai pemilik mengalihkan di Vercel. Alias web lama pernah menunjuk deployment staging historis, wajib verifikasi isolasi aktual sebelum deploy. Jangan membuat project atau domain baru.

## Gate
1. Kandidat game-only tidak memiliki entrypoint farm/admin; debug route hanya dihapus dari checkout Vercel. Komponen bersama, riwayat SQL dan aset dipertahankan sampai audit dependensi.
2. npm ci, typecheck, test:game, chars:public:check, assets:index:check, assets:categories:check, test:game:starter:ui dan :phaser, build. Simpan hasil CI aktual, screenshot dan regresi save. Tidak boleh mengganti main jika QA gagal.
3. Pertahankan akun, RLS, tabel yz_game_saves, env, private roster 248 dan deployment rollback. Tidak ada migration/reset database live sebagai bagian pemisahan repo.
4. Setelah QA, jadikan branch game yang teruji sebagai source produksi repository baru; reconnect **project staging yang sudah ada**, bukan membuat project. Pastikan Git source, branch dan alias; jangan mengubah project pertanian. Build npm run build:vercel:game-playtest dengan NEXT_PUBLIC_YZ_GAME_PLAYTEST=1. Satu rilis teruji, status READY dan alias tepat.
5. Jangan membuat preview rutin; docs-only [skip vercel]. Pertahankan satu live + dua rollback sebagai target; tidak menghapus tanpa audit alias dan izin. Jangan mengklaim deploy jika belum diverifikasi.

Dokumen historis satu-repo pada riwayat lama bukan kebijakan aktif. Pemisahan kode tidak memisahkan database secara fisik. 
