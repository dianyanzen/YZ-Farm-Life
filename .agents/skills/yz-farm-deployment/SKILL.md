---
name: yz-farm-deployment
description: Deployment game mandiri YZ Farm Life, QA, Vercel staging, rollback, isolasi alias dan migrasi repository.
---

# Deployment game mandiri

**One-command release:** baca `docs/game-dev/END_TO_END_RELEASE_WORK_ORDER.md`. Jika perintah pemilik mencakup deployment, jalankan seluruh langkah yang diotorisasi tanpa meminta konfirmasi rutin ulang: fix/retest, QA, merge main, QA SHA final, stage Vercel + Docker dengan SHA sama, smoke/login/save kandidat, aktivasi/promosi kedua target, verifikasi live dan rollback bila perlu. Jangan berhenti pada build READY atau laporan. Gate/approval wajib, izin akses, data dan isolasi target tetap berlaku. Docs-only atau planning-only tidak memicu deployment.

Baca AGENTS.md dan docs/DEPLOYMENT_POLICY.md. Hanya repository dianyanzen/YZ-Farm-Life dan project yanzen-e-farmer-staging yang menjadi ruang pengembangan game. Project pertanian lama hibernasi. Jangan menghubungkan ulang Vercel, merge main, atau deploy sebelum kandidat migrasi lulus QA. Gunakan project ID yang tepat, pertahankan env, private roster dan data pemain. Jangan menambah project/domain/preview rutin, mengganti database atau mereset save. Untuk build Vercel gunakan npm run build:vercel:game-playtest; guard menyisakan delapan route. Gunakan `npm ci` dan `npm run qa:release` pada checkout bersih Server 7; `npm run qa:check` untuk QA tambahan tanpa build. Verifikasi login/save secara terpisah sesuai kebijakan. Laporkan SHA, CI, status READY, alias dan blocker. 
