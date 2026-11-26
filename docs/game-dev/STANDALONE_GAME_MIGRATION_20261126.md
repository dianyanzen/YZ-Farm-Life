# Kandidat migrasi game-only — 26 November 2026

Baseline: 982fb5d7fdab61a488128731c340504536bb7b0a (aturan di atas deployment aktif 3de31f615). Bukan rilis baru. Kandidat pedagang 4c2fd9f612f4bfe34d260cfee6e48575f92a4802 tetap di branch QA; pengujian lama gagal, tidak diasumsikan selesai.

## Perubahan
- Hilangkan 24 entrypoint farm/admin dari branch migrasi saja:
- src/app/additional/[module]/page.tsx
- src/app/additional/page.tsx
- src/app/anggaran/[projectId]/edit/page.tsx
- src/app/anggaran/[projectId]/page.tsx
- src/app/anggaran/baru/page.tsx
- src/app/anggaran/page.tsx
- src/app/api/anggaran/[projectId]/excel/route.ts
- src/app/api/farm/photo/route.ts
- src/app/api/farm/route.ts
- src/app/auth/signout/route.ts
- src/app/catat/page.tsx
- src/app/catatan/page.tsx
- src/app/dashboard/page.tsx
- src/app/design-system/page.tsx
- src/app/home/page.tsx
- src/app/keuangan/bon/[id]/page.tsx
- src/app/keuangan/bon/baru/page.tsx
- src/app/keuangan/page.tsx
- src/app/lahan/page.tsx
- src/app/laporan/page.tsx
- src/app/panen/page.tsx
- src/app/pengaturan/page.tsx
- src/app/pertanian/page.tsx
- src/app/wawasan/page.tsx
- Root mengarah ke game; login/metadata/manifest dan root layout khusus game; sesi Supabase tetap sama. Pertahankan komponen dan CSS yang mungkin shared.
- npm test memakai tes save/RLS game yang sudah ada. Build game tidak menjalankan tes ledger pertanian. Workflow farm lama dihapus hanya dari branch kandidat, workflow game ditambah QA Phaser dan roster.
- Source SQL pertanian, folder farm, historical docs dan asset vault belum dihapus. Pembersihan fisik lanjutan memerlukan audit import, dependency dan tests. Tidak menjalankan database migration atau mengubah env/alias.
- Vercel guard menolak non-game routes, hanya memangkas debug/auxiliary route dari checkout build sementara.

## Status
Belum ada hasil typecheck/build/CI/browser. Main, project pertanian, domain staging dan save tidak diubah. QA dahulu, kemudian penetapan branch rilis dan relink Vercel oleh pemilik. Audit docs historis/skill lain pada fase berikutnya.
