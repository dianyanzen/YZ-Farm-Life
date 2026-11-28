# Main source consolidation — 28 November 2026

Owner instruction: "Satukan dulu semua ke main". This is an explicit source consolidation request, not release approval. Previous deployment policy required full QA before main; for this consolidation only owner requests main first. Main must be treated as UNRELEASED_CANDIDATE until clean checkout, npm ci, qa:release, login/save and visual checks pass. No standing relaxation of release gate. No Vercel deployment, relink, Docker restart or Supabase mutation is authorized.

Parents and rollback:
- previous main ec5a7abd1c450a3f5b20fcc8ee455d9295f59f5c (preserve Iyan poultry, individual portraits, merchant updates)
- cleanup 81074fa871be2914590f176d488ffdfcec15de92 (Phase 7G/7H and audit)
- save integrity 6650e9bfbed9cb02ac09e9c0f043fd360a104eb9 (Phase 8B partial)
- studio ece221cb01d09ab8c0741718c35114f18bb44308 (review workflow)
Migration and release branches are already ancestors of previous main. Historical experimental branches are retained, not blindly merged (including legacy-derived atomic SVG branch, not compliant with no cutting). Three-way resolutions: keep Iyan direction/market assets alongside terrain and plot migration; combine tests and script entries; retain original pixel merchant provenance vs new SVG; regenerate all asset indexes from combined tree. Source consolidation incorporates prior cleanup's 2990 path removals (2965 historical imported paths, old zip/HTML/doc/script/test paths and 15 moved public masters), no new asset deletion initiated here. Old main remains recoverable by its SHA and backup branch. No canonical NPC data changes.

Static verification: all 250 previous canonical roster/data blobs unchanged; all script-referenced test files present; complete tree catalog 3088 media, 1603 unique blobs, 1485 duplicate paths; 14 category totals match. Git integration context inspection shows existing linked Vercel staging points to Yanzen-E-Farmer, not YZ-Farm-Life; do not change that link here. User target URLs require verification later. Full npm ci/typecheck/test:game/qa:release, visual QA, hosted Actions and live login/save NOT RUN for merged SHA. No claim of compliance or release. Phase 7 remains open. Preserve all branches until candidate QA and approval. No force push.

## Lanjutan konsolidasi — inbox aset manual dan Phase 7

Pemilik meminta tmp/ sebagai inbox upload karena transfer binary ChatGPT terbatas, dan satu branch utama. `tmp/README.md` dibuat pada efef1de8ac0eb0c099974e29242d68f227c3d0d1. PR #4 menggabungkan 20 commit kandidat Phase 7 dari 3058e1b2b6dd81de59a21518de8ed22ccd0e0827 dengan main melalui merge 32b29087f66ab5a9bb73ade1a0f00cbd23670a11. Konsolidasi sumber sesuai instruksi pemilik ini bukan persetujuan rilis. Manifest A01 batch 001 dan importer dibaca kembali dari main; binary empat body master masih menunggu upload. Full QA NOT RUN, status UNRELEASED_CANDIDATE, tidak ada perintah deployment atau mutasi database.

Pemeriksaan ancestry pascamerge: Phase 7, Phase 8B, cleanup, studio, migration/game-only, qa/merchant-visual, tiga release, dan backup main masing-masing ahead=0. Repository masih mencantumkan 83 branch termasuk main; seluruh branch historis belum tuntas diaudit. Konektor GitHub tidak menyediakan delete ref; tidak ada branch yang dihapus. Jangan merge branch historis secara membabi buta atau menghapus branch dengan commit unik. Simpan rollback SHA dan backup yang dapat dipulihkan, pastikan branch bukan target deployment/PR aktif, lalu hapus hanya branch yang benar-benar aman setelah QA. Tidak ada force push.
