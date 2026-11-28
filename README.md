# YZ Farm Life

Private repository khusus game farming-life Pasirluyu, Bandung. Migrasi 26 November 2026 berasal dari riwayat Yanzen-E-Farmer; 76 branch telah dicocokkan. Aplikasi pertanian dipertahankan di repository lama dan dihibernasikan.

- Game yang sedang aktif: https://yanzen-e-farmer-staging.vercel.app/game
- Kandidat migrasi: `migration/game-only-20261126`. Belum live; main historis belum diganti.
- Baseline game stabil berdasarkan SHA deployment aktif 3de31f615, plus aturan 982fb5d. Kandidat visual 4c2fd9f tetap terpisah di qa/merchant-visual-20261126.
- Next.js, React, TypeScript, Phaser dan Canvas, Supabase Auth/Row Level Security.
- Gunakan Node 24, `npm ci` lalu `npm run qa:check` untuk QA, atau `npm run qa:release` untuk QA lengkap dan build kandidat. Server 7 menyimpan bukti QA berdasarkan SHA. `npm run dev` untuk lokal.
- Jangan menjalankan migration database lama di live. Gunakan env lokal sendiri, jangan commit secret.

Baca [AGENTS.md](AGENTS.md), [aturan deployment](docs/DEPLOYMENT_POLICY.md), [standar visual](docs/game-dev/SUNDANESE_COZY_MERCHANT_STANDARD.md), dan [catatan migrasi](docs/game-dev/STANDALONE_GAME_MIGRATION_20261126.md).
