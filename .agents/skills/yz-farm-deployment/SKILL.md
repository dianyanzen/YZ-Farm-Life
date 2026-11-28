---
name: yz-farm-deployment
description: Deployment game mandiri YZ Farm Life, QA, Vercel staging, rollback, isolasi alias dan migrasi repository.
---

# Deployment game mandiri

Baca AGENTS.md dan docs/DEPLOYMENT_POLICY.md. Hanya repository dianyanzen/YZ-Farm-Life dan project yanzen-e-farmer-staging yang menjadi ruang pengembangan game. Project pertanian lama hibernasi. Jangan menghubungkan ulang Vercel, merge main, atau deploy sebelum kandidat migrasi lulus QA. Gunakan project ID yang tepat, pertahankan env, private roster dan data pemain. Jangan menambah project/domain/preview rutin, mengganti database atau mereset save. Untuk build Vercel gunakan npm run build:vercel:game-playtest; guard menyisakan delapan route. Gunakan `npm ci` dan `npm run qa:release` pada checkout bersih Server 7; `npm run qa:check` untuk QA tambahan tanpa build. Verifikasi login/save secara terpisah sesuai kebijakan. Laporkan SHA, CI, status READY, alias dan blocker. 
