# Batas web dan game — aktif sejak migrasi 26 November 2026

Sumber tunggal rilis: [DEPLOYMENT_POLICY.md](../DEPLOYMENT_POLICY.md).
- YZ-Farm-Life hanya untuk game; Yanzen-E-Farmer dihibernasikan dan tidak boleh diubah.
- Kandidat game-only belum menjadi rilis. Vercel guard hanya memangkas rute debug/auxiliary di checkout build sementara, bukan izin menghapus source atau membuat project baru.
- Pertahankan autentikasi, save, RLS dan data pertanian; pemisahan repository tidak memisahkan database secara fisik.
- QA, SHA, isolasi project/alias, rollback dan promosi sesuai policy. Tidak ada deployment dari kandidat belum teruji.
- Petunjuk satu repository dua project dan rilis web-only sebelum migrasi bersifat historis; lihat Git history bila dibutuhkan.
