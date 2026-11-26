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

## Follow-up: local QA when GitHub Actions cannot start

Observed GitHub Actions runs 45783778128 and 45783721587 both completed with startup_failure; the first has zero jobs. Root cause unknown. Do not label a migration test as failed or passed when no test executed. Check Actions settings/billing/runner availability on the account; do not repeatedly rerun blindly.

The read-only audit is `npm run migration:audit`. It scans retained TypeScript imports, literal dynamic imports, and game test/script references to candidate farm-only files. It checks route isolation and marks candidates for review, not automatic deletion. Shared authentication, CSS, assets, SQL history and save remain protected.

Run from a normal checkout (not the bare mirror):

```bash
git clone -b migration/game-only-20261126 https://github.com/dianyanzen/YZ-Farm-Life.git YZ-Farm-Life-work
cd YZ-Farm-Life-work
npm ci
npm run migration:audit
npm run typecheck
npm run assets:index:check
npm run assets:categories:check
npm run chars:public:check
npm run test:game
npm run test:game:starter:ui
npm run test:game:starter:ui:phaser
npm run build
```

Report exact command and first error, if any. Run on Node 24 as in CI. No database migration or production credential export. UI fixture tests are not live save verification. Do not promote main or relink Vercel before applicable QA succeeds.

## Source cleanup after SERVER-7 audit

User-provided terminal log for branch migration/game-only-20261126: npm ci installed 395 packages; audit reported 14 route entries, zero unexpected routes, and 20 REVIEW_FOR_REMOVAL source files with no direct references. tsc --noEmit returned to shell with no diagnostics. npm reported seven moderate vulnerabilities and install-script warnings for esbuild and unrs-resolver. These are pre-cleanup results, not regression results for this commit.

Remove exactly the 20 audited source files from this migration branch:
- `src/app/actions.ts`
- `src/app/anggaran/loading.tsx`
- `src/app/anggaran/[projectId]/duplicate-project.tsx`
- `src/app/dashboard/budget-editor.tsx`
- `src/app/home/loading.tsx`
- `src/app/keuangan/bon/baru/new-receipt-form.tsx`
- `src/app/keuangan/bon/[id]/print-bon-button.tsx`
- `src/app/keuangan/expense-manager.tsx`
- `src/app/keuangan/loading.tsx`
- `src/app/pertanian/loading.tsx`
- `src/app/wawasan/loading.tsx`
- `src/components/farm/workspace.tsx`
- `src/components/farm-account-bar.tsx`
- `src/components/farm-bottom-nav.tsx`
- `src/components/farm-template.tsx`
- `src/components/farm-ui.tsx`
- `src/lib/farm/additional.ts`
- `src/lib/farm/model.ts`
- `src/lib/timun-budget.ts`
- `src/lib/xlsx-export.ts`

Shared CSS, login, auth helpers, assets, game data, old SQL/migrations and historical test files remain. The old repository and historical branches preserve these source files. No database action. Do not execute archived farm tests as game QA. Next: repeat dependency audit/typecheck; validate asset indexes, canonical roster, game model/save, Canvas/Phaser browser and build. Audit npm advisories separately; do not use forced dependency upgrades. No live deploy until tested.
