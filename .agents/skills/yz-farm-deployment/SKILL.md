---
name: yz-farm-deployment
description: Deployment game mandiri YZ Farm Life, QA, Vercel staging, rollback, isolasi alias dan migrasi repository.
---

# Deployment game mandiri

**Mandat pemilik — Server 7 HTTP internal (29 November 2026):** origin Docker yang resmi adalah `http://10.32.73.7:3002` (game `/game`), khusus jaringan internal tepercaya. HTTPS/TLS pada Server 7 bukan persyaratan release; jangan meminta pemilik menyediakan sertifikat, CA, domain atau reverse proxy HTTPS. Vercel tetap HTTPS dengan validasi TLS normal. Verifikasi Server 7 dengan HTTP pada origin persis tersebut, tanpa redirect, cocokkan SHA/roster dan uji gameplay/login/save sesuai gate yang berlaku. HTTP tidak mengenkripsi trafik; jangan membuka origin ini ke internet atau melemahkan kontrol auth, cookie, RLS, origin maupun validasi TLS Vercel. Gunakan akun QA non-produksi pada jaringan tepercaya; laporkan kegagalan autentikasi/secure-context yang nyata, bukan memaksa HTTPS. Semua gate aset dan QA lain tetap wajib.

**One-command release:** baca `docs/game-dev/END_TO_END_RELEASE_WORK_ORDER.md`. Jika perintah pemilik mencakup deployment, jalankan seluruh langkah yang diotorisasi tanpa meminta konfirmasi rutin ulang: fix/retest, QA, merge main, QA SHA final, stage Vercel + Docker dengan SHA sama, smoke/login/save kandidat, aktivasi/promosi kedua target, verifikasi live dan rollback bila perlu. Jangan berhenti pada build READY atau laporan. Gate/approval wajib, izin akses, data dan isolasi target tetap berlaku. Docs-only atau planning-only tidak memicu deployment.

Baca AGENTS.md dan docs/DEPLOYMENT_POLICY.md. Hanya repository dianyanzen/YZ-Farm-Life dan project yanzen-e-farmer-staging yang menjadi ruang pengembangan game. Project pertanian lama hibernasi. Jangan menghubungkan ulang Vercel, merge main, atau deploy sebelum kandidat migrasi lulus QA. Gunakan project ID yang tepat, pertahankan env, private roster dan data pemain. Jangan menambah project/domain/preview rutin, mengganti database atau mereset save. Untuk build Vercel gunakan npm run build:vercel:game-playtest; guard menyisakan delapan route. Gunakan `npm ci` dan `npm run qa:release` pada checkout bersih Server 7; `npm run qa:check` untuk QA tambahan tanpa build. Verifikasi login/save secara terpisah sesuai kebijakan. Laporkan SHA, CI, status READY, alias dan blocker. 
