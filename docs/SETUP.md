# Setup lokal YZ Farm Life

Gunakan checkout game terpisah dengan Node 24 dan `npm ci`. Baca [AGENTS.md](../AGENTS.md) dan [deployment policy](DEPLOYMENT_POLICY.md).

- Salin `.env.example` menjadi `.env.local`; gunakan konfigurasi lingkungan pengujian yang berwenang. Jangan commit secret.
- Jalankan `npm run dev` untuk pengembangan lokal.
- Jalankan `npm run qa:check` atau `npm run qa:release` untuk kandidat QA. Browser fixture tidak memerlukan data pemain live.
- Jangan menjalankan SQL historis pertanian atau reset/migration database live. Tidak membuat project Supabase/Vercel baru tanpa persetujuan.
- Pengujian login/save menggunakan akun QA terpisah sesuai policy.

Panduan setup aplikasi pertanian sebelum migrasi tersedia pada riwayat Git, bukan instruksi game.
