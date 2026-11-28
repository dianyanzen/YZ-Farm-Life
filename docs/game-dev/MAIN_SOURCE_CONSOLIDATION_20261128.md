# Main source consolidation — 28 November 2026

Owner instruction: "Satukan dulu semua ke main". This is an explicit source consolidation request, not release approval. Previous deployment policy required full QA before main; for this consolidation only owner requests main first. Main must be treated as UNRELEASED_CANDIDATE until clean checkout, npm ci, qa:release, login/save and visual checks pass. No standing relaxation of release gate. No Vercel deployment, relink, Docker restart or Supabase mutation is authorized.

Parents and rollback:
- previous main ec5a7abd1c450a3f5b20fcc8ee455d9295f59f5c (preserve Iyan poultry, individual portraits, merchant updates)
- cleanup 81074fa871be2914590f176d488ffdfcec15de92 (Phase 7G/7H and audit)
- save integrity 6650e9bfbed9cb02ac09e9c0f043fd360a104eb9 (Phase 8B partial)
- studio ece221cb01d09ab8c0741718c35114f18bb44308 (review workflow)
Migration and release branches are already ancestors of previous main. Historical experimental branches are retained, not blindly merged (including legacy-derived atomic SVG branch, not compliant with no cutting). Three-way resolutions: keep Iyan direction/market assets alongside terrain and plot migration; combine tests and script entries; retain original pixel merchant provenance vs new SVG; regenerate all asset indexes from combined tree. Source consolidation incorporates prior cleanup's 2990 path removals (2965 historical imported paths, old zip/HTML/doc/script/test paths and 15 moved public masters), no new asset deletion initiated here. Old main remains recoverable by its SHA and backup branch. No canonical NPC data changes.

Static verification: all 250 previous canonical roster/data blobs unchanged; all script-referenced test files present; complete tree catalog 3088 media, 1603 unique blobs, 1485 duplicate paths; 14 category totals match. Git integration context inspection shows existing linked Vercel staging points to Yanzen-E-Farmer, not YZ-Farm-Life; do not change that link here. User target URLs require verification later. Full npm ci/typecheck/test:game/qa:release, visual QA, hosted Actions and live login/save NOT RUN for merged SHA. No claim of compliance or release. Phase 7 remains open. Preserve all branches until candidate QA and approval. No force push.
